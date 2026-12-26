import {
  inferModelFamily,
  resolveProjectProviderInstanceEnabled,
  type AgentRoleId,
  type ModelFamily,
  type ModelRoutingSettings,
  type ModelSelection,
  type ProjectId,
  type RoutingDecision,
  type RoutingTaskKind,
  type RoutingTier,
  type ServerProvider,
  type ServerProviderUsageWindow,
  type ServerSettings,
} from "@agentrouter/contracts";
import {
  elapsedShare,
  paceOf,
  providerHealthState,
  remainingPercent,
  resolveHealthyFallbackSelections,
  type ProviderHealthState,
} from "@agentrouter/shared/usageLimits";

const POOL_SWITCH_HYSTERESIS = 15;
const PACE_ELAPSED_FLOOR = 0.35;
const PACE_AHEAD_PENALTY = 12;
const LOW_QUOTA_THRESHOLD = 10;
const LOW_QUOTA_PENALTY = 30;
const NEUTRAL_REMAINING_SCORE = 80;

export interface ProviderModelScore {
  readonly eligible: boolean;
  readonly score: number;
  readonly health: ProviderHealthState;
  readonly minRemainingPercent: number | null;
  readonly paceAhead: boolean;
}

function relevantActiveWindows(
  provider: ServerProvider,
  model: string,
  now: number,
): readonly ServerProviderUsageWindow[] {
  const active = (provider.usageLimits?.windows ?? []).filter(
    (window) =>
      !window.resetsAt ||
      !Number.isFinite(Date.parse(window.resetsAt)) ||
      Date.parse(window.resetsAt) > now,
  );
  switch (provider.driver) {
    case "cursor": {
      const api = active.filter((window) => window.id === "apiPercentUsed");
      const auto = active.filter((window) => window.id === "autoPercentUsed");
      return /^(auto|default|grok|composer)/.test(model) ? [...auto, ...api] : api;
    }
    case "antigravity": {
      const family = model.match(/^(gemini|claude|gpt)-/)?.[1];
      return active.filter((window) => {
        const pool = window.id.match(/^(gemini|claude|gpt|3p)-/)?.[1];
        return (
          pool === undefined ||
          family === undefined ||
          pool === family ||
          (pool === "3p" && (family === "claude" || family === "gpt"))
        );
      });
    }
    case "opencode":
      return active.filter(
        (window) => !window.id.startsWith("go_") || model.startsWith("opencode-go/"),
      );
    default:
      return active;
  }
}

export function scoreProviderForModel(
  provider: ServerProvider | undefined,
  model: string,
  now: number,
): ProviderModelScore {
  const health = providerHealthState(provider, now, model);
  if (!provider || health === "unavailable") {
    return {
      eligible: false,
      score: Number.NEGATIVE_INFINITY,
      health: "unavailable",
      minRemainingPercent: null,
      paceAhead: false,
    };
  }
  if (health === "rate_limited") {
    return {
      eligible: false,
      score: -1000,
      health: "rate_limited",
      minRemainingPercent: 0,
      paceAhead: true,
    };
  }

  const base = health === "degraded" ? 40 : 100;
  const windows = relevantActiveWindows(provider, model, now);
  if (windows.length === 0) {
    return {
      eligible: true,
      score: base + NEUTRAL_REMAINING_SCORE,
      health,
      minRemainingPercent: null,
      paceAhead: false,
    };
  }

  let minRemaining = 100;
  let paceAhead = false;
  for (const window of windows) {
    const remaining = remainingPercent(window);
    if (remaining < minRemaining) minRemaining = remaining;
    const elapsed = elapsedShare(window, now);
    if (elapsed !== null && elapsed >= PACE_ELAPSED_FLOOR && paceOf(window, now) === "ahead") {
      paceAhead = true;
    }
  }

  let score = base + minRemaining;
  if (paceAhead) score -= PACE_AHEAD_PENALTY;
  if (minRemaining < LOW_QUOTA_THRESHOLD) score -= LOW_QUOTA_PENALTY;

  return {
    eligible: true,
    score,
    health,
    minRemainingPercent: minRemaining,
    paceAhead,
  };
}

export interface ResolveModelRoutingInput {
  readonly settings: ServerSettings;
  readonly projectId?: ProjectId | null | undefined;
  readonly providers: readonly ServerProvider[];
  readonly now: number;
  readonly taskKind: RoutingTaskKind;
  readonly roleId?: AgentRoleId | null | undefined;
  readonly explicitSelection?: ModelSelection | null | undefined;
  readonly roleDefaultSelection?: ModelSelection | null | undefined;
  readonly allowedModels?: readonly ModelSelection[] | undefined;
  readonly fallbackSelection?: ModelSelection | null | undefined;
  readonly preferredTier?: RoutingTier | null | undefined;
  readonly avoidFamilies?: readonly ModelFamily[] | undefined;
  readonly isProviderEligible?: ((provider: ServerProvider, model: string) => boolean) | undefined;
}

function resolveRoutingSettings(
  settings: ServerSettings,
  projectId: ProjectId | null | undefined,
): ModelRoutingSettings {
  if (projectId !== null && projectId !== undefined) {
    const override = settings.projectSettingsOverrides[projectId]?.modelRouting;
    if (override !== undefined) return override;
  }
  return settings.modelRouting;
}

function matchesAllowedModels(
  selection: ModelSelection,
  allowedModels: readonly ModelSelection[] | undefined,
): boolean {
  if (!allowedModels || allowedModels.length === 0) return true;
  return allowedModels.some(
    (entry) => entry.instanceId === selection.instanceId && entry.model === selection.model,
  );
}

function formatRemainingSuffix(score: ProviderModelScore): string {
  if (score.minRemainingPercent === null) return "";
  return score.paceAhead
    ? ` (${score.minRemainingPercent}% remaining, ahead of pace)`
    : ` (${score.minRemainingPercent}% remaining)`;
}

export function resolveModelRouting(input: ResolveModelRoutingInput): RoutingDecision | null {
  const projectId = input.projectId ?? null;
  const routing = resolveRoutingSettings(input.settings, projectId);
  const byInstanceId = new Map(input.providers.map((provider) => [provider.instanceId, provider]));

  const isSelectionUsable = (selection: ModelSelection): boolean => {
    const provider = byInstanceId.get(selection.instanceId);
    if (!provider) return false;
    if (!provider.models.some((model) => model.slug === selection.model)) return false;
    if (!resolveProjectProviderInstanceEnabled(input.settings, projectId, provider.instanceId)) {
      return false;
    }
    if (!matchesAllowedModels(selection, input.allowedModels)) return false;
    if (input.isProviderEligible && !input.isProviderEligible(provider, selection.model)) {
      return false;
    }
    return true;
  };

  const familyOf = (selection: ModelSelection): ModelFamily =>
    inferModelFamily({
      model: selection.model,
      driver: byInstanceId.get(selection.instanceId)?.driver ?? null,
    });

  const pickFromHealthyPool = (
    selection: ModelSelection,
    options: { readonly onlyIfCurrentIneligible?: boolean } = {},
  ): {
    readonly selection: ModelSelection;
    readonly switched: boolean;
    readonly score: ProviderModelScore;
    readonly previousScore: ProviderModelScore;
  } => {
    const currentProvider = byInstanceId.get(selection.instanceId);
    const currentScore = scoreProviderForModel(currentProvider, selection.model, input.now);
    if (!routing.enabled || !routing.healthyPoolRouting) {
      return { selection, switched: false, score: currentScore, previousScore: currentScore };
    }
    if (options.onlyIfCurrentIneligible && currentScore.eligible) {
      return { selection, switched: false, score: currentScore, previousScore: currentScore };
    }

    let bestSelection = selection;
    let bestScore = currentScore;
    for (const candidateProvider of input.providers) {
      if (candidateProvider.instanceId === selection.instanceId) continue;
      if (
        currentProvider !== undefined &&
        candidateProvider.driver !== currentProvider.driver &&
        !candidateProvider.models.some((entry) => entry.slug === selection.model)
      ) {
        continue;
      }
      const candidateSelection: ModelSelection = {
        instanceId: candidateProvider.instanceId,
        model: selection.model,
        ...(selection.options !== undefined ? { options: selection.options } : {}),
      };
      if (!isSelectionUsable(candidateSelection)) continue;
      const candidateScore = scoreProviderForModel(candidateProvider, selection.model, input.now);
      if (!candidateScore.eligible) continue;

      const beatsCurrent = !currentScore.eligible
        ? candidateScore.score > bestScore.score
        : candidateScore.score >= currentScore.score + POOL_SWITCH_HYSTERESIS &&
          candidateScore.score > bestScore.score;
      if (beatsCurrent) {
        bestSelection = candidateSelection;
        bestScore = candidateScore;
      }
    }

    return {
      selection: bestSelection,
      switched: bestSelection.instanceId !== selection.instanceId,
      score: bestScore,
      previousScore: currentScore,
    };
  };

  // 1. Explicit selection always governs model choice; only swap to an identical-model healthy
  // sibling instance if the pinned instance is currently rate-limited/unavailable.
  if (input.explicitSelection) {
    const pooled = pickFromHealthyPool(input.explicitSelection, { onlyIfCurrentIneligible: true });
    if (pooled.switched) {
      return {
        selection: pooled.selection,
        family: familyOf(pooled.selection),
        strategy: "healthy_pool",
        reason: `Explicit instance ${input.explicitSelection.instanceId} was ${pooled.previousScore.health}; routed same model to ${pooled.selection.instanceId}${formatRemainingSuffix(pooled.score)}.`,
      };
    }
    return {
      selection: input.explicitSelection,
      family: familyOf(input.explicitSelection),
      strategy: "explicit",
      reason: `Explicitly selected ${input.explicitSelection.instanceId}/${input.explicitSelection.model}.`,
    };
  }

  const avoidedSet = new Set(
    (input.avoidFamilies ?? []).filter((family): family is ModelFamily => family !== "other"),
  );
  const avoidedList = [...avoidedSet];
  let crossFamilyUnsatisfied = false;

  // 2. Cross-family review routing when upstream model families are known.
  if (routing.enabled && routing.crossFamilyReview && avoidedList.length > 0) {
    const preferredCandidates: Array<{
      readonly selection: ModelSelection;
      readonly bonus: number;
    }> = [];
    const seen = new Set<string>();
    const pushCandidate = (selection: ModelSelection | null | undefined, bonus: number) => {
      if (!selection) return;
      const key = `${selection.instanceId}\0${selection.model}`;
      if (seen.has(key) || !isSelectionUsable(selection)) return;
      seen.add(key);
      preferredCandidates.push({ selection, bonus });
    };

    const reviewTier =
      input.preferredTier ?? (input.roleId ? routing.roleTiers[input.roleId] : null);
    if (reviewTier) pushCandidate(routing.tiers[reviewTier], 30);
    pushCandidate(routing.tiers.strong, 25);
    pushCandidate(routing.tiers.balanced, 15);
    pushCandidate(input.roleDefaultSelection, 20);
    pushCandidate(input.fallbackSelection, 10);
    pushCandidate(input.settings.fallbackModelSelection, 10);
    pushCandidate(input.settings.defaultModelSelection, 5);
    for (const provider of input.providers) {
      const defaultModel =
        provider.models.find((model) => model.isDefault)?.slug ?? provider.models[0]?.slug;
      if (defaultModel) {
        pushCandidate({ instanceId: provider.instanceId, model: defaultModel }, 0);
      }
    }

    const crossFamilyRanked = preferredCandidates
      .map(({ selection, bonus }) => {
        const family = familyOf(selection);
        const score = scoreProviderForModel(
          byInstanceId.get(selection.instanceId),
          selection.model,
          input.now,
        );
        return { selection, family, score, totalScore: score.score + bonus };
      })
      .filter((entry) => entry.score.eligible && !avoidedSet.has(entry.family))
      .toSorted((left, right) => {
        // Prefer named distinct families over ambiguous "other".
        const leftNamed = left.family === "other" ? 0 : 1;
        const rightNamed = right.family === "other" ? 0 : 1;
        if (leftNamed !== rightNamed) return rightNamed - leftNamed;
        return right.totalScore - left.totalScore;
      });

    const winner = crossFamilyRanked[0];
    if (winner) {
      return {
        selection: winner.selection,
        family: winner.family,
        strategy: "cross_family_review",
        ...(reviewTier ? { tier: reviewTier } : {}),
        avoidedFamilies: avoidedList,
        constraintSatisfied: true,
        reason: `Cross-family review: avoided ${avoidedList.join(", ")}, selected ${winner.selection.instanceId}/${winner.selection.model}${formatRemainingSuffix(winner.score)}.`,
      };
    }
    crossFamilyUnsatisfied = true;
  }

  const withCrossFamilyNote = (decision: RoutingDecision): RoutingDecision =>
    crossFamilyUnsatisfied
      ? {
          ...decision,
          avoidedFamilies: avoidedList,
          constraintSatisfied: false,
          reason:
            `${decision.reason} (Cross-family review unavailable for avoided ${avoidedList.join(", ")})`.slice(
              0,
              240,
            ),
        }
      : decision;

  // 3. Semantic tier policy (fast / balanced / strong) when configured for this role or task kind.
  const resolvedTier: RoutingTier | null = routing.enabled
    ? (input.preferredTier ??
      (input.taskKind === "knowledge_distill"
        ? routing.distillTier
        : input.roleId
          ? (routing.roleTiers[input.roleId] ?? null)
          : null))
    : null;

  if (resolvedTier !== null) {
    const tierSelection = routing.tiers[resolvedTier];
    if (tierSelection && isSelectionUsable(tierSelection)) {
      const pooled = pickFromHealthyPool(tierSelection);
      if (pooled.score.eligible) {
        return withCrossFamilyNote({
          selection: pooled.selection,
          family: familyOf(pooled.selection),
          strategy: pooled.switched ? "healthy_pool" : "tier_policy",
          tier: resolvedTier,
          reason: pooled.switched
            ? `Tier ${resolvedTier} pooled to healthier instance ${pooled.selection.instanceId}/${pooled.selection.model}${formatRemainingSuffix(pooled.score)}.`
            : `Routed by ${resolvedTier} tier policy to ${pooled.selection.instanceId}/${pooled.selection.model}${formatRemainingSuffix(pooled.score)}.`,
        });
      }
    }
  }

  // 4. Role default -> caller fallback -> project/server defaults, with healthy sibling pooling.
  const baseCandidates: Array<{
    readonly selection: ModelSelection | null | undefined;
    readonly strategy: "role_default" | "fallback";
    readonly label: string;
  }> = [
    { selection: input.roleDefaultSelection, strategy: "role_default", label: "Role default" },
    { selection: input.fallbackSelection, strategy: "fallback", label: "Default selection" },
    {
      selection: input.settings.defaultModelSelection,
      strategy: "fallback",
      label: "Project default",
    },
    {
      selection: input.settings.fallbackModelSelection,
      strategy: "fallback",
      label: "Configured fallback",
    },
  ];

  let firstUsableSelection: ModelSelection | null = null;
  for (const candidate of baseCandidates) {
    if (!candidate.selection || !isSelectionUsable(candidate.selection)) continue;
    firstUsableSelection ??= candidate.selection;
    const pooled = pickFromHealthyPool(candidate.selection);
    if (pooled.score.eligible) {
      return withCrossFamilyNote({
        selection: pooled.selection,
        family: familyOf(pooled.selection),
        strategy: pooled.switched ? "healthy_pool" : candidate.strategy,
        reason: pooled.switched
          ? `${candidate.label} pooled to healthier instance ${pooled.selection.instanceId}/${pooled.selection.model}${formatRemainingSuffix(pooled.score)}.`
          : `${candidate.label}: ${pooled.selection.instanceId}/${pooled.selection.model}${formatRemainingSuffix(pooled.score)}.`,
      });
    }
  }

  // 5. All preferred selections are exhausted/unavailable -> pick healthiest available fallback.
  const fallbacks = resolveHealthyFallbackSelections({
    currentSelection: firstUsableSelection,
    fallbackSelection: input.settings.fallbackModelSelection,
    providers: input.providers,
    now: input.now,
    settings: input.settings,
    projectId,
  })
    .filter((entry) => isSelectionUsable(entry.selection))
    .map((entry) => ({
      entry,
      score: scoreProviderForModel(entry.provider, entry.selection.model, input.now),
    }))
    .filter((item) => item.score.eligible)
    .toSorted((left, right) => {
      if (left.entry.isConfiguredFallback !== right.entry.isConfiguredFallback) {
        return left.entry.isConfiguredFallback ? -1 : 1;
      }
      return right.score.score - left.score.score;
    });

  const bestFallback = fallbacks[0];
  if (bestFallback) {
    return withCrossFamilyNote({
      selection: bestFallback.entry.selection,
      family: familyOf(bestFallback.entry.selection),
      strategy: "fallback",
      reason: `Primary model unavailable or rate-limited; fell back to ${bestFallback.entry.selection.instanceId}/${bestFallback.entry.selection.model}${formatRemainingSuffix(bestFallback.score)}.`,
    });
  }

  const lastResort =
    firstUsableSelection ??
    input.roleDefaultSelection ??
    input.fallbackSelection ??
    input.settings.defaultModelSelection;
  if (!lastResort) return null;
  return withCrossFamilyNote({
    selection: lastResort,
    family: familyOf(lastResort),
    strategy: "fallback",
    reason: `No healthy alternative available; kept ${lastResort.instanceId}/${lastResort.model}.`,
  });
}
