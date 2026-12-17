import {
  type ModelSelection,
  OrchestratorMcpFailure,
  type OrchestratorMcpDelegateTaskInput,
  type OrchestratorMcpInteractionMode,
  type OrchestratorMcpRuntimeMode,
  type ProviderInteractionMode,
  type RuntimeMode,
  type ProjectAgentRole,
  type AgentRoleId,
  projectAgentRole,
  renderAgentRole,
  PROVIDER_SEND_TURN_MAX_INPUT_CHARS,
  type AgentRoleProjectInputs,
  isProviderAvailable,
  type ServerProvider,
} from "@agentrouter/contracts";
import * as Effect from "effect/Effect";

/** How much a runtime mode allows, narrowest first. */
export function runtimeModeRank(mode: RuntimeMode): number {
  switch (mode) {
    case "approval-required":
      return 0;
    case "auto-accept-edits":
      return 1;
    case "auto":
      return 2;
    case "full-access":
      return 3;
  }
}

/** How much an interaction mode allows: plan, then default. */
export function interactionModeRank(mode: ProviderInteractionMode): number {
  return mode === "plan" ? 0 : 1;
}

/**
 * The mode a child runs at: the one asked for, never broader than its parent's.
 * An inherited mode the target provider does not offer steps down to the
 * broadest one it does; an explicitly requested one is refused instead.
 */
export function resolveRuntimeMode(
  parentMode: RuntimeMode,
  requested: OrchestratorMcpRuntimeMode | undefined,
  target?: {
    readonly modelSelection: ModelSelection;
    readonly supportedRuntimeModes: ReadonlyArray<RuntimeMode> | undefined;
  },
): Effect.Effect<RuntimeMode, OrchestratorMcpFailure> {
  const inherited = requested === undefined || requested === "inherit";
  const resolved = inherited ? parentMode : requested;
  if (runtimeModeRank(resolved) > runtimeModeRank(parentMode)) {
    return Effect.fail(
      new OrchestratorMcpFailure({
        code: "runtime_mode_escalation_denied",
        message: `Child runtime mode ${resolved} is broader than parent mode ${parentMode}.`,
      }),
    );
  }
  const supported = target?.supportedRuntimeModes;
  if (supported === undefined || supported.length === 0 || supported.includes(resolved)) {
    return Effect.succeed(resolved);
  }
  if (!inherited) {
    return Effect.fail(
      new OrchestratorMcpFailure({
        code: "invalid_request",
        message: `Provider ${target?.modelSelection.instanceId} does not offer runtime mode ${resolved}, so it would run as approval-required. Use one of: ${supported.join(", ")}.`,
      }),
    );
  }
  return Effect.succeed(
    supported
      .filter((mode) => runtimeModeRank(mode) <= runtimeModeRank(resolved))
      .toSorted((left, right) => runtimeModeRank(right) - runtimeModeRank(left))[0] ??
      "approval-required",
  );
}

/** The same, for interaction modes. */
export function resolveInteractionMode(
  parentMode: ProviderInteractionMode,
  requested: OrchestratorMcpInteractionMode | undefined,
): Effect.Effect<ProviderInteractionMode, OrchestratorMcpFailure> {
  const resolved = requested === undefined || requested === "inherit" ? parentMode : requested;
  return interactionModeRank(resolved) > interactionModeRank(parentMode)
    ? Effect.fail(
        new OrchestratorMcpFailure({
          code: "interaction_mode_escalation_denied",
          message: `Child interaction mode ${resolved} is broader than parent mode ${parentMode}.`,
        }),
      )
    : Effect.succeed(resolved);
}

/** The task as its child receives it, with the role the caller asked for. */
export function taskPrompt(
  input: OrchestratorMcpDelegateTaskInput,
  role = input.role && projectAgentRole(input.role),
  project?: AgentRoleProjectInputs,
) {
  return input.role && role
    ? renderAgentRole(role, {
        task: input.task,
        values: input.roleValues,
        project,
        maxLength: PROVIDER_SEND_TURN_MAX_INPUT_CHARS,
      })
    : { text: input.task };
}

export const resolveDelegatedPrompt = Effect.fn("Delegation.resolvePrompt")(function* (
  input: OrchestratorMcpDelegateTaskInput,
  role?: ProjectAgentRole,
  project?: AgentRoleProjectInputs,
) {
  const rendered = taskPrompt(input, role, project);
  if (rendered.issue !== undefined)
    return yield* new OrchestratorMcpFailure({ code: "invalid_request", message: rendered.issue });
  return rendered.text;
});

export function requireAgentRole(
  id: AgentRoleId,
  roles?: readonly ProjectAgentRole[],
): Effect.Effect<ProjectAgentRole, OrchestratorMcpFailure> {
  const role = projectAgentRole(id, roles);
  return role
    ? Effect.succeed(role)
    : Effect.fail(
        new OrchestratorMcpFailure({
          code: "invalid_request",
          message: `Unknown project role: ${id}`,
        }),
      );
}

export function resolveRoleMode(
  role: ProjectAgentRole | undefined,
  parent: RuntimeMode,
  requested: OrchestratorMcpRuntimeMode | undefined,
  target: NonNullable<Parameters<typeof resolveRuntimeMode>[2]>,
) {
  if (role?.readOnly)
    return Effect.fail(
      new OrchestratorMcpFailure({
        code: "invalid_request",
        message:
          "This environment does not guarantee a read-only workspace for the provider and all its tools.",
      }),
    );
  if (
    role?.allowedModels &&
    !role.allowedModels.some(
      (model) =>
        model.instanceId === target.modelSelection.instanceId &&
        model.model === target.modelSelection.model,
    )
  )
    return Effect.fail(
      new OrchestratorMcpFailure({
        code: "model_unavailable",
        message: "This model is not allowed for the selected project role.",
      }),
    );
  const ceiling =
    role?.maxRuntimeMode && runtimeModeRank(role.maxRuntimeMode) < runtimeModeRank(parent)
      ? role.maxRuntimeMode
      : parent;
  return resolveRuntimeMode(ceiling, requested, target);
}

export function delegationConstraints(
  provider: ServerProvider | undefined,
  supportsV2: boolean,
): string[] {
  const constraints: string[] = [];
  if (!supportsV2) constraints.push("No V2 provider adapter is registered.");
  if (!provider) return constraints;
  if (!isProviderAvailable(provider))
    constraints.push(provider.unavailableReason ?? "Provider driver is unavailable.");
  if (!provider.enabled) return [...constraints, "Provider instance is disabled."];
  if (!provider.installed) constraints.push("Provider executable is not installed.");
  if (provider.status === "error" || provider.status === "disabled")
    constraints.push(provider.message ?? `Provider status is ${provider.status}.`);
  if (provider.auth.status === "unauthenticated")
    constraints.push("Provider is not authenticated.");
  return constraints;
}
