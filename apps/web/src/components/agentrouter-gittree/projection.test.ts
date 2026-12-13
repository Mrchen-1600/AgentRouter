import {
  CheckpointId,
  CheckpointScopeId,
  MessageId,
  NodeId,
  ProviderDriverKind,
  ProviderInstanceId,
  ThreadId,
  TurnItemId,
  type OrchestrationV2ProjectedTurnItem,
  type OrchestrationV2Subagent,
  type OrchestrationV2TurnItem,
  type OrchestrationV2TurnItemStatus,
} from "@agentrouter/contracts";
import * as DateTime from "effect/DateTime";
import { describe, expect, it } from "vite-plus/test";
import {
  formatDurationCompact,
  projectGitTree,
  projectSubagentTraceEvents,
  resolveModelDisplay,
  type TraceProviderCatalogEntry,
} from "./projection";

function row(
  id: string,
  status: OrchestrationV2TurnItemStatus = "running",
  node: string | null = null,
) {
  const now = DateTime.makeUnsafe("2026-11-15T00:00:00Z");
  return {
    position: 0,
    visibility: "local",
    sourceThreadId: ThreadId.make("thread"),
    sourceItemId: TurnItemId.make(id),
    item: {
      type: "dynamic_tool",
      toolName: "read_file",
      input: {},
      id: TurnItemId.make(id),
      threadId: ThreadId.make("thread"),
      runId: null,
      nodeId: node ? NodeId.make(node) : null,
      providerThreadId: null,
      providerTurnId: null,
      nativeItemRef: null,
      parentItemId: null,
      ordinal: 0,
      status,
      title: "Read file",
      startedAt: now,
      completedAt: null,
      updatedAt: now,
    },
  } satisfies OrchestrationV2ProjectedTurnItem;
}
describe("T3 event projection for AgentRouter GitTree", () => {
  it("replaces replayed source events with their latest state without duplicating nodes", () => {
    const data = projectGitTree([row("a"), row("a", "completed")], "Task");
    expect(data.events).toHaveLength(1);
    expect(data.events[0]).toMatchObject({
      id: "thread:a",
      running: false,
      statusCode: "completed",
    });
    expect(data.events[0]?.summary).toContain("Unknown");
  });
  it("distinguishes failure, cancellation and interruption", () => {
    for (const status of ["failed", "cancelled", "interrupted"] as const) {
      const data = projectGitTree([row("a", status)], "Task");
      expect(data.events[0]).toMatchObject({
        statusCode: status,
        fail: status === "failed",
        unverified: status !== "failed",
      });
      expect(data.lanes[0]?.statusLabel).not.toBe("Completed");
    }
  });
  it("distinguishes a missing tool receipt from an ordinary interruption", () => {
    const stopped = row("stopped", "interrupted");
    const recovered = {
      ...stopped,
      item: { ...stopped.item, toolOutcome: "unknown_after_restart" as const },
    };
    expect(projectGitTree([recovered], "Task").events[0]?.summary).toContain("Verify the result");
    expect(projectGitTree([stopped], "Task").events[0]?.summary).not.toContain("Verify the result");
  });
  it("preserves agent identities and colors when earlier history is loaded", () => {
    const nodes = ["agent-a", "agent-b"].map((id) => ({
      id: NodeId.make(id),
      parentNodeId: null,
      kind: "subagent" as const,
    }));
    const original = projectGitTree([row("b", "running", "agent-b")], "Task", nodes);
    const restored = projectGitTree(
      [row("a", "completed", "agent-a"), row("b", "running", "agent-b")],
      "Task",
      nodes,
    );
    expect(restored.lanes.find((lane) => lane.id === original.lanes[0]?.id)).toEqual(
      original.lanes[0],
    );
  });
  it("does not invent a parent edge when the parent is missing", () => {
    const child = row("child");
    const withParent = {
      ...child,
      item: { ...child.item, parentItemId: TurnItemId.make("parent") },
    };
    expect(projectGitTree([withParent], "Task").events[0]?.reference).toBeUndefined();
    expect(projectGitTree([row("parent"), withParent], "Task").events[1]?.reference).toBe(
      "thread:parent",
    );
  });
  it("uses only a valid start and end pair for duration", () => {
    const item = row("a", "completed");
    const finished = {
      ...item,
      item: { ...item.item, completedAt: DateTime.makeUnsafe("2026-11-15T00:00:03Z") },
    };
    expect(projectGitTree([finished], "Task").events[0]?.summary).toContain("3.0 s");
  });
});

it("keeps ordinary tool execution nodes in the main lane", () => {
  const nodes = ["tool-a", "tool-b"].map((id) => ({
    id: NodeId.make(id),
    parentNodeId: null,
    kind: "tool_call" as const,
  }));
  const data = projectGitTree(
    [row("a", "completed", "tool-a"), row("b", "running", "tool-b")],
    "Task",
    nodes,
  );
  expect(data.lanes).toHaveLength(1);
});

describe("workspace files in GitTree", () => {
  const base = row("record", "completed");
  function paths(
    item: OrchestrationV2TurnItem,
    visibility: OrchestrationV2ProjectedTurnItem["visibility"] = base.visibility,
  ) {
    return projectGitTree([{ ...base, item, visibility }], "Catalog", [], "completed", {
      workspaceRoot: "/repo/catalog",
      repositoryRoot: "/repo",
    }).events[0]?.filePaths;
  }

  it("opens current paths of a multi-file edit, excluding deleted, renamed-away and outside files", () => {
    expect(
      paths({
        ...base.item,
        type: "file_change",
        fileName: "before.json",
        changes: [
          { operation: "update", path: "/repo/catalog/review.json", oldPath: "before.json" },
          { operation: "delete", path: "retired.json" },
          { operation: "add", path: "./notes.md" },
          { operation: "update", path: "../another-project/source.md" },
        ],
      }),
    ).toEqual(["review.json", "notes.md"]);
    expect(paths({ ...base.item, type: "file_change", fileName: "review.json" })).toEqual([
      "review.json",
    ]);
  });

  it("opens named tool inputs and outputs, deduplicates paths and omits unrelated values", () => {
    expect(
      paths({
        ...base.item,
        type: "dynamic_tool",
        toolName: "review_claims",
        input: { file_path: "/repo/catalog/SOURCES.md", prompt: "Also read ignored.txt" },
        output: { output_path: "handoff/review.json", path: "./SOURCES.md" },
      }),
    ).toEqual(["SOURCES.md", "handoff/review.json"]);
    expect(
      paths({
        ...base.item,
        type: "command_execution",
        input: "cat review.json",
        output: "review.json",
      }),
    ).toEqual([]);
  });

  it("opens actual Markdown links, including references, but leaves code examples and external URLs in the timeline", () => {
    expect(
      paths({
        ...base.item,
        type: "assistant_message",
        messageId: MessageId.make("answer"),
        streaming: false,
        text: [
          "Read [the review](<handoff/output review.json>) and [the source][packet].",
          "[packet]: /repo/catalog/SOURCES.md#L3",
          "Example: `[example](never.md)`",
          "[outside](file:///private/data.md) [online](https://example.com/file.json)",
        ].join("\n\n"),
      }),
    ).toEqual(["handoff/output review.json", "SOURCES.md"]);
  });

  it("resolves repository-relative checkpoint names and leaves inherited paths to their source thread", () => {
    expect(
      paths({
        ...base.item,
        type: "checkpoint",
        checkpointId: CheckpointId.make("checkpoint"),
        scopeId: CheckpointScopeId.make("scope"),
        files: [
          { path: "catalog/review.json", kind: "modified", additions: 1, deletions: 0 },
          { path: "other/review.json", kind: "modified", additions: 1, deletions: 0 },
        ],
      }),
    ).toEqual(["review.json"]);
    expect(
      paths({ ...base.item, type: "file_change", fileName: "review.json" }, "inherited"),
    ).toEqual([]);
  });
});

describe("rich trace metadata, subagent models, and child trace projection", () => {
  const providers: readonly TraceProviderCatalogEntry[] = [
    {
      instanceId: ProviderInstanceId.make("acpRegistry_trae_cli"),
      driver: ProviderDriverKind.make("acpRegistry"),
      displayName: "Trae CLI",
      models: [
        {
          slug: "gpt-6.2-sol",
          name: "GPT-6.2 Sol",
        },
      ],
    },
    {
      instanceId: ProviderInstanceId.make("acpRegistry_doubao_cli"),
      driver: ProviderDriverKind.make("acpRegistry"),
      displayName: "Doubao CLI",
      models: [
        {
          slug: "11252080386",
          name: "Doubao Seed 2.0",
        },
      ],
    },
  ];

  it("formats compact durations cleanly across milliseconds, seconds, and minutes", () => {
    expect(formatDurationCompact(0)).toBe("<1ms");
    expect(formatDurationCompact(42)).toBe("42ms");
    expect(formatDurationCompact(1450)).toBe("1.45s");
    expect(formatDurationCompact(16380)).toBe("16.4s");
    expect(formatDurationCompact(125000)).toBe("2m 5s");
    expect(formatDurationCompact(null)).toBeNull();
  });

  it("resolves human-readable model names for subagent lanes instead of raw node ids", () => {
    const start = DateTime.makeUnsafe("2026-12-06T14:35:47.000Z");
    const end = DateTime.makeUnsafe("2026-12-06T14:36:03.400Z");
    const subagent: OrchestrationV2Subagent = {
      id: NodeId.make("node:delegated-task:command%3Amcp%3A123%3Adelegate-task%3Asubagent-a"),
      threadId: ThreadId.make("thread"),
      runId: null,
      parentNodeId: NodeId.make("root"),
      origin: "app_owned",
      createdBy: "agent",
      driver: ProviderDriverKind.make("acpRegistry"),
      providerInstanceId: ProviderInstanceId.make("acpRegistry_doubao_cli"),
      providerThreadId: null,
      childThreadId: ThreadId.make("child-thread-a"),
      nativeTaskRef: null,
      prompt: "Audit compliance claims",
      title: "Subagent B: Compliance Reviewer",
      model: "11252080386",
      status: "completed",
      result: "All 3 claims audited.",
      startedAt: start,
      completedAt: end,
      updatedAt: end,
    };
    const data = projectGitTree(
      [row("main-step", "completed")],
      "Main Task",
      [],
      "completed",
      undefined,
      {
        subagents: [subagent],
        providers,
      },
    );
    const subLane = data.lanes.find((lane) => lane.isSubagent);
    expect(subLane).toMatchObject({
      name: "Subagent B: Compliance Reviewer",
      providerName: "Doubao",
      modelName: "Doubao Seed 2.0",
      durationLabel: "16.4s",
      childThreadId: "child-thread-a",
    });
    expect(subLane?.name).not.toContain("command%3Amcp");
  });

  it("falls back to provider display name when an opaque numeric model id is not in catalog", () => {
    const resolved = resolveModelDisplay({
      providers,
      providerInstanceId: "acpRegistry_doubao_cli",
      model: "9999999999",
    });
    expect(resolved.modelName).toBe("Doubao");
    expect(resolved.providerName).toBe("Doubao");
  });

  it("projects subagent child thread items with one-line summaries and trace details", () => {
    const childRow = row("child-read", "completed");
    const finished: OrchestrationV2ProjectedTurnItem = {
      ...childRow,
      sourceThreadId: ThreadId.make("child-thread-a"),
      item: {
        ...childRow.item,
        type: "dynamic_tool",
        toolName: "Read",
        title: "Read /repo/BRIEF.md",
        input: { path: "/repo/BRIEF.md" },
        output: "Brief contents",
        completedAt: DateTime.makeUnsafe("2026-12-06T00:00:00.050Z"),
        startedAt: DateTime.makeUnsafe("2026-12-06T00:00:00.000Z"),
      },
    };
    const events = projectSubagentTraceEvents({
      rows: [finished],
      laneId: "thread:subagent-a",
      modelName: "GPT-6.2 Sol",
      providerName: "Trae CLI",
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      label: "Read /repo/BRIEF.md",
      durationLabel: "50ms",
      evidenceModel: "GPT-6.2 Sol",
    });
    expect(events[0]?.oneLineSummary).toContain("BRIEF.md");
    expect(events[0]?.detail).toMatchObject({
      itemType: "dynamic_tool",
      toolName: "Read",
      modelName: "GPT-6.2 Sol",
    });
  });
});
