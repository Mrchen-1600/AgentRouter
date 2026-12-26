import { describe, expect, it } from "vite-plus/test";
import { evaluateBudgetStatus, inferModelFamily } from "./index.ts";

describe("inferModelFamily", () => {
  it("normalizes model families across first-party and multi-family host drivers", () => {
    expect(inferModelFamily({ model: "claude-opus-4-6", driver: "antigravity" })).toBe("anthropic");
    expect(inferModelFamily({ model: "anthropic/claude-sonnet-4-5", driver: "opencode" })).toBe(
      "anthropic",
    );
    expect(inferModelFamily({ model: "gpt-5.4", driver: "cursor" })).toBe("openai");
    expect(inferModelFamily({ model: "openai/o3-mini", driver: "opencode" })).toBe("openai");
    expect(inferModelFamily({ model: "gemini-2.5-pro", driver: "antigravity" })).toBe("google");
    expect(inferModelFamily({ model: "grok-4", driver: "cursor" })).toBe("xai");
    expect(inferModelFamily({ model: "deepseek-r1", driver: "opencode" })).toBe("deepseek");
    expect(inferModelFamily({ model: "custom-model", driver: "claudeAgent" })).toBe("anthropic");
    expect(inferModelFamily({ model: "custom-model", driver: "codex" })).toBe("openai");
    // Multi-family hosts with unknown model slugs must not fabricate a family.
    expect(inferModelFamily({ model: "composer-1", driver: "cursor" })).toBe("other");
    expect(inferModelFamily({ model: "custom-local", driver: "opencode" })).toBe("other");
  });
});

describe("evaluateBudgetStatus", () => {
  it("evaluates ok, warning, and exceeded states across cost and token limits", () => {
    expect(
      evaluateBudgetStatus({
        estimatedCostUsd: 2,
        totalTokens: 50_000,
        maxCostUsd: null,
        maxTotalTokens: null,
      }),
    ).toBeNull();

    expect(
      evaluateBudgetStatus({
        estimatedCostUsd: 5,
        totalTokens: 100_000,
        maxCostUsd: 10,
        maxTotalTokens: 1_000_000,
        softAlertPercent: 80,
      }),
    ).toMatchObject({
      state: "ok",
      costUtilizationPercent: 50,
      tokenUtilizationPercent: 10,
    });

    expect(
      evaluateBudgetStatus({
        estimatedCostUsd: 8.2,
        totalTokens: 100_000,
        maxCostUsd: 10,
        maxTotalTokens: 1_000_000,
        softAlertPercent: 80,
      }),
    ).toMatchObject({
      state: "warning",
      costUtilizationPercent: 82,
    });

    expect(
      evaluateBudgetStatus({
        estimatedCostUsd: 4,
        totalTokens: 1_000_000,
        maxCostUsd: 10,
        maxTotalTokens: 1_000_000,
        softAlertPercent: 80,
      }),
    ).toMatchObject({
      state: "exceeded",
      tokenUtilizationPercent: 100,
    });
  });
});
