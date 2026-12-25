import {
  CommandId,
  DEFAULT_SERVER_SETTINGS,
  ProjectId,
  RunId,
  ThreadId,
  type ExecutionGuardrailsSettings,
  type OrchestrationV2ThreadShell,
  type ServerSettings as ServerSettingsValue,
} from "@agentrouter/contracts";
import { assert, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as TestClock from "effect/testing/TestClock";

const encodeJson = Schema.encodeSync(Schema.fromJsonString(Schema.Unknown));

import * as Sqlite from "../persistence/Sqlite.ts";
import * as ServerSettings from "../serverSettings.ts";
import {
  ExecutionGuardrailExceededError,
  ExecutionGuardrails,
  GUARDRAIL_TIMEOUT_REASON,
  layer as executionGuardrailsLayer,
} from "./ExecutionGuardrails.ts";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";

const projectId = ProjectId.make("project-guardrails");

function makeHarness(input: {
  readonly guardrails: ExecutionGuardrailsSettings;
  readonly shells?: ReadonlyMap<ThreadId, OrchestrationV2ThreadShell>;
  readonly onInterrupt?: (args: {
    readonly threadId: ThreadId;
    readonly runId: RunId;
    readonly reason: string;
  }) => void;
}) {
  const settingsValue: ServerSettingsValue = {
    ...DEFAULT_SERVER_SETTINGS,
    executionGuardrails: input.guardrails,
  };
  const settingsLayer = Layer.succeed(ServerSettings.ServerSettingsService, {
    getSettings: Effect.succeed(settingsValue),
  } as unknown as ServerSettings.ServerSettingsService["Service"]);

  const projectionLayer = Layer.succeed(ProjectionStore.ProjectionStoreV2, {
    getThreadShell: (threadId: ThreadId) => Effect.succeed(input.shells?.get(threadId) ?? null),
  } as unknown as ProjectionStore.ProjectionStoreV2["Service"]);

  const threadMgmtLayer = Layer.succeed(ThreadManagement.ThreadManagementService, {
    interruptThread: (args: {
      readonly projectId: ProjectId;
      readonly threadId: ThreadId;
      readonly commandId: CommandId;
      readonly runId: RunId;
      readonly reason?: string;
    }) =>
      Effect.sync(() => {
        input.onInterrupt?.({
          threadId: args.threadId,
          runId: args.runId,
          reason: args.reason ?? "",
        });
      }),
  } as unknown as ThreadManagement.ThreadManagementService["Service"]);

  return executionGuardrailsLayer.pipe(
    Layer.provide(Layer.mergeAll(settingsLayer, projectionLayer, threadMgmtLayer)),
    Layer.provideMerge(Sqlite.layerMemory),
  );
}

function makeShell(input: {
  readonly id: ThreadId;
  readonly parentThreadId?: ThreadId;
  readonly rootThreadId?: ThreadId;
}): OrchestrationV2ThreadShell {
  return {
    id: input.id,
    projectId,
    lineage:
      input.parentThreadId !== undefined
        ? {
            kind: "subagent",
            rootThreadId: input.rootThreadId ?? input.parentThreadId,
            parentThreadId: input.parentThreadId,
          }
        : undefined,
  } as unknown as OrchestrationV2ThreadShell;
}

it.effect("enforces maxSubagentDepth and maxActiveSubagentsPerRoot on delegation", () =>
  Effect.gen(function* () {
    const root = ThreadId.make("root-thread");
    const child1 = ThreadId.make("child-1");
    const child2 = ThreadId.make("child-2");
    const grandChild = ThreadId.make("grand-child");
    const shells = new Map<ThreadId, OrchestrationV2ThreadShell>([
      [root, makeShell({ id: root })],
      [child1, makeShell({ id: child1, parentThreadId: root, rootThreadId: root })],
      [grandChild, makeShell({ id: grandChild, parentThreadId: child1, rootThreadId: root })],
    ]);
    const layer = makeHarness({
      guardrails: {
        maxTurnsPerThread: null,
        maxRunWallClockMinutes: null,
        maxSubagentDepth: 2,
        maxActiveSubagentsPerRoot: 1,
      },
      shells,
    });

    yield* Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const guardrails = yield* ExecutionGuardrails;

      // Depth 2 from child1 (depth 1 -> 2) is within limit 2; depth 3 from grandChild fails.
      yield* guardrails.assertCanDelegateSubagent({ parentThreadId: child1, projectId });
      const depthFailure = yield* Effect.flip(
        guardrails.assertCanDelegateSubagent({ parentThreadId: grandChild, projectId }),
      );
      assert.instanceOf(depthFailure, ExecutionGuardrailExceededError);
      assert.equal(depthFailure.kind, "max_subagent_depth");
      assert.equal(depthFailure.limit, 2);
      assert.equal(depthFailure.current, 3);

      // Seed 1 active child run under root -> second delegation exceeds maxActiveSubagentsPerRoot=1.
      const payloadJson = encodeJson({
        lineage: { kind: "subagent", rootThreadId: root, parentThreadId: root },
      });
      yield* sql`INSERT INTO orchestration_v2_projection_threads(thread_id, project_id, title, default_provider, runtime_mode, interaction_mode, created_at, updated_at, payload_json)
        VALUES(${child2}, ${projectId}, 'c2', 'codex', 'full-access', 'default', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z', ${payloadJson})`;
      yield* sql`INSERT INTO orchestration_v2_projection_runs(run_id, thread_id, ordinal, provider, status, requested_at, payload_json)
        VALUES('run-c2', ${child2}, 1, 'codex', 'running', '2026-01-01T00:00:00Z', '{"startedAt":"2026-01-01T00:00:00Z"}')`;

      const fanoutFailure = yield* Effect.flip(
        guardrails.assertCanDelegateSubagent({ parentThreadId: root, projectId }),
      );
      assert.equal(fanoutFailure.kind, "max_active_subagents");
      assert.equal(fanoutFailure.limit, 1);
    }).pipe(Effect.provide(layer));
  }),
);

it.effect("enforces maxTurnsPerThread and interrupts runs exceeding maxRunWallClockMinutes", () =>
  Effect.gen(function* () {
    const threadId = ThreadId.make("auto-thread");
    const interrupted: Array<{ threadId: ThreadId; runId: RunId; reason: string }> = [];
    const layer = makeHarness({
      guardrails: {
        maxTurnsPerThread: 2,
        maxRunWallClockMinutes: 5,
        maxSubagentDepth: 4,
        maxActiveSubagentsPerRoot: 16,
      },
      onInterrupt: (args) => interrupted.push(args),
    });

    yield* Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const guardrails = yield* ExecutionGuardrails;
      const startIso = DateTime.formatIso(yield* DateTime.now);

      yield* sql`INSERT INTO orchestration_v2_projection_threads(thread_id, project_id, title, default_provider, runtime_mode, interaction_mode, created_at, updated_at, payload_json)
        VALUES(${threadId}, ${projectId}, 'auto', 'codex', 'full-access', 'default', ${startIso}, ${startIso}, '{}')`;
      yield* sql`INSERT INTO orchestration_v2_projection_runs(run_id, thread_id, ordinal, provider, status, requested_at, payload_json)
        VALUES('run-1', ${threadId}, 1, 'codex', 'completed', ${startIso}, ${encodeJson({ startedAt: startIso })})`;

      // 1 run < limit 2 -> allowed
      yield* guardrails.assertCanStartThreadRun({ threadId, projectId });

      yield* sql`INSERT INTO orchestration_v2_projection_runs(run_id, thread_id, ordinal, provider, status, requested_at, payload_json)
        VALUES('run-2', ${threadId}, 2, 'codex', 'running', ${startIso}, ${encodeJson({ startedAt: startIso })})`;

      // 2 runs == limit 2 -> blocked
      const turnsFailure = yield* Effect.flip(
        guardrails.assertCanStartThreadRun({ threadId, projectId }),
      );
      assert.equal(turnsFailure.kind, "max_turns");
      assert.equal(turnsFailure.limit, 2);

      // Before 5 minutes -> watchdog does not interrupt
      yield* TestClock.adjust("4 minutes");
      assert.equal(yield* guardrails.sweepWallClockTimeouts, 0);
      assert.equal(interrupted.length, 0);

      // Past 5 minutes -> watchdog interrupts running run with timeout reason
      yield* TestClock.adjust("2 minutes");
      assert.equal(yield* guardrails.sweepWallClockTimeouts, 1);
      assert.deepEqual(interrupted, [
        {
          threadId,
          runId: RunId.make("run-2"),
          reason: GUARDRAIL_TIMEOUT_REASON,
        },
      ]);

      // Active task_graph child thread is skipped by the global watchdog (TaskGraphService owns its timeout)
      const graphParent = ThreadId.make("graph-parent");
      const graphChild = ThreadId.make("graph-child");
      yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body)
        VALUES(${graphParent}, ${projectId}, 1, 'active', '{}')`;
      yield* sql`INSERT INTO task_graph_children(child_id, thread_id, node_id, attempt)
        VALUES(${graphChild}, ${graphParent}, 'node-1', 1)`;
      yield* sql`INSERT INTO orchestration_v2_projection_threads(thread_id, project_id, title, default_provider, runtime_mode, interaction_mode, created_at, updated_at, payload_json)
        VALUES(${graphChild}, ${projectId}, 'gc', 'codex', 'full-access', 'default', ${startIso}, ${startIso}, '{}')`;
      yield* sql`INSERT INTO orchestration_v2_projection_runs(run_id, thread_id, ordinal, provider, status, requested_at, payload_json)
        VALUES('run-gc', ${graphChild}, 1, 'codex', 'running', ${startIso}, ${encodeJson({ startedAt: startIso })})`;
      assert.equal(yield* guardrails.sweepWallClockTimeouts, 1);
      assert.isFalse(interrupted.some((entry) => entry.threadId === graphChild));
    }).pipe(Effect.provide(layer));
  }),
);
