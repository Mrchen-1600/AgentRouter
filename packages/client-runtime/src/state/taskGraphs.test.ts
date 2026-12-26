import {
  ProjectId,
  ProviderInstanceId,
  RunId,
  ThreadId,
  type GraphRecord,
} from "@agentrouter/contracts";
import { describe, expect, it } from "vite-plus/test";
import {
  graphAttentionSummary,
  graphLaunchIssue,
  graphNodeActions,
  graphNodeSummaryText,
  graphPromptReview,
  newGraphNode,
} from "./taskGraphs.ts";
import { threadAttention } from "./threadInbox.ts";

const model = { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.6" };

describe("taskGraphs helpers", () => {
  it("creates worktree nodes with autoCapture enabled by default", () => {
    const node = newGraphNode("impl");
    expect(node.workspace).toBe("worktree");
    expect(node.autoCapture).toBe(true);
  });

  it("distinguishes human-blocked waiting/needs_report graphs from truly running graphs", () => {
    const record: GraphRecord = {
      projectId: ProjectId.make("acme"),
      threadId: ThreadId.make("t1"),
      revision: 3,
      generation: 1,
      phase: "active",
      plan: {
        goal: "修复导出功能",
        model,
        mode: "full-access",
        nodes: [
          {
            id: "impl",
            title: "核心实现",
            task: "实现修复",
            role: "implementation",
            after: [],
            workspace: "worktree",
            autoCapture: false,
          },
          {
            id: "review",
            title: "独立审查",
            task: "审查修复",
            role: "review",
            after: ["impl"],
            workspace: "integrated",
          },
        ],
      },
      attempts: [
        {
          id: "impl",
          attempt: 1,
          state: "awaiting_artifact",
          roleLabel: "开发",
          rolePrompt: "实现",
          model,
          mode: "full-access",
          files: ["src/a.ts"],
          result: "",
          submission: { key: "k", summary: "已提交成果摘要", runId: RunId.make("r1") },
        },
        {
          id: "review",
          attempt: 1,
          state: "pending",
          roleLabel: "代码审查",
          rolePrompt: "审查",
          model,
          mode: "full-access",
        },
      ],
    };
    const summary = graphAttentionSummary(record);
    expect(summary.needsHumanCount).toBe(1);
    expect(summary.runningCount).toBe(0);
    expect(summary.label).toBe("需你处理 (1)");
    expect(graphNodeSummaryText(record.attempts[0]!)).toBe("已提交成果摘要");
  });

  it("exposes checkpoint resume only when an interrupted/failed/cancelled node has an existing child thread", () => {
    const base = {
      id: "impl",
      attempt: 1,
      roleLabel: "开发",
      rolePrompt: "实现",
      model,
      mode: "full-access" as const,
    };
    expect(
      graphNodeActions({ ...base, state: "interrupted", child: ThreadId.make("child-1") }),
    ).toMatchObject({ resume: true, retry: true });
    expect(graphNodeActions({ ...base, state: "interrupted" })).toMatchObject({
      resume: false,
      retry: true,
    });
    expect(
      graphNodeActions({ ...base, state: "conflict", child: ThreadId.make("child-1") }),
    ).toMatchObject({ resume: false, retry: true });
    expect(graphNodeActions({ ...base, state: "waiting_approval" })).toMatchObject({
      approve: true,
      reject: true,
      cancel: true,
    });
  });

  it("allows zero-token command and approval gates in launch/prompt review and surfaces blocked graphs in threadAttention", () => {
    const cmdGate = newGraphNode("cmd", "command_gate");
    const approveGate = { ...newGraphNode("approve", "approval_gate"), after: ["cmd"] };
    const plan = {
      goal: "Run check and approve",
      model,
      mode: "full-access" as const,
      nodes: [cmdGate, approveGate],
    };
    expect(graphLaunchIssue(plan, [])).toBeUndefined();
    expect(graphPromptReview(plan, []).issue).toBeUndefined();

    const items = threadAttention([
      {
        id: ThreadId.make("t-graph"),
        title: "Release pipeline",
        latestRun: null,
        hasPendingUserInput: false,
        pendingSubagentRequest: null,
        archivedAt: null,
        taskGraphSummary: {
          phase: "blocked",
          totalCount: 2,
          doneCount: 1,
          runningCount: 0,
          needsHumanCount: 1,
        },
      },
    ]);
    expect(items).toEqual([
      {
        threadId: ThreadId.make("t-graph"),
        title: "Release pipeline",
        kind: "task_graph",
        key: "task-graph:t-graph:blocked:1",
        count: 1,
      },
    ]);
  });
});
