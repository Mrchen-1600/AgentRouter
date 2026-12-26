import { assert, describe, it } from "@effect/vitest";
import {
  DEFAULT_SERVER_SETTINGS,
  ProjectId,
  RunId,
  ThreadId,
  type CustomAutomationAction,
  type OrchestrationV2ThreadProjection,
  type OrchestrationV2ThreadShell,
} from "@agentrouter/contracts";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Sink from "effect/Sink";
import * as Stream from "effect/Stream";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import * as ProjectionStore from "../orchestration-v2/ProjectionStore.ts";
import * as ServerSettings from "../serverSettings.ts";
import {
  CustomAutomationService,
  layer,
  matchesCustomActionFilePatterns,
} from "./CustomAutomationService.ts";

const PROJECT_ID = ProjectId.make("proj_custom_hooks");
const ROOT_THREAD = ThreadId.make("thr_custom_hooks_root");
const SUBAGENT_THREAD = ThreadId.make("thr_custom_hooks_sub");
const FENCED_THREAD = ThreadId.make("thr_custom_hooks_fenced");

describe("CustomAutomationService", () => {
  it("matches comma-separated glob patterns against changed workspace files", () => {
    assert.isTrue(matchesCustomActionFilePatterns(["src/a.ts"], ""));
    assert.isTrue(matchesCustomActionFilePatterns(["src/api/orders.ts"], "*.ts, *.tsx"));
    assert.isTrue(matchesCustomActionFilePatterns(["src/api/orders.ts"], "src/api/**"));
    assert.isTrue(matchesCustomActionFilePatterns(["src/index.ts"], "src/**/*.ts"));
    assert.isTrue(matchesCustomActionFilePatterns(["src/a/b/index.ts"], "src/**/*.ts"));
    assert.isTrue(matchesCustomActionFilePatterns(["test/a.ts"], "**/test/*.ts"));
    assert.isTrue(matchesCustomActionFilePatterns(["README.md"], "**/*.md"));
    assert.isFalse(matchesCustomActionFilePatterns(["docs/guide.md"], "*.ts, *.tsx"));
    assert.isFalse(matchesCustomActionFilePatterns([], "*.ts"));
  });

  it.effect(
    "executes matching turn and task-graph commands with env vars and skips fenced/subagent threads",
    () => {
      const spawned: Array<{
        readonly command: string;
        readonly cwd: string | undefined;
        readonly env: Record<string, unknown> | undefined;
      }> = [];
      const customActions: ReadonlyArray<CustomAutomationAction> = [
        {
          id: "act-lint",
          name: "TS Lint",
          enabled: true,
          trigger: "turn.completed_with_edits",
          command: "pnpm lint",
          filePatterns: "*.ts, *.tsx",
          timeoutSeconds: 30,
        },
        {
          id: "act-disabled",
          name: "Disabled",
          enabled: false,
          trigger: "turn.completed",
          command: "echo disabled",
          filePatterns: "",
          timeoutSeconds: 15,
        },
        {
          id: "act-graph",
          name: "Graph Notify",
          enabled: true,
          trigger: "task_graph.completed",
          command: "node scripts/after-graph.mjs",
          filePatterns: "",
          timeoutSeconds: 45,
        },
      ];

      const runEditsTs = RunId.make("run_edits_ts");
      const runEditsMd = RunId.make("run_edits_md");
      const runNoEdits = RunId.make("run_no_edits");
      const runSub = RunId.make("run_sub");
      const runFenced = RunId.make("run_fenced");

      const projections = new Map<ThreadId, OrchestrationV2ThreadProjection>([
        [
          ROOT_THREAD,
          {
            thread: {
              id: ROOT_THREAD,
              projectId: PROJECT_ID,
              lineage: {
                parentThreadId: null,
                relationshipToParent: null,
                rootThreadId: ROOT_THREAD,
              },
            },
            runs: [
              { id: runEditsTs, status: "completed" },
              { id: runEditsMd, status: "completed" },
              { id: runNoEdits, status: "completed" },
            ],
            messages: [],
            turnItems: [
              {
                runId: runEditsTs,
                type: "file_change",
                status: "completed",
                fileName: "README.md",
                changes: [
                  { operation: "update", path: "README.md" },
                  { operation: "update", path: "src/service.ts" },
                ],
              },
              {
                runId: runEditsMd,
                type: "file_change",
                status: "completed",
                fileName: "README.md",
              },
              {
                runId: runNoEdits,
                type: "file_change",
                status: "failed",
                fileName: "src/denied.ts",
              },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
        [
          SUBAGENT_THREAD,
          {
            thread: {
              id: SUBAGENT_THREAD,
              projectId: PROJECT_ID,
              lineage: {
                parentThreadId: ROOT_THREAD,
                relationshipToParent: "subagent",
                rootThreadId: ROOT_THREAD,
              },
            },
            runs: [{ id: runSub, status: "completed" }],
            messages: [],
            turnItems: [
              { runId: runSub, type: "file_change", status: "completed", fileName: "src/sub.ts" },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
        [
          FENCED_THREAD,
          {
            thread: {
              id: FENCED_THREAD,
              projectId: PROJECT_ID,
              linkOrigin: { sessionId: "peer-1", access: "auto" },
              lineage: {
                parentThreadId: null,
                relationshipToParent: null,
                rootThreadId: FENCED_THREAD,
              },
            },
            runs: [{ id: runFenced, status: "completed" }],
            messages: [],
            turnItems: [
              {
                runId: runFenced,
                type: "file_change",
                status: "completed",
                fileName: "src/peer.ts",
              },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
      ]);

      const mockSpawner = ChildProcessSpawner.make((command) => {
        if (ChildProcess.isStandardCommand(command)) {
          spawned.push({
            command: command.command,
            cwd: command.options.cwd,
            env: command.options.env as Record<string, unknown> | undefined,
          });
        }
        return Effect.succeed(
          ChildProcessSpawner.makeHandle({
            pid: ChildProcessSpawner.ProcessId(101),
            exitCode: Effect.succeed(ChildProcessSpawner.ExitCode(0)),
            isRunning: Effect.succeed(false),
            kill: () => Effect.void,
            stdin: Sink.drain,
            stdout: Stream.empty,
            stderr: Stream.empty,
            all: Stream.empty,
            getInputFd: () => Sink.drain,
            getOutputFd: () => Stream.empty,
            unref: Effect.succeed(Effect.void),
          }),
        );
      });

      const testLayer = layer.pipe(
        Layer.provide(
          Layer.mergeAll(
            Layer.succeed(ServerSettings.ServerSettingsService, {
              getSettings: Effect.succeed({
                ...DEFAULT_SERVER_SETTINGS,
                automationHooks: {
                  ...DEFAULT_SERVER_SETTINGS.automationHooks,
                  customActions,
                },
              }),
            } as unknown as ServerSettings.ServerSettingsService["Service"]),
            Layer.succeed(ProjectionStore.ProjectionStoreV2, {
              getThreadProjection: (id: ThreadId) => Effect.succeed(projections.get(id) ?? null),
              getThreadShell: (id: ThreadId) =>
                Effect.succeed(
                  (projections.get(id)?.thread as unknown as OrchestrationV2ThreadShell) ?? null,
                ),
            } as unknown as ProjectionStore.ProjectionStoreV2["Service"]),
            Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, mockSpawner),
            Path.layer,
          ),
        ),
      );

      return Effect.gen(function* () {
        const service = yield* CustomAutomationService;

        // Matching TS edit triggers command
        const tsResults = yield* service.runForTurnCompleted({
          cwd: "/workspace/app",
          threadId: ROOT_THREAD,
          runId: runEditsTs,
        });
        assert.lengthOf(tsResults, 1);
        assert.strictEqual(tsResults[0]!.status, "succeeded");
        assert.strictEqual(spawned[0]!.command, "pnpm lint");
        assert.strictEqual(spawned[0]!.env?.AGENTROUTER_CHANGED_FILES, "README.md,src/service.ts");
        assert.strictEqual(spawned[0]!.env?.AGENTROUTER_HOOK_EVENT, "turn.completed_with_edits");

        // Non-matching file pattern & no edits & subagent & fenced threads are skipped
        assert.lengthOf(
          yield* service.runForTurnCompleted({
            cwd: "/workspace/app",
            threadId: ROOT_THREAD,
            runId: runEditsMd,
          }),
          0,
        );
        assert.lengthOf(
          yield* service.runForTurnCompleted({
            cwd: "/workspace/app",
            threadId: ROOT_THREAD,
            runId: runNoEdits,
          }),
          0,
        );
        assert.lengthOf(
          yield* service.runForTurnCompleted({
            cwd: "/workspace/app",
            threadId: SUBAGENT_THREAD,
            runId: runSub,
          }),
          0,
        );
        assert.lengthOf(
          yield* service.runForTurnCompleted({
            cwd: "/workspace/app",
            threadId: FENCED_THREAD,
            runId: runFenced,
          }),
          0,
        );

        // Task graph completion runs graph trigger command
        const graphResults = yield* service.runForTaskGraphCompleted({
          projectId: PROJECT_ID,
          threadId: ROOT_THREAD,
          cwd: "/workspace/app",
          goal: "完成支付模块重构",
        });
        assert.lengthOf(graphResults, 1);
        assert.strictEqual(spawned[1]!.command, "node scripts/after-graph.mjs");
        assert.strictEqual(spawned[1]!.env?.AGENTROUTER_HOOK_EVENT, "task_graph.completed");
        assert.strictEqual(spawned[1]!.env?.AGENTROUTER_TASK_GRAPH_GOAL, "完成支付模块重构");
      }).pipe(Effect.provide(testLayer));
    },
  );

  it.effect(
    "does not interrupt an in-flight action when a non-matching follow-up turn finishes",
    () => {
      const started = Deferred.makeUnsafe<void>();
      const release = Deferred.makeUnsafe<void>();
      let interrupted = false;
      const runEdit = RunId.make("run_inflight_edit");
      const runPlain = RunId.make("run_inflight_plain");
      const projections = new Map<ThreadId, OrchestrationV2ThreadProjection>([
        [
          ROOT_THREAD,
          {
            thread: {
              id: ROOT_THREAD,
              projectId: PROJECT_ID,
              lineage: {
                parentThreadId: null,
                relationshipToParent: null,
                rootThreadId: ROOT_THREAD,
              },
            },
            runs: [
              { id: runEdit, status: "completed" },
              { id: runPlain, status: "completed" },
            ],
            messages: [],
            turnItems: [
              { runId: runEdit, type: "file_change", status: "completed", fileName: "src/app.ts" },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
      ]);

      const mockSpawner = ChildProcessSpawner.make(() =>
        Effect.gen(function* () {
          yield* Deferred.succeed(started, undefined);
          return ChildProcessSpawner.makeHandle({
            pid: ChildProcessSpawner.ProcessId(202),
            exitCode: Deferred.await(release).pipe(
              Effect.as(ChildProcessSpawner.ExitCode(0)),
              Effect.onInterrupt(() =>
                Effect.sync(() => {
                  interrupted = true;
                }),
              ),
            ),
            isRunning: Effect.succeed(true),
            kill: () => Effect.void,
            stdin: Sink.drain,
            stdout: Stream.empty,
            stderr: Stream.empty,
            all: Stream.empty,
            getInputFd: () => Sink.drain,
            getOutputFd: () => Stream.empty,
            unref: Effect.succeed(Effect.void),
          });
        }),
      );

      const testLayer = layer.pipe(
        Layer.provide(
          Layer.mergeAll(
            Layer.succeed(ServerSettings.ServerSettingsService, {
              getSettings: Effect.succeed({
                ...DEFAULT_SERVER_SETTINGS,
                automationHooks: {
                  ...DEFAULT_SERVER_SETTINGS.automationHooks,
                  customActions: [
                    {
                      id: "act-ts",
                      name: "Slow Lint",
                      enabled: true,
                      trigger: "turn.completed_with_edits",
                      command: "pnpm lint",
                      filePatterns: "*.ts",
                      timeoutSeconds: 60,
                    },
                  ],
                },
              }),
            } as unknown as ServerSettings.ServerSettingsService["Service"]),
            Layer.succeed(ProjectionStore.ProjectionStoreV2, {
              getThreadProjection: (id: ThreadId) => Effect.succeed(projections.get(id) ?? null),
              getThreadShell: (id: ThreadId) =>
                Effect.succeed(
                  (projections.get(id)?.thread as unknown as OrchestrationV2ThreadShell) ?? null,
                ),
            } as unknown as ProjectionStore.ProjectionStoreV2["Service"]),
            Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, mockSpawner),
            Path.layer,
          ),
        ),
      );

      return Effect.gen(function* () {
        const service = yield* CustomAutomationService;
        const firstFiber = yield* service
          .runForTurnCompleted({ cwd: "/workspace/app", threadId: ROOT_THREAD, runId: runEdit })
          .pipe(Effect.forkChild({ startImmediately: true }));
        yield* Deferred.await(started);

        // Plain no-edit follow-up turn matches 0 actions and must leave firstFiber intact.
        const secondResults = yield* service.runForTurnCompleted({
          cwd: "/workspace/app",
          threadId: ROOT_THREAD,
          runId: runPlain,
        });
        assert.lengthOf(secondResults, 0);
        assert.isFalse(interrupted);

        yield* Deferred.succeed(release, undefined);
        const firstResults = yield* Fiber.join(firstFiber);
        assert.lengthOf(firstResults, 1);
        assert.strictEqual(firstResults[0]!.status, "succeeded");
        assert.isFalse(interrupted);
      }).pipe(Effect.provide(testLayer));
    },
  );
});
