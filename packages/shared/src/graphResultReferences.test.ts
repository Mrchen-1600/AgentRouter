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

  it("finds repository references in markdown without interpreting code or unsafe paths", () => {
    expect(graphResultReferences(report).map(({ path, lines }) => [path, lines])).toEqual([
      ["src/store.ts", [12, 19, 42]],
      ["src/empty.ts", [1]],
      ["src/store.ts", [19]],
    ]);
  });

  it("makes each cited line clickable only when a fixed source can be opened", () => {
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
    ]);
    expect(enabled.markdown).toContain("```ts\nsrc/hidden.ts:8\n```");
    expect(graphResultFileLine("first\r\nsecond\r\n", 2)).toBe(2);
    expect(graphResultFileLine("first\r\nsecond\r\n", 3)).toBeNull();
  });
});
