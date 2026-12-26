import {
  ScheduledTaskError,
  type ModelSelection,
  type OrchestrationV2ThreadLaunchWorkspaceStrategy,
  type PlaybookRef,
  type ProjectId,
  type RuntimeMode,
  type ScheduledTaskId,
  type ThreadId,
} from "@agentrouter/contracts";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";

export interface ScheduledPlaybookLaunchInput {
  readonly taskId: ScheduledTaskId;
  readonly projectId: ProjectId;
  readonly threadId: ThreadId;
  readonly title?: string | undefined;
  readonly workspaceStrategy?: OrchestrationV2ThreadLaunchWorkspaceStrategy | undefined;
  readonly playbookRef: PlaybookRef;
  readonly inputValues: Readonly<Record<string, string>>;
  readonly model: ModelSelection;
  readonly mode: RuntimeMode;
  readonly approvedRepoCommandsHash?: string | undefined;
  readonly untrustedFrameId?: string | undefined;
}

export type ScheduledPlaybookLaunchFn = (
  input: ScheduledPlaybookLaunchInput,
) => Effect.Effect<
  { readonly threadId: ThreadId; readonly playbookId: string },
  ScheduledTaskError
>;

export class ScheduledPlaybookRunner extends Context.Service<
  ScheduledPlaybookRunner,
  {
    readonly attach: (fn: ScheduledPlaybookLaunchFn) => Effect.Effect<void>;
    readonly launch: ScheduledPlaybookLaunchFn;
  }
>()("agentrouter/scheduledTasks/ScheduledPlaybookRunner") {}

const makeDeferred = Effect.gen(function* () {
  const target = yield* Deferred.make<ScheduledPlaybookLaunchFn>();

  const attach: ScheduledPlaybookRunner["Service"]["attach"] = (fn) =>
    Deferred.succeed(target, fn).pipe(Effect.asVoid);

  const launch: ScheduledPlaybookRunner["Service"]["launch"] = Effect.fn(
    "ScheduledPlaybookRunner.launch",
  )(function* (input) {
    const resolved = yield* Deferred.poll(target);
    if (Option.isNone(resolved)) {
      return yield* new ScheduledTaskError({
        message: "Playbook execution service is not ready yet.",
        taskId: input.taskId,
      });
    }
    const fn = yield* resolved.value;
    return yield* fn(input);
  });

  return ScheduledPlaybookRunner.of({ attach, launch });
});

export const layerDeferred = Layer.effect(ScheduledPlaybookRunner, makeDeferred);
