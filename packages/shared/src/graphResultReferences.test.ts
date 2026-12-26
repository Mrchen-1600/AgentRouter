import { describe, expect, it } from "vite-plus/test";
import {
  graphResultFileLine,
  graphResultReferences,
  renderGraphResultReferences,
} from "./graphResultReferences.ts";

describe("graph result references", () => {
  const report = [
    "- src/store.ts:12,19,42 和 `src/empty.ts:1`。",
    "- [来源](./src/store.ts#L19)",
    "- [外部](https://example.com/src/store.ts:12)",
    "```ts",
    "src/hidden.ts:8",
    "```",
    "路径 /tmp/absolute.ts:44、../escape.ts:9、src/range.ts:12-13、src/invalid.ts:12,0。",
  ].join("\n");

  it("finds repository references in markdown including line ranges without unsafe paths", () => {
    expect(graphResultReferences(report).map(({ path, lines }) => [path, lines])).toEqual([
      ["src/store.ts", [12, 19, 42]],
      ["src/empty.ts", [1]],
      ["src/store.ts", [19]],
      ["src/range.ts", [12]],
    ]);
  });

  it("makes each cited line clickable in pinned mode and linkifies workspace paths when enabled", () => {
    const disabled = renderGraphResultReferences(report, false);
    expect(disabled.markdown).toContain("src/store.ts:12,19,42 和 `src/empty.ts:1`");
    expect(disabled.markdown).toContain("- 来源\n- [外部]");
    expect(disabled.targets.size).toBe(0);

    const enabled = renderGraphResultReferences(report, true);
    expect([...enabled.targets.values()]).toEqual([
      { path: "src/store.ts", line: 12 },
      { path: "src/store.ts", line: 19 },
      { path: "src/store.ts", line: 42 },
      { path: "src/empty.ts", line: 1 },
      { path: "src/store.ts", line: 19 },
      { path: "src/range.ts", line: 12 },
    ]);
    expect(enabled.markdown).toContain("```ts\nsrc/hidden.ts:8\n```");
    expect(graphResultFileLine("first\r\nsecond\r\n", 2)).toBe(2);
    expect(graphResultFileLine("first\r\nsecond\r\n", 3)).toBeNull();

    const workspaceReport = [
      "完整版：E:/project_by_agent/AgentRouter/report.md",
      "See E:/project_by_agent/AgentRouter/TaskGraph.browser.test.tsx.",
      "| 启动链 | bin.ts:9-49 → binMain.ts:6-45 | bootstrap.ts、TaskGraph.browser.test.tsx、Node.js |",
      "- apps/server/scripts/sync-speech-catalog.ts:1-36",
      "- [已有链接](./src/store.ts#L19)",
    ].join("\n");
    const workspace = renderGraphResultReferences(workspaceReport, {
      pinned: false,
      workspaceLinks: true,
    });
    expect(workspace.markdown).toContain(
      "[E:/project_by_agent/AgentRouter/report.md](<E:/project_by_agent/AgentRouter/report.md>)",
    );
    expect(workspace.markdown).toContain(
      "See [E:/project_by_agent/AgentRouter/TaskGraph.browser.test.tsx](<E:/project_by_agent/AgentRouter/TaskGraph.browser.test.tsx>).",
    );
    expect(workspace.markdown).toContain("[bin.ts:9-49](<bin.ts#L9>)");
    expect(workspace.markdown).toContain("[binMain.ts:6-45](<binMain.ts#L6>)");
    expect(workspace.markdown).toContain("[bootstrap.ts](<bootstrap.ts>)");
    expect(workspace.markdown).toContain(
      "[TaskGraph.browser.test.tsx](<TaskGraph.browser.test.tsx>)",
    );
    expect(workspace.markdown).toContain("Node.js");
    expect(workspace.markdown).not.toContain("[Node.js]");
    expect(workspace.markdown).toContain(
      "[apps/server/scripts/sync-speech-catalog.ts:1-36](<apps/server/scripts/sync-speech-catalog.ts#L1>)",
    );
    expect(workspace.markdown).toContain("[已有链接](./src/store.ts#L19)");
  });
});
