import { ThreadId, type FileSemanticMeta, type ProjectEntry } from "@agentrouter/contracts";
import { describe, expect, it } from "vite-plus/test";

import {
  buildSemanticFileGroups,
  extractThreadFileAttributions,
  formatAttributionBadge,
  mergeFileSemanticView,
  type FileAttributionTreeData,
} from "./fileAttribution";

const ROOT_THREAD = ThreadId.make("thr_main");
const SUB_THREAD = ThreadId.make("thr_sub");

describe("fileAttribution", () => {
  it("groups main outputs, subagent outputs, task inputs, and other workspace files", () => {
    const entries: ProjectEntry[] = [
      { path: "BRIEF.md", kind: "file" },
      { path: "SOURCES.md", kind: "file" },
      { path: "review.json", kind: "file" },
      { path: "workspace/notes.md", kind: "file" },
    ];

    const gitTreeData: FileAttributionTreeData = {
      lanes: [
        {
          id: "main",
          name: "商品宣称证据与合规审校",
          color: "blue",
          relay: ["main"],
          isSubagent: false,
          modelName: "Gemini 4 Neon",
          providerName: "Antigravity",
        },
        {
          id: "sub-1",
          name: "包装证据审查",
          color: "purple",
          relay: ["sub-1"],
          isSubagent: true,
          childThreadId: SUB_THREAD,
          modelName: "GPT-6.2-Sol",
          providerName: "Codex",
        },
      ],
      events: [
        {
          id: "ev-1",
          index: 0,
          time: 0,
          lane: "main",
          actor: "main",
          kind: "checkpoint",
          label: "Checkpoint",
          summary: "输出最终合规审查结果",
          evidenceTimestamp: "2026-12-07T00:00:00.000Z",
          filePaths: ["/tmp/ws/review.json"],
          detail: {
            itemType: "checkpoint",
            statusCode: "completed",
            changedFiles: [{ operation: "modified", path: "review.json" }],
          },
        },
        {
          id: "ev-2",
          index: 1,
          time: 1,
          lane: "sub-1",
          actor: "sub-1",
          kind: "commit",
          label: "创建 workspace/notes.md",
          summary: "记录子代理核对笔记",
          evidenceTimestamp: "2026-12-07T00:00:01.000Z",
          filePaths: ["workspace/notes.md"],
          detail: {
            itemType: "file_change",
            statusCode: "completed",
            changedFiles: [{ operation: "create", path: "workspace/notes.md" }],
          },
        },
      ],
    };

    const { attributions, inputFiles } = extractThreadFileAttributions({
      threadId: ROOT_THREAD,
      workspaceRoot: "/tmp/ws",
      rows: [
        {
          item: {
            id: "msg-1",
            type: "user_message",
            text: "请阅读 BRIEF.md 并核对 SOURCES.md",
          },
        } as never,
        {
          item: {
            id: "fc-1",
            type: "file_change",
            fileName: "/private/tmp/ws/review.json",
            diffStr: "--- /dev/null\n+++ /private/tmp/ws/review.json\n@@ -0,0 +1 @@\n+{}\n",
          },
        } as never,
      ],
      gitTreeData,
      workspaceFilePaths: new Set(entries.map((entry) => entry.path)),
    });

    const serverMeta = new Map<string, FileSemanticMeta>([
      [
        "review.json",
        {
          relativePath: "review.json",
          summary: "最终合规审查 JSON 交付件",
          summarySource: "heuristic",
          attribution: null,
          updatedAt: "2026-12-07T00:00:00.000Z",
        },
      ],
    ]);

    const merged = mergeFileSemanticView({
      entries,
      serverMetaByPath: serverMeta,
      liveAttributions: attributions,
      inputFiles,
    });
    const groups = buildSemanticFileGroups(merged);

    expect(groups.map((group) => group.kind)).toEqual(["main", "subagent", "input"]);
    expect(groups[0]?.items[0]?.relativePath).toBe("review.json");
    expect(groups[0]?.items[0]?.summary).toBe("最终合规审查 JSON 交付件");
    expect(formatAttributionBadge(groups[0]!.items[0]!.attribution!)).toContain("Gemini 4 Neon");
    expect(formatAttributionBadge(groups[0]!.items[0]!.attribution!)).toContain("(生成)");
    expect(groups[1]?.items[0]?.relativePath).toBe("workspace/notes.md");
    expect(groups[2]?.items.map((item) => item.relativePath)).toEqual(["BRIEF.md", "SOURCES.md"]);
  });
});
