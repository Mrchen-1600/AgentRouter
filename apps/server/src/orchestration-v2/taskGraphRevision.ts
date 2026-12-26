import {
  graphNodeKind,
  type GraphAttempt,
  type GraphNode,
  type GraphPlan,
  type GraphRecord,
  type GraphRevisionTrigger,
  type VerificationReport,
} from "@agentrouter/contracts";

function revisionEdgeKey(fromNodeId: string, targetNodeId: string): string {
  return `${fromNodeId}->${targetNodeId}`;
}

function defaultRevisionTriggers(
  node: Pick<GraphNode, "kind" | "role">,
): readonly GraphRevisionTrigger[] {
  const kind = graphNodeKind(node);
  if (kind === "command_gate") return ["verification_failed"];
  if (kind === "approval_gate") return ["rejected"];
  return ["changes_requested", "verification_failed"];
}

function effectiveMaxTotalAttempts(plan: Pick<GraphPlan, "nodes" | "maxTotalAttempts">): number {
  return plan.maxTotalAttempts ?? Math.min(128, Math.max(12, plan.nodes.length * 4));
}

function effectiveMaxTotalRevisionRounds(plan: Pick<GraphPlan, "maxTotalRevisionRounds">): number {
  return plan.maxTotalRevisionRounds ?? 5;
}

function countGraphTotalAttempts(graph: Pick<GraphRecord, "attempts">): number {
  return graph.attempts.reduce((sum, attempt) => sum + attempt.attempt, 0);
}

/**
 * Returns every node strictly on directed paths from `targetNodeId` to `triggerNodeId`
 * (inclusive of both endpoints). Unrelated parallel branches are left untouched.
 */
function collectRevisionSubgraph(
  plan: Pick<GraphPlan, "nodes">,
  targetNodeId: string,
  triggerNodeId: string,
): ReadonlySet<string> {
  const childrenById = new Map<string, string[]>();
  const parentsById = new Map<string, readonly string[]>();
  for (const node of plan.nodes) {
    parentsById.set(node.id, node.after);
    for (const parentId of node.after) {
      const children = childrenById.get(parentId);
      if (children) children.push(node.id);
      else childrenById.set(parentId, [node.id]);
    }
  }

  const forward = new Set<string>([targetNodeId]);
  const fStack = [targetNodeId];
  while (fStack.length > 0) {
    const current = fStack.pop()!;
    for (const child of childrenById.get(current) ?? []) {
      if (!forward.has(child)) {
        forward.add(child);
        fStack.push(child);
      }
    }
  }

  const backward = new Set<string>([triggerNodeId]);
  const bStack = [triggerNodeId];
  while (bStack.length > 0) {
    const current = bStack.pop()!;
    for (const parent of parentsById.get(current) ?? []) {
      if (!backward.has(parent)) {
        backward.add(parent);
        bStack.push(parent);
      }
    }
  }

  const affected = new Set<string>();
  for (const id of forward) {
    if (backward.has(id)) affected.add(id);
  }
  return affected;
}

export type RevisionEligibility =
  | {
      readonly allowed: true;
      readonly edgeKey: string;
      readonly targetNodeId: string;
      readonly nextEdgeRound: number;
      readonly nextTotalRound: number;
      readonly affectedIds: ReadonlySet<string>;
      readonly workspaceBase: "previous_attempt" | "graph_base";
    }
  | {
      readonly allowed: false;
      readonly reason: string;
    };

export function evaluateCrossNodeRevision(
  graph: GraphRecord,
  triggerNode: GraphNode,
  triggerKind: GraphRevisionTrigger,
): RevisionEligibility {
  const policy = triggerNode.revision;
  if (!policy) {
    return { allowed: false, reason: "未配置自动打回策略。" };
  }
  const triggers = policy.triggerOn ?? defaultRevisionTriggers(triggerNode);
  if (!triggers.includes(triggerKind)) {
    return { allowed: false, reason: `触发类型 ${triggerKind} 不在自动打回范围内。` };
  }
  const targetNode = graph.plan.nodes.find((candidate) => candidate.id === policy.targetNodeId);
  if (!targetNode || graphNodeKind(targetNode) !== "agent") {
    return { allowed: false, reason: "打回目标节点不存在或不是 Agent 节点。" };
  }
  const affectedIds = collectRevisionSubgraph(graph.plan, policy.targetNodeId, triggerNode.id);
  if (!affectedIds.has(policy.targetNodeId) || !affectedIds.has(triggerNode.id)) {
    return { allowed: false, reason: "打回目标不是当前节点的上游前置节点。" };
  }

  const edgeKey = revisionEdgeKey(triggerNode.id, policy.targetNodeId);
  const currentEdgeRounds = graph.revisionCountsByEdge?.[edgeKey] ?? 0;
  if (currentEdgeRounds >= policy.maxRounds) {
    return {
      allowed: false,
      reason: `该返工路径已达到最大返工轮次（${currentEdgeRounds}/${policy.maxRounds}）。`,
    };
  }
  const maxTotalRounds = effectiveMaxTotalRevisionRounds(graph.plan);
  const currentTotalRounds = graph.revisionCount ?? 0;
  if (currentTotalRounds >= maxTotalRounds) {
    return {
      allowed: false,
      reason: `整图已达到最大返工总轮次（${currentTotalRounds}/${maxTotalRounds}）。`,
    };
  }
  const maxTotalAttempts = effectiveMaxTotalAttempts(graph.plan);
  const projectedAttempts = countGraphTotalAttempts(graph) + affectedIds.size;
  if (projectedAttempts > maxTotalAttempts) {
    return {
      allowed: false,
      reason: `整图累计节点尝试次数将超出预算上限（${projectedAttempts}/${maxTotalAttempts}）。`,
    };
  }

  return {
    allowed: true,
    edgeKey,
    targetNodeId: policy.targetNodeId,
    nextEdgeRound: currentEdgeRounds + 1,
    nextTotalRound: currentTotalRounds + 1,
    affectedIds,
    workspaceBase: policy.workspaceBase ?? "previous_attempt",
  };
}

export function formatVerificationFailureSummary(report: VerificationReport): string {
  const lines: string[] = [report.summary];
  for (const [index, issue] of report.issues.slice(0, 10).entries()) {
    const prefix = issue.location ? `[${issue.location}] ` : "";
    lines.push(`${index + 1}. ${prefix}${issue.message}`);
    if (issue.hint) lines.push(`   建议：${issue.hint}`);
  }
  return lines.join("\n").slice(0, 8000);
}

export function buildInNodeVerifyFeedbackPrompt(
  report: VerificationReport,
  round: number,
  maxRounds: number,
): string {
  const sections: string[] = [
    `【自动验收未通过 · 节点内返工第 ${round}/${maxRounds} 轮】`,
    `验收摘要：${report.summary}`,
  ];
  if (report.issues.length > 0) {
    sections.push(
      "发现的问题：\n" +
        report.issues
          .slice(0, 15)
          .map((issue, idx) => {
            const loc = issue.location ? `（${issue.location}）` : "";
            const hint = issue.hint ? `\n   修复提示：${issue.hint}` : "";
            return `${idx + 1}. ${issue.message}${loc}${hint}`;
          })
          .join("\n"),
    );
  }
  if (report.stderrExcerpt) {
    sections.push(`错误输出片段：\n\`\`\`\n${report.stderrExcerpt.slice(-1800)}\n\`\`\``);
  } else if (report.stdoutExcerpt) {
    sections.push(`标准输出片段：\n\`\`\`\n${report.stdoutExcerpt.slice(-1800)}\n\`\`\``);
  }
  sections.push(
    "请直接在当前工作区已有改动基础上修复上述问题，不要推倒重写。修复并自查通过后，请使用一个新的 key 再次调用 task_graph_report（action=submit）提交最终成果。",
  );
  return sections.join("\n\n").slice(0, 8000);
}

export function buildCrossNodeRevisionFeedbackPrompt(
  feedback: NonNullable<GraphAttempt["revisionFeedback"]>,
): string {
  return [
    `【下游节点打回返工 · 第 ${feedback.round} 轮】`,
    `触发节点：${feedback.fromNodeTitle}（${feedback.fromNodeId}）`,
    `打回原因与具体问题：\n${feedback.reason}`,
    "请基于当前工作区保留的上一轮成果直接定位并修复上述问题，完成后调用 task_graph_report（action=submit）提交修复版本。",
  ].join("\n\n");
}

export function formatVerificationReportMarkdown(
  node: GraphNode,
  report: VerificationReport,
): string {
  const statusLabel =
    report.status === "passed" ? "通过" : report.status === "failed" ? "未通过" : "运行异常";
  const lines: string[] = [`# ${node.title} · 验收结果（${statusLabel}）`, "", report.summary];
  if (report.exitCode !== undefined && report.exitCode !== null) {
    lines.push("", `- 退出码：\`${report.exitCode}\``);
  }
  if (report.durationMs !== undefined) {
    lines.push(`- 耗时：${report.durationMs}ms`);
  }
  if (report.issues.length > 0) {
    lines.push("", "## 检查问题", "");
    for (const issue of report.issues) {
      const loc = issue.location ? `\`${issue.location}\` ` : "";
      lines.push(`- ${loc}${issue.message}`);
      if (issue.hint) lines.push(`  - 建议：${issue.hint}`);
    }
  }
  if (report.stdoutExcerpt) {
    lines.push("", "## 输出日志", "", "```text", report.stdoutExcerpt.slice(-2000), "```");
  }
  if (report.stderrExcerpt) {
    lines.push("", "## 错误日志", "", "```text", report.stderrExcerpt.slice(-2000), "```");
  }
  return lines.join("\n");
}

export function formatApprovalHandoffMarkdown(
  node: GraphNode,
  approval: NonNullable<GraphAttempt["approval"]>,
): string {
  const decisionLabel = approval.decision === "approved" ? "已通过审批" : "已驳回审批";
  const lines: string[] = [`# ${node.title} · ${decisionLabel}`, "", `- 审批时间：${approval.at}`];
  if (node.approvalPrompt?.trim()) {
    lines.push("", "## 审批说明", "", node.approvalPrompt.trim());
  }
  if (approval.checkedItems?.length) {
    lines.push("", "## 已确认清单", "");
    for (const item of approval.checkedItems) {
      lines.push(`- [x] ${item}`);
    }
  }
  if (approval.note?.trim()) {
    lines.push("", "## 审批意见", "", approval.note.trim());
  }
  return lines.join("\n");
}
