import {
  DEFAULT_SERVER_SETTINGS,
  linkOriginIsFenced,
  type CustomAutomationAction,
  type ProjectId,
  type RunId,
  type ThreadId,
} from "@agentrouter/contracts";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FiberMap from "effect/FiberMap";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Stream from "effect/Stream";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import * as ProjectionStore from "../orchestration-v2/ProjectionStore.ts";
import { extractCompletedTurnItemFilePaths } from "../orchestration-v2/turnItemFiles.ts";
import * as ServerSettings from "../serverSettings.ts";

const MAX_STDERR_LOG_CHARS = 500;
const MAX_ENV_FILES_CHARS = 4_000;

export interface CustomAutomationRunSummary {
  readonly actionId: string;
  readonly actionName: string;
  readonly status: "succeeded" | "failed" | "timed_out";
  readonly exitCode: number | null;
}

function normalizeRelPath(raw: string): string | null {
  const cleaned = raw.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!cleaned || cleaned.split("/").includes("..")) return null;
  return cleaned;
}

function globTokenToRegex(rawPattern: string): RegExp | null {
  const trimmed = rawPattern.trim().replace(/\\/g, "/").replace(/^\/+/, "");
  if (!trimmed) return null;
  const escaped = trimmed
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "__GLOBSTAR_SLASH__")
    .replace(/\*\*/g, "__GLOBSTAR__")
    .replace(/\*/g, "[^/]*")
    .replace(/\?/g, "[^/]")
    .replace(/__GLOBSTAR_SLASH__/g, "(?:.*/)?")
    .replace(/__GLOBSTAR__/g, ".*");
  const hasSlash = trimmed.includes("/");
  return new RegExp(hasSlash ? `^${escaped}$` : `(?:^|/)${escaped}$`, "i");
}

export function matchesCustomActionFilePatterns(
  changedFiles: readonly string[],
  rawPatterns: string,
): boolean {
  const patterns = rawPatterns
    .split(/[,;\n]+/)
    .map(globTokenToRegex)
    .filter((regex): regex is RegExp => regex !== null);
  if (patterns.length === 0) return true;
  return changedFiles.some((file) => patterns.some((regex) => regex.test(file)));
}

export class CustomAutomationService extends Context.Service<
  CustomAutomationService,
  {
    readonly runForTurnCompleted: (input: {
      readonly cwd: string;
      readonly threadId: ThreadId;
      readonly runId: RunId;
    }) => Effect.Effect<ReadonlyArray<CustomAutomationRunSummary>>;
    readonly runForTaskGraphCompleted: (input: {
      readonly projectId: ProjectId;
      readonly threadId: ThreadId;
      readonly cwd: string;
      readonly goal: string;
    }) => Effect.Effect<ReadonlyArray<CustomAutomationRunSummary>>;
  }
>()("agentrouter/automation/CustomAutomationService") {}

const make = Effect.gen(function* () {
  const settings = yield* ServerSettings.ServerSettingsService;
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const path = yield* Path.Path;
  const actionFibers = yield* FiberMap.make<string>();

  const resolveCustomActions = Effect.fn("CustomAutomationService.resolveCustomActions")(function* (
    projectId: ProjectId,
  ) {
    const current = yield* settings.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const projectOverride = current.projectSettingsOverrides?.[projectId];
    const hooks = {
      ...DEFAULT_SERVER_SETTINGS.automationHooks,
      ...current.automationHooks,
      ...projectOverride?.automationHooks,
    };
    return hooks.customActions.filter((action) => action.enabled);
  });

  const executeAction = Effect.fn("CustomAutomationService.executeAction")(function* (input: {
    readonly action: CustomAutomationAction;
    readonly cwd: string;
    readonly event: CustomAutomationAction["trigger"];
    readonly projectId: ProjectId;
    readonly threadId: ThreadId;
    readonly runId?: RunId;
    readonly changedFiles: readonly string[];
    readonly taskGraphGoal?: string;
  }): Effect.fn.Return<CustomAutomationRunSummary> {
    const envFiles = input.changedFiles.join(",").slice(0, MAX_ENV_FILES_CHARS);
    const command = ChildProcess.make(input.action.command, [], {
      cwd: input.cwd,
      shell: true,
      extendEnv: true,
      stdin: "ignore",
      stdout: "ignore",
      stderr: "pipe",
      forceKillAfter: "5 seconds",
      env: {
        AGENTROUTER_HOOK_EVENT: input.event,
        AGENTROUTER_HOOK_NAME: input.action.name,
        AGENTROUTER_PROJECT_ID: input.projectId,
        AGENTROUTER_THREAD_ID: input.threadId,
        ...(input.runId ? { AGENTROUTER_RUN_ID: input.runId } : {}),
        AGENTROUTER_CWD: input.cwd,
        AGENTROUTER_CHANGED_FILES: envFiles,
        ...(input.taskGraphGoal ? { AGENTROUTER_TASK_GRAPH_GOAL: input.taskGraphGoal } : {}),
      },
    });

    const outcome = yield* Effect.scoped(
      Effect.gen(function* () {
        const handle = yield* spawner.spawn(command);
        const stderrFiber = yield* handle.stderr.pipe(
          Stream.decodeText(),
          Stream.runFold(
            () => "",
            (acc, chunk) =>
              acc.length >= MAX_STDERR_LOG_CHARS
                ? acc
                : `${acc}${chunk}`.slice(0, MAX_STDERR_LOG_CHARS),
          ),
          Effect.orElseSucceed(() => ""),
          Effect.forkChild({ startImmediately: true }),
        );
        const code = yield* handle.exitCode;
        const stderrText = yield* Fiber.join(stderrFiber).pipe(Effect.orElseSucceed(() => ""));
        return { exitCode: Number(code), stderrText };
      }),
    ).pipe(
      Effect.timeoutOption(`${input.action.timeoutSeconds} seconds`),
      Effect.catchCause((cause) =>
        Effect.logWarning("Custom post-run automation command failed to spawn", {
          actionId: input.action.id,
          actionName: input.action.name,
          threadId: input.threadId,
          cause,
        }).pipe(Effect.as(Option.some({ exitCode: -1, stderrText: "" }))),
      ),
    );

    if (Option.isNone(outcome)) {
      yield* Effect.logWarning("Custom post-run automation command timed out", {
        actionId: input.action.id,
        actionName: input.action.name,
        threadId: input.threadId,
        timeoutSeconds: input.action.timeoutSeconds,
      });
      return {
        actionId: input.action.id,
        actionName: input.action.name,
        status: "timed_out",
        exitCode: null,
      };
    }

    const { exitCode, stderrText } = outcome.value;
    if (exitCode === 0) {
      yield* Effect.logInfo("Custom post-run automation command succeeded", {
        actionId: input.action.id,
        actionName: input.action.name,
        threadId: input.threadId,
      });
      return {
        actionId: input.action.id,
        actionName: input.action.name,
        status: "succeeded",
        exitCode: 0,
      };
    }

    yield* Effect.logWarning("Custom post-run automation command exited with non-zero code", {
      actionId: input.action.id,
      actionName: input.action.name,
      threadId: input.threadId,
      exitCode,
      ...(stderrText.trim() ? { stderr: stderrText.trim() } : {}),
    });
    return {
      actionId: input.action.id,
      actionName: input.action.name,
      status: "failed",
      exitCode,
    };
  });

  const runTrackedAction = Effect.fn("CustomAutomationService.runTrackedAction")(function* (
    key: string,
    input: Parameters<typeof executeAction>[0],
  ): Effect.fn.Return<CustomAutomationRunSummary | null> {
    const fiber = yield* FiberMap.run(actionFibers, key, executeAction(input));
    const exit = yield* Fiber.await(fiber);
    if (exit._tag === "Success") return exit.value;
    return null;
  });

  const runForTurnCompleted: CustomAutomationService["Service"]["runForTurnCompleted"] = Effect.fn(
    "CustomAutomationService.runForTurnCompleted",
  )(function* (input) {
    const projection = yield* projections
      .getThreadProjection(input.threadId)
      .pipe(Effect.orElseSucceed(() => null));
    if (!projection) return [];

    const lineage = projection.thread.lineage;
    if (
      lineage.relationshipToParent === "subagent" ||
      lineage.graphNode === true ||
      input.threadId.startsWith("graph-")
    ) {
      return [];
    }
    if (projection.thread.linkOrigin && linkOriginIsFenced(projection.thread.linkOrigin)) {
      return [];
    }

    const run = projection.runs.find((candidate) => candidate.id === input.runId);
    if (!run || run.status !== "completed") return [];

    const actions = (yield* resolveCustomActions(projection.thread.projectId)).filter(
      (action) =>
        action.trigger === "turn.completed" || action.trigger === "turn.completed_with_edits",
    );
    if (actions.length === 0) return [];

    const workspaceRoot = path.resolve(input.cwd);
    const toRel = (raw: string): string | null =>
      path.isAbsolute(raw)
        ? normalizeRelPath(path.relative(workspaceRoot, raw))
        : normalizeRelPath(raw);
    const changedSet = new Set<string>();
    for (const item of projection.turnItems) {
      if (item.runId !== input.runId) continue;
      for (const filePath of extractCompletedTurnItemFilePaths(item)) {
        const rel = toRel(filePath);
        if (rel) changedSet.add(rel);
      }
    }
    const changedFiles = [...changedSet];

    const results: CustomAutomationRunSummary[] = [];
    for (const action of actions) {
      if (action.trigger === "turn.completed_with_edits" && changedFiles.length === 0) continue;
      if (
        action.filePatterns.trim().length > 0 &&
        !matchesCustomActionFilePatterns(changedFiles, action.filePatterns)
      ) {
        continue;
      }
      const outcome = yield* runTrackedAction(`${input.threadId}:${action.id}`, {
        action,
        cwd: input.cwd,
        event: action.trigger,
        projectId: projection.thread.projectId,
        threadId: input.threadId,
        runId: input.runId,
        changedFiles,
      });
      if (outcome !== null) results.push(outcome);
    }
    return results;
  });

  const runForTaskGraphCompleted: CustomAutomationService["Service"]["runForTaskGraphCompleted"] =
    Effect.fn("CustomAutomationService.runForTaskGraphCompleted")(function* (input) {
      const shell = yield* projections
        .getThreadShell(input.threadId)
        .pipe(Effect.orElseSucceed(() => null));
      if (shell?.linkOrigin && linkOriginIsFenced(shell.linkOrigin)) return [];

      const actions = (yield* resolveCustomActions(input.projectId)).filter(
        (action) => action.trigger === "task_graph.completed",
      );
      if (actions.length === 0) return [];

      const results: CustomAutomationRunSummary[] = [];
      for (const action of actions) {
        const outcome = yield* runTrackedAction(`${input.threadId}:${action.id}`, {
          action,
          cwd: input.cwd,
          event: "task_graph.completed",
          projectId: input.projectId,
          threadId: input.threadId,
          changedFiles: [],
          taskGraphGoal: input.goal,
        });
        if (outcome !== null) results.push(outcome);
      }
      return results;
    });

  return CustomAutomationService.of({
    runForTurnCompleted,
    runForTaskGraphCompleted,
  });
});

export const layer = Layer.effect(CustomAutomationService, make);
