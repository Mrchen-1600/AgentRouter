import {
  DEFAULT_SERVER_SETTINGS,
  ProviderDriverKind,
  ProviderInstanceId,
  type ServerProvider,
  type ServerSettings,
} from "@agentrouter/contracts";
import * as DateTime from "effect/DateTime";
import { describe, expect, it } from "vite-plus/test";
import { resolveModelRouting, scoreProviderForModel } from "./routingPolicy.ts";

const NOW = DateTime.toEpochMillis(DateTime.makeUnsafe("2026-12-26T12:00:00.000Z"));
const isoAt = (ms: number) => DateTime.formatIso(DateTime.makeUnsafe(ms));

function makeProvider(input: {
  readonly instanceId: string;
  readonly driver: string;
  readonly models: readonly string[];
  readonly usedPercent?: number;
  readonly resetsInMins?: number;
  readonly windowDurationMins?: number;
  readonly status?: "ready" | "warning" | "error" | "disabled";
}): ServerProvider {
  return {
    instanceId: ProviderInstanceId.make(input.instanceId),
    driver: ProviderDriverKind.make(input.driver),
    enabled: true,
    installed: true,
    version: "1.0.0",
    status: input.status ?? "ready",
    auth: { status: "authenticated" },
    checkedAt: isoAt(NOW),
    models: input.models.map((slug, index) => ({
      slug,
      name: slug,
      isDefault: index === 0,
      isCustom: false,
      capabilities: null,
    })),
    slashCommands: [],
    skills: [],
    ...(input.usedPercent !== undefined
      ? {
          usageLimits: {
            checkedAt: isoAt(NOW),
            windows: [
              {
                id: "five_hour",
                kind: "session" as const,
                label: "5h",
                usedPercent: input.usedPercent,
                resetsAt: isoAt(NOW + (input.resetsInMins ?? 120) * 60_000),
                windowDurationMins: input.windowDurationMins ?? 300,
              },
            ],
          },
        }
      : {}),
  };
}

describe("routingPolicy", () => {
  it("does not apply ahead-of-pace penalty in freshly opened windows (cold-start guard)", () => {
    // 5h window (300m), 285m left -> only 5% elapsed, 12% used -> paceOf is "ahead", but elapsed < 0.35
    const freshWindow = makeProvider({
      instanceId: "claude-a",
      driver: "claudeAgent",
      models: ["claude-sonnet-4-5"],
      usedPercent: 12,
      resetsInMins: 285,
      windowDurationMins: 300,
    });
    const freshScore = scoreProviderForModel(freshWindow, "claude-sonnet-4-5", NOW);
    expect(freshScore.eligible).toBe(true);
    expect(freshScore.paceAhead).toBe(false);

    // 5h window (300m), 120m left -> 60% elapsed, 75% used -> paceOf is "ahead" and elapsed >= 0.35
    const midWindow = makeProvider({
      instanceId: "claude-b",
      driver: "claudeAgent",
      models: ["claude-sonnet-4-5"],
      usedPercent: 75,
      resetsInMins: 120,
      windowDurationMins: 300,
    });
    const midScore = scoreProviderForModel(midWindow, "claude-sonnet-4-5", NOW);
    expect(midScore.eligible).toBe(true);
    expect(midScore.paceAhead).toBe(true);
  });

  it("routes review nodes across model families even across multi-family hosts", () => {
    const claude = makeProvider({
      instanceId: "claudeAgent",
      driver: "claudeAgent",
      models: ["claude-opus-4-6"],
      usedPercent: 10,
    });
    const antigravityClaude = makeProvider({
      instanceId: "antigravity",
      driver: "antigravity",
      models: ["claude-sonnet-4-6"],
      usedPercent: 5,
    });
    const codex = makeProvider({
      instanceId: "codex",
      driver: "codex",
      models: ["gpt-5.4"],
      usedPercent: 25,
    });

    const decision = resolveModelRouting({
      settings: DEFAULT_SERVER_SETTINGS,
      providers: [claude, antigravityClaude, codex],
      now: NOW,
      taskKind: "task_graph_node",
      roleId: "review",
      fallbackSelection: {
        instanceId: ProviderInstanceId.make("claudeAgent"),
        model: "claude-opus-4-6",
      },
      avoidFamilies: ["anthropic"],
    });

    expect(decision?.strategy).toBe("cross_family_review");
    expect(decision?.selection.instanceId).toBe("codex");
    expect(decision?.family).toBe("openai");
    expect(decision?.constraintSatisfied).toBe(true);
  });

  it("degrades gracefully with constraintSatisfied=false when no cross-family model exists", () => {
    const claude = makeProvider({
      instanceId: "claudeAgent",
      driver: "claudeAgent",
      models: ["claude-opus-4-6"],
      usedPercent: 20,
    });

    const decision = resolveModelRouting({
      settings: DEFAULT_SERVER_SETTINGS,
      providers: [claude],
      now: NOW,
      taskKind: "task_graph_node",
      roleId: "review",
      fallbackSelection: {
        instanceId: ProviderInstanceId.make("claudeAgent"),
        model: "claude-opus-4-6",
      },
      avoidFamilies: ["anthropic"],
    });

    expect(decision?.selection.instanceId).toBe("claudeAgent");
    expect(decision?.constraintSatisfied).toBe(false);
    expect(decision?.avoidedFamilies).toEqual(["anthropic"]);
  });

  it("routes by configured tier policy and pools to a healthier sibling instance", () => {
    const claudePrimary = makeProvider({
      instanceId: "claude-1",
      driver: "claudeAgent",
      models: ["claude-sonnet-4-5", "claude-haiku-4-5"],
      usedPercent: 92,
      resetsInMins: 120,
    });
    const claudeBackup = makeProvider({
      instanceId: "claude-2",
      driver: "claudeAgent",
      models: ["claude-sonnet-4-5", "claude-haiku-4-5"],
      usedPercent: 15,
      resetsInMins: 120,
    });

    const settings: ServerSettings = {
      ...DEFAULT_SERVER_SETTINGS,
      providerInstances: {
        [ProviderInstanceId.make("claude-1")]: {
          driver: ProviderDriverKind.make("claudeAgent"),
          enabled: true,
        },
        [ProviderInstanceId.make("claude-2")]: {
          driver: ProviderDriverKind.make("claudeAgent"),
          enabled: true,
        },
      },
      modelRouting: {
        ...DEFAULT_SERVER_SETTINGS.modelRouting,
        tiers: {
          fast: { instanceId: ProviderInstanceId.make("claude-1"), model: "claude-haiku-4-5" },
          balanced: { instanceId: ProviderInstanceId.make("claude-1"), model: "claude-sonnet-4-5" },
          strong: null,
        },
      },
    };

    const decision = resolveModelRouting({
      settings,
      providers: [claudePrimary, claudeBackup],
      now: NOW,
      taskKind: "knowledge_distill",
    });

    expect(decision?.strategy).toBe("healthy_pool");
    expect(decision?.tier).toBe("fast");
    expect(decision?.selection.instanceId).toBe("claude-2");
    expect(decision?.selection.model).toBe("claude-haiku-4-5");
  });

  it("honors explicit selection whenever the explicit instance is ready", () => {
    const claude1 = makeProvider({
      instanceId: "claude-1",
      driver: "claudeAgent",
      models: ["claude-opus-4-6"],
      usedPercent: 80,
    });
    const claude2 = makeProvider({
      instanceId: "claude-2",
      driver: "claudeAgent",
      models: ["claude-opus-4-6"],
      usedPercent: 5,
    });

    const decision = resolveModelRouting({
      settings: DEFAULT_SERVER_SETTINGS,
      providers: [claude1, claude2],
      now: NOW,
      taskKind: "thread",
      explicitSelection: {
        instanceId: ProviderInstanceId.make("claude-1"),
        model: "claude-opus-4-6",
      },
    });

    expect(decision?.strategy).toBe("explicit");
    expect(decision?.selection.instanceId).toBe("claude-1");
  });

  it("never pool-switches across different drivers even when they expose the same model slug", () => {
    const claudePrimary = makeProvider({
      instanceId: "claudeAgent",
      driver: "claudeAgent",
      models: ["claude-sonnet-4-5"],
      usedPercent: 92,
      resetsInMins: 120,
    });
    const cursorAlt = makeProvider({
      instanceId: "cursor",
      driver: "cursor",
      models: ["claude-sonnet-4-5"],
      usedPercent: 5,
      resetsInMins: 120,
    });

    const settings: ServerSettings = {
      ...DEFAULT_SERVER_SETTINGS,
      providerInstances: {
        [ProviderInstanceId.make("claudeAgent")]: {
          driver: ProviderDriverKind.make("claudeAgent"),
          enabled: true,
        },
        [ProviderInstanceId.make("cursor")]: {
          driver: ProviderDriverKind.make("cursor"),
          enabled: true,
        },
      },
      modelRouting: {
        ...DEFAULT_SERVER_SETTINGS.modelRouting,
        tiers: {
          fast: null,
          balanced: {
            instanceId: ProviderInstanceId.make("claudeAgent"),
            model: "claude-sonnet-4-5",
            options: [{ id: "effort", value: "high" }],
          },
          strong: null,
        },
      },
    };

    const decision = resolveModelRouting({
      settings,
      providers: [claudePrimary, cursorAlt],
      now: NOW,
      taskKind: "task_graph_node",
      roleId: "implementation",
    });

    expect(decision?.strategy).toBe("tier_policy");
    expect(decision?.selection.instanceId).toBe("claudeAgent");
    expect(decision?.selection.model).toBe("claude-sonnet-4-5");
  });
});
