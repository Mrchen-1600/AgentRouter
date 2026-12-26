import {
  DEFAULT_SERVER_SETTINGS,
  RoutingResolutionError,
  isProviderTextGenerationCapable,
  type AgentRoleId,
  type ModelFamily,
  type ModelSelection,
  type ProjectId,
  type RoutingDecision,
  type RoutingPreviewInput,
  type RoutingTaskKind,
  type RoutingTier,
  type ServerProvider,
} from "@agentrouter/contracts";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";

import { delegationConstraints, requireAgentRole } from "../mcp/delegatedTaskModes.ts";
import { ProviderAdapterRegistryV2 } from "../orchestration-v2/ProviderAdapterRegistry.ts";
import * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import * as ServerSettings from "../serverSettings.ts";
import { resolveModelRouting } from "./routingPolicy.ts";

export interface ModelRoutingRequest {
  readonly projectId?: ProjectId | null | undefined;
  readonly taskKind: RoutingTaskKind;
  readonly roleId?: AgentRoleId | null | undefined;
  readonly explicitSelection?: ModelSelection | null | undefined;
  readonly roleDefaultSelection?: ModelSelection | null | undefined;
  readonly allowedModels?: readonly ModelSelection[] | undefined;
  readonly fallbackSelection?: ModelSelection | null | undefined;
  readonly preferredTier?: RoutingTier | null | undefined;
  readonly avoidFamilies?: readonly ModelFamily[] | undefined;
  readonly requireMcpTools?: boolean | undefined;
  readonly requireTextGeneration?: boolean | undefined;
}

export class ModelRoutingService extends Context.Service<
  ModelRoutingService,
  {
    readonly resolve: (
      input: ModelRoutingRequest,
    ) => Effect.Effect<RoutingDecision, RoutingResolutionError>;
    readonly preview: (
      input: RoutingPreviewInput,
    ) => Effect.Effect<RoutingDecision, RoutingResolutionError>;
  }
>()("agentrouter/routing/ModelRoutingService") {}

const make = Effect.gen(function* () {
  const settingsService = yield* ServerSettings.ServerSettingsService;
  const providerRegistry = yield* ProviderRegistry.ProviderRegistry;
  const adapterRegistry = yield* Effect.serviceOption(ProviderAdapterRegistryV2);

  const resolveMcpCapableInstances = Effect.fnUntraced(function* (
    providers: readonly ServerProvider[],
  ) {
    if (Option.isNone(adapterRegistry)) return null;
    const capable = new Set<string>();
    for (const provider of providers) {
      const adapterOption = yield* Effect.option(adapterRegistry.value.get(provider.instanceId));
      if (Option.isNone(adapterOption)) continue;
      if (delegationConstraints({ ...provider, enabled: true }, true).length > 0) continue;
      const caps = yield* adapterOption.value
        .getCapabilities()
        .pipe(Effect.orElseSucceed(() => null));
      if (caps?.tools.supportsMcpTools) capable.add(provider.instanceId);
    }
    return capable;
  });

  const resolve: ModelRoutingService["Service"]["resolve"] = Effect.fn(
    "ModelRoutingService.resolve",
  )(function* (input) {
    const settings = yield* settingsService.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const providers = yield* providerRegistry.getProviders;
    const now = DateTime.toEpochMillis(yield* DateTime.now);
    const mcpCapable =
      input.requireMcpTools === true ? yield* resolveMcpCapableInstances(providers) : null;

    let roleDefaultSelection = input.roleDefaultSelection;
    let allowedModels = input.allowedModels;
    if (input.roleId && (roleDefaultSelection === undefined || allowedModels === undefined)) {
      const projectOverride =
        input.projectId != null ? settings.projectSettingsOverrides[input.projectId] : undefined;
      const role = yield* requireAgentRole(input.roleId, projectOverride?.agentRoles).pipe(
        Effect.orElseSucceed(() => null),
      );
      if (role !== null) {
        if (roleDefaultSelection === undefined) roleDefaultSelection = role.defaultModel ?? null;
        if (allowedModels === undefined) allowedModels = role.allowedModels;
      }
    }

    const decision = resolveModelRouting({
      settings,
      projectId: input.projectId ?? null,
      providers,
      now,
      taskKind: input.taskKind,
      roleId: input.roleId ?? null,
      explicitSelection: input.explicitSelection ?? null,
      roleDefaultSelection: roleDefaultSelection ?? null,
      allowedModels,
      fallbackSelection: input.fallbackSelection ?? null,
      preferredTier: input.preferredTier ?? null,
      avoidFamilies: input.avoidFamilies,
      isProviderEligible: (provider) => {
        if (mcpCapable !== null && !mcpCapable.has(provider.instanceId)) return false;
        if (input.requireTextGeneration === true && !isProviderTextGenerationCapable(provider)) {
          return false;
        }
        return true;
      },
    });

    if (decision === null) {
      return yield* new RoutingResolutionError({
        reason: "no_available_model",
        detail: "No enabled provider model is available for routing.",
      });
    }
    return decision;
  });

  const preview: ModelRoutingService["Service"]["preview"] = Effect.fn(
    "ModelRoutingService.preview",
  )(function* (input) {
    return yield* resolve({
      projectId: input.projectId ?? null,
      taskKind: input.taskKind,
      roleId: input.roleId ?? null,
      explicitSelection: input.explicitSelection ?? null,
      fallbackSelection: input.fallbackSelection ?? null,
      preferredTier: input.preferredTier ?? null,
      avoidFamilies: input.avoidFamilies,
      requireMcpTools: input.requireMcpTools,
    });
  });

  return ModelRoutingService.of({ resolve, preview });
});

export const layer = Layer.effect(ModelRoutingService, make);
