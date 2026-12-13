import { WS_METHODS } from "@agentrouter/contracts";
import * as Effect from "effect/Effect";
import type { Atom } from "effect/reactivity";
import type { EnvironmentRegistry } from "../connection/registry.ts";
import {
  createEnvironmentRpcCommand,
  createEnvironmentRpcQueryAtomFamily,
  createEnvironmentRpcSubscriptionAtomFamily,
} from "./runtime.ts";

export function createTaskDeliveryAtoms<R, E>(
  runtime: Atom.AtomRuntime<R | EnvironmentRegistry, E>,
) {
  const detail = createEnvironmentRpcQueryAtomFamily(runtime, {
    label: "task-delivery:detail",
    tag: WS_METHODS.taskDeliveryRead,
    staleTimeMs: 0,
    idleTtlMs: 1_000,
  });
  return {
    deliveries: createEnvironmentRpcSubscriptionAtomFamily(runtime, {
      label: "task-delivery:updates",
      tag: WS_METHODS.taskDeliverySubscribe,
    }),
    detail,
    scheduledRuns: createEnvironmentRpcQueryAtomFamily(runtime, {
      label: "task-delivery:scheduled-runs",
      tag: WS_METHODS.taskDeliveryScheduledRuns,
      staleTimeMs: 0,
      idleTtlMs: 1_000,
    }),
    submit: createEnvironmentRpcCommand(runtime, {
      label: "task-delivery:submit",
      tag: WS_METHODS.taskDeliverySubmit,
    }),
    decide: createEnvironmentRpcCommand(runtime, {
      label: "task-delivery:decide",
      tag: WS_METHODS.taskDeliveryDecide,
      onSuccess: (target, registry) =>
        Effect.sync(() => {
          const { environmentId, input } = target;
          registry.refresh(
            detail({
              environmentId,
              input: { threadId: input.threadId, versionId: input.versionId },
            }),
          );
        }),
    }),
  };
}
