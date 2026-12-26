import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { AgentRoleId } from "./agentRoles.ts";
import { ProjectId, TrimmedNonEmptyString } from "./baseSchemas.ts";
import { ModelSelection } from "./modelSelection.ts";

export const ModelFamily = Schema.Literals([
  "anthropic",
  "openai",
  "google",
  "xai",
  "deepseek",
  "meta",
  "mistral",
  "other",
]);
export type ModelFamily = typeof ModelFamily.Type;

export function inferModelFamily(input: {
  readonly model?: string | null | undefined;
  readonly driver?: string | null | undefined;
}): ModelFamily {
  const rawModel = input.model?.trim().toLowerCase() ?? "";
  if (rawModel.length > 0) {
    const bare = rawModel.includes("/") ? rawModel.slice(rawModel.lastIndexOf("/") + 1) : rawModel;
    if (
      rawModel.startsWith("anthropic/") ||
      /(^|[-_/.])(claude|opus|sonnet|haiku)($|[-_/.0-9])/.test(bare)
    ) {
      return "anthropic";
    }
    if (
      rawModel.startsWith("openai/") ||
      /(^|[-_/.])(gpt|codex|chatgpt|o1|o3|o4)($|[-_/.0-9])/.test(bare)
    ) {
      return "openai";
    }
    if (
      rawModel.startsWith("google/") ||
      rawModel.startsWith("gemini/") ||
      /(^|[-_/.])(gemini|gemma|palm)($|[-_/.0-9])/.test(bare)
    ) {
      return "google";
    }
    if (rawModel.startsWith("xai/") || /(^|[-_/.])grok($|[-_/.0-9])/.test(bare)) {
      return "xai";
    }
    if (rawModel.startsWith("deepseek/") || /(^|[-_/.])deepseek($|[-_/.0-9])/.test(bare)) {
      return "deepseek";
    }
    if (rawModel.startsWith("meta/") || /(^|[-_/.])llama($|[-_/.0-9])/.test(bare)) {
      return "meta";
    }
    if (
      rawModel.startsWith("mistral/") ||
      /(^|[-_/.])(mistral|mixtral|codestral|devstral)($|[-_/.0-9])/.test(bare)
    ) {
      return "mistral";
    }
  }

  // Multi-family hosts (cursor, opencode, antigravity, pi, muse) stay "other" when model slug is ambiguous.
  const driver = input.driver?.trim().toLowerCase() ?? "";
  if (driver === "claudeagent" || driver === "claude") return "anthropic";
  if (driver === "codex" || driver === "openai") return "openai";
  if (driver === "grok") return "xai";
  return "other";
}

export const RoutingTier = Schema.Literals(["fast", "balanced", "strong"]);
export type RoutingTier = typeof RoutingTier.Type;

export const RoutingTaskKind = Schema.Literals([
  "thread",
  "subagent",
  "task_graph_node",
  "knowledge_distill",
  "text_generation",
  "scheduled_task",
]);
export type RoutingTaskKind = typeof RoutingTaskKind.Type;

export const RoutingStrategy = Schema.Literals([
  "explicit",
  "role_default",
  "tier_policy",
  "cross_family_review",
  "healthy_pool",
  "fallback",
]);
export type RoutingStrategy = typeof RoutingStrategy.Type;

export const RoutingDecision = Schema.Struct({
  selection: ModelSelection,
  family: ModelFamily,
  strategy: RoutingStrategy,
  tier: Schema.optionalKey(RoutingTier),
  reason: TrimmedNonEmptyString.check(Schema.isMaxLength(240)),
  avoidedFamilies: Schema.optionalKey(Schema.Array(ModelFamily).check(Schema.isMaxLength(8))),
  constraintSatisfied: Schema.optionalKey(Schema.Boolean),
});
export type RoutingDecision = typeof RoutingDecision.Type;

const DEFAULT_ROLE_ROUTING_TIERS: Readonly<Record<string, RoutingTier>> = {
  research: "fast",
  implementation: "balanced",
  frontend: "balanced",
  backend: "balanced",
  debugger: "balanced",
  test: "balanced",
  design: "strong",
  review: "strong",
};

export const ModelRoutingTiers = Schema.Struct({
  fast: Schema.NullOr(ModelSelection).pipe(Schema.withDecodingDefault(Effect.succeed(null))),
  balanced: Schema.NullOr(ModelSelection).pipe(Schema.withDecodingDefault(Effect.succeed(null))),
  strong: Schema.NullOr(ModelSelection).pipe(Schema.withDecodingDefault(Effect.succeed(null))),
});
export type ModelRoutingTiers = typeof ModelRoutingTiers.Type;

export const ModelRoutingSettings = Schema.Struct({
  enabled: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(true))),
  tiers: ModelRoutingTiers.pipe(
    Schema.withDecodingDefault(Effect.succeed(Schema.decodeSync(ModelRoutingTiers)({}))),
  ),
  roleTiers: Schema.Record(Schema.String, RoutingTier).pipe(
    Schema.withDecodingDefault(Effect.succeed({ ...DEFAULT_ROLE_ROUTING_TIERS })),
  ),
  distillTier: Schema.NullOr(RoutingTier).pipe(Schema.withDecodingDefault(Effect.succeed("fast"))),
  crossFamilyReview: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(true))),
  healthyPoolRouting: Schema.Boolean.pipe(Schema.withDecodingDefault(Effect.succeed(true))),
});
export type ModelRoutingSettings = typeof ModelRoutingSettings.Type;

export const ModelRoutingSettingsPatch = Schema.Struct({
  enabled: Schema.optionalKey(Schema.Boolean),
  tiers: Schema.optionalKey(
    Schema.Struct({
      fast: Schema.optionalKey(Schema.NullOr(ModelSelection)),
      balanced: Schema.optionalKey(Schema.NullOr(ModelSelection)),
      strong: Schema.optionalKey(Schema.NullOr(ModelSelection)),
    }),
  ),
  roleTiers: Schema.optionalKey(Schema.Record(Schema.String, RoutingTier)),
  distillTier: Schema.optionalKey(Schema.NullOr(RoutingTier)),
  crossFamilyReview: Schema.optionalKey(Schema.Boolean),
  healthyPoolRouting: Schema.optionalKey(Schema.Boolean),
});
export type ModelRoutingSettingsPatch = typeof ModelRoutingSettingsPatch.Type;

export const RoutingPreviewInput = Schema.Struct({
  projectId: Schema.optionalKey(Schema.NullOr(ProjectId)),
  taskKind: RoutingTaskKind,
  roleId: Schema.optionalKey(Schema.NullOr(AgentRoleId)),
  explicitSelection: Schema.optionalKey(Schema.NullOr(ModelSelection)),
  fallbackSelection: Schema.optionalKey(Schema.NullOr(ModelSelection)),
  preferredTier: Schema.optionalKey(Schema.NullOr(RoutingTier)),
  avoidFamilies: Schema.optionalKey(Schema.Array(ModelFamily).check(Schema.isMaxLength(8))),
  requireMcpTools: Schema.optionalKey(Schema.Boolean),
});
export type RoutingPreviewInput = typeof RoutingPreviewInput.Type;

export class RoutingResolutionError extends Schema.TaggedError<RoutingResolutionError>()(
  "RoutingResolutionError",
  {
    reason: Schema.Literals(["no_available_model", "settings_unavailable"]),
    detail: TrimmedNonEmptyString,
  },
) {
  override get message(): string {
    return this.detail;
  }
}
