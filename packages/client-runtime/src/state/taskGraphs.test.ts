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
  graphNodeActions,
  graphNodeSummaryText,
  newGraphNode,
} from "./taskGraphs.ts";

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
  });
});
