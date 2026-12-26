import {
  DEFAULT_SERVER_SETTINGS,
  MessageId,
  NodeId,
  OrchestrationV2ProviderTurnJson,
  OrchestrationV2RunJson,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  ProviderThreadId,
  ProviderTurnId,
  RunAttemptId,
  RunId,
  ThreadId,
  type OrchestrationV2ProviderTurn,
  type OrchestrationV2Run,
  type OrchestrationV2ThreadShell,
} from "@agentrouter/contracts";
import { assert, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import { HttpClient } from "effect/http";

import * as ServerConfig from "../config.ts";
import * as OutboundNotificationService from "../notifications/OutboundNotificationService.ts";
import * as ProjectionStore from "../orchestration-v2/ProjectionStore.ts";
import * as Sqlite from "../persistence/Sqlite.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as ModelPricingService from "./ModelPricingService.ts";
import * as RunCostLedgerService from "./RunCostLedgerService.ts";
import { parseRateTable, priceUsage } from "./usagePricing.ts";

const encodeRun = Schema.encodeSync(Schema.fromJsonString(OrchestrationV2RunJson));
const encodeTurn = Schema.encodeSync(Schema.fromJsonString(OrchestrationV2ProviderTurnJson));

const TEST_RATES = parseRateTable({
  "claude-sonnet-4-5": {
    input_cost_per_token: 3 / 1_000_000,
    output_cost_per_token: 15 / 1_000_000,
    cache_read_input_token_cost: 0.3 / 1_000_000,
    cache_creation_input_token_cost: 3.75 / 1_000_000,
  },
  "gpt-5.4": {
    input_cost_per_token: 2.5 / 1_000_000,
    output_cost_per_token: 10 / 1_000_000,
    cache_read_input_token_cost: 0.25 / 1_000_000,
  },
});

const makePricingLayer = () =>
  Layer.succeed(
    ModelPricingService.ModelPricingService,
    ModelPricingService.ModelPricingService.of({
      ensureRates: () =>
        Effect.succeed({
          rates: TEST_RATES,
          pricing: {
            status: "fresh",
            source: "test",
            fetchedAt: null,
            knownModels: TEST_RATES.size,
          },
        }),
      refreshRates: Effect.succeed({
        status: "fresh",
        source: "test",
        fetchedAt: null,
        knownModels: TEST_RATES.size,
      }),
      currentSnapshot: Effect.succeed({
        rates: TEST_RATES,
        pricing: { status: "fresh", source: "test", fetchedAt: null, knownModels: TEST_RATES.size },
      }),
      priceRecord: (input) =>
        Effect.succeed(
          priceUsage(TEST_RATES, {
            model: input.model,
            totals: input.totals,
            speed: input.speed ?? "standard",
            reportedCostUsd: input.reportedCostUsd ?? null,
          }),
        ),
    }),
  );

const makeTestLayer = (
  shells: ReadonlyMap<ThreadId, OrchestrationV2ThreadShell>,
  settingsOverrides: Parameters<typeof ServerSettings.layerTest>[0] = {},
) => {
  const base = Layer.mergeAll(
    Sqlite.layerMemory,
    ServerSettings.layerTest({
      ...DEFAULT_SERVER_SETTINGS,
      providerInstances: {
        [ProviderInstanceId.make("claudeAgent")]: {
          driver: ProviderDriverKind.make("claudeAgent"),
        },
        [ProviderInstanceId.make("codex")]: {
          driver: ProviderDriverKind.make("codex"),
        },
      },
      ...settingsOverrides,
    }),
    makePricingLayer(),
  );
  const projections = Layer.succeed(ProjectionStore.ProjectionStoreV2, {
    getThreadShell: (threadId: ThreadId) => Effect.succeed(shells.get(threadId) ?? null),
  } as unknown as ProjectionStore.ProjectionStoreV2["Service"]);
  const ledger = RunCostLedgerService.layer.pipe(Layer.provide(Layer.mergeAll(base, projections)));
  return Layer.mergeAll(base, projections, ledger);
};

const makeShell = (input: {
  readonly id: ThreadId;
  readonly projectId: ProjectId;
  readonly rootThreadId?: ThreadId;
  readonly parentThreadId?: ThreadId | null;
}): OrchestrationV2ThreadShell =>
  ({
    id: input.id,
    projectId: input.projectId,
    lineage: {
      parentThreadId: input.parentThreadId ?? null,
      rootThreadId: input.rootThreadId ?? input.id,
      relationshipToParent: input.parentThreadId ? "subagent" : null,
    },
  }) as unknown as OrchestrationV2ThreadShell;

const seedThreadAndRun = (input: {
  readonly projectId: ProjectId;
  readonly threadId: ThreadId;
  readonly rootThreadId?: ThreadId;
  readonly parentThreadId?: ThreadId | null;
  readonly runId: RunId;
  readonly instanceId: ProviderInstanceId;
  readonly model: string;
  readonly turnTokenUsage?: OrchestrationV2ProviderTurn["turnTokenUsage"];
  readonly liveTokenUsage?: OrchestrationV2ProviderTurn["tokenUsage"];
  readonly durationMs?: number;
}) =>
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    const rootThreadId = input.rootThreadId ?? input.threadId;
    const startedAt = DateTime.makeUnsafe("2026-12-26T10:00:00.000Z");
    const completedAt = DateTime.makeUnsafe(
      DateTime.toEpochMillis(startedAt) + (input.durationMs ?? 12_000),
    );
    const threadPayload = JSON.stringify({
      id: input.threadId,
      projectId: input.projectId,
      lineage: {
        parentThreadId: input.parentThreadId ?? null,
        rootThreadId,
        relationshipToParent: input.parentThreadId ? "subagent" : null,
      },
    });
    yield* sql`
      INSERT OR REPLACE INTO orchestration_v2_projection_threads (
        thread_id, project_id, title, default_provider, runtime_mode, interaction_mode, created_at, updated_at, payload_json
      )
      VALUES (
        ${input.threadId}, ${input.projectId}, 'Test thread', ${input.instanceId}, 'full-access', 'default',
        '2026-12-26T10:00:00.000Z', '2026-12-26T10:00:12.000Z', ${threadPayload}
      )
    `;

    const attemptId = RunAttemptId.make(`att-${input.runId}`);
    const providerThreadId = ProviderThreadId.make(`pt-${input.threadId}`);
    const providerTurnId = ProviderTurnId.make(`turn-${input.runId}`);
    const rootNodeId = NodeId.make(`node-${input.runId}`);

    const runPayload: OrchestrationV2Run = {
      id: input.runId,
      threadId: input.threadId,
      ordinal: 1,
      status: "completed",
      providerInstanceId: input.instanceId,
      modelSelection: { instanceId: input.instanceId, model: input.model },
      providerThreadId,
      rootNodeId,
      activeAttemptId: attemptId,
      userMessageId: MessageId.make(`msg-${input.runId}`),
      requestedAt: startedAt,
      startedAt,
      completedAt,
      checkpointId: null,
      contextHandoffId: null,
    };

    yield* sql`
      INSERT INTO orchestration_v2_projection_runs (
        run_id, thread_id, ordinal, provider, provider_thread_id, status, requested_at, completed_at, payload_json
      )
      VALUES (
        ${input.runId}, ${input.threadId}, 1, ${input.instanceId}, ${providerThreadId},
        'completed', ${DateTime.formatIso(startedAt)}, ${DateTime.formatIso(completedAt)}, ${encodeRun(runPayload)}
      )
    `;

    yield* sql`
      INSERT INTO orchestration_v2_projection_run_attempts (
        attempt_id, thread_id, run_id, attempt_ordinal, root_node_id, provider, provider_thread_id, provider_turn_id, status, payload_json
      )
      VALUES (
        ${attemptId}, ${input.threadId}, ${input.runId}, 1, ${rootNodeId}, ${input.instanceId},
        ${providerThreadId}, ${providerTurnId}, 'completed', '{}'
      )
    `;

    const turnPayload: OrchestrationV2ProviderTurn = {
      id: providerTurnId,
      providerThreadId,
      nodeId: rootNodeId,
      runAttemptId: attemptId,
      nativeTurnRef: null,
      ordinal: 1,
      status: "completed",
      startedAt,
      completedAt,
      ...(input.liveTokenUsage ? { tokenUsage: input.liveTokenUsage } : {}),
      ...(input.turnTokenUsage ? { turnTokenUsage: input.turnTokenUsage } : {}),
    };

    yield* sql`
      INSERT INTO orchestration_v2_projection_provider_turns (
        provider_turn_id, thread_id, provider_thread_id, node_id, run_attempt_id, ordinal, status, started_at, completed_at, payload_json
      )
      VALUES (
        ${providerTurnId}, ${input.threadId}, ${providerThreadId}, ${rootNodeId}, ${attemptId}, 1,
        'completed', ${DateTime.formatIso(startedAt)}, ${DateTime.formatIso(completedAt)}, ${encodeTurn(turnPayload)}
      )
    `;
  });

it.effect("aggregates root thread + subagent runs and evaluates budget status", () => {
  const projectId = ProjectId.make("proj-1");
  const rootThreadId = ThreadId.make("thread-root");
  const childThreadId = ThreadId.make("thread-subagent");
  const shells = new Map<ThreadId, OrchestrationV2ThreadShell>([
    [rootThreadId, makeShell({ id: rootThreadId, projectId })],
    [
      childThreadId,
      makeShell({ id: childThreadId, projectId, rootThreadId, parentThreadId: rootThreadId }),
    ],
  ]);

  return Effect.gen(function* () {
    yield* seedThreadAndRun({
      projectId,
      threadId: rootThreadId,
      runId: RunId.make("run-root"),
      instanceId: ProviderInstanceId.make("claudeAgent"),
      model: "claude-sonnet-4-5",
      durationMs: 10_000,
      turnTokenUsage: {
        usageStatus: "complete",
        usageScope: "main_agent",
        inputTokens: 1_000_000,
        cachedInputTokens: 500_000,
        cacheCreationTokens: 0,
        outputTokens: 100_000,
        hasSubagents: true,
        models: ["claude-sonnet-4-5"],
      },
    });

    yield* seedThreadAndRun({
      projectId,
      threadId: childThreadId,
      rootThreadId,
      parentThreadId: rootThreadId,
      runId: RunId.make("run-child"),
      instanceId: ProviderInstanceId.make("codex"),
      model: "gpt-5.4",
      durationMs: 5_000,
      turnTokenUsage: {
        usageStatus: "complete",
        usageScope: "main_agent",
        inputTokens: 400_000,
        cachedInputTokens: 0,
        outputTokens: 50_000,
        hasSubagents: false,
        models: ["gpt-5.4"],
      },
    });

    const ledger = yield* RunCostLedgerService.RunCostLedgerService;
    const recordedRoot = yield* ledger.recordRun({
      threadId: rootThreadId,
      runId: RunId.make("run-root"),
    });
    assert.isNotNull(recordedRoot);
    const summary = yield* ledger.getThreadSummary({
      threadId: rootThreadId,
      includeSubagents: true,
    });

    // Root: 500k uncached * $3/M ($1.50) + 500k cached * $0.30/M ($0.15) + 100k out * $15/M ($1.50) = $3.15
    // Child: 400k uncached * $2.5/M ($1.00) + 50k out * $10/M ($0.50) = $1.50
    // Total = $4.65
    assert.strictEqual(summary.summary.runCount, 2);
    assert.strictEqual(summary.summary.totalTokens, 1_550_000);
    assert.strictEqual(summary.summary.durationMs, 15_000);
    assert.strictEqual(summary.summary.coverage, "complete");
    assert.strictEqual(summary.summary.costSource, "modelPriced");
    assert.strictEqual(summary.summary.estimatedCostUsd, 4.65);
    assert.strictEqual(summary.byThread.length, 2);
    assert.strictEqual(summary.budget?.state, "warning");
  }).pipe(
    Effect.provide(
      makeTestLayer(shells, {
        executionGuardrails: {
          ...DEFAULT_SERVER_SETTINGS.executionGuardrails,
          maxCostUsdPerThread: 5,
          budgetSoftAlertPercent: 80,
        },
      }),
    ),
  );
});

it.effect("aggregates TaskGraph retries and marks unavailable telemetry honestly", () => {
  const projectId = ProjectId.make("proj-graph");
  const graphThreadId = ThreadId.make("graph-root");
  const attempt1Thread = ThreadId.make("graph-node-impl-1");
  const attempt2Thread = ThreadId.make("graph-node-impl-2");
  const reviewThread = ThreadId.make("graph-node-review-1");
  const shells = new Map<ThreadId, OrchestrationV2ThreadShell>([
    [graphThreadId, makeShell({ id: graphThreadId, projectId })],
    [
      attempt1Thread,
      makeShell({
        id: attempt1Thread,
        projectId,
        rootThreadId: graphThreadId,
        parentThreadId: graphThreadId,
      }),
    ],
    [
      attempt2Thread,
      makeShell({
        id: attempt2Thread,
        projectId,
        rootThreadId: graphThreadId,
        parentThreadId: graphThreadId,
      }),
    ],
    [
      reviewThread,
      makeShell({
        id: reviewThread,
        projectId,
        rootThreadId: graphThreadId,
        parentThreadId: graphThreadId,
      }),
    ],
  ]);

  return Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      INSERT INTO task_graphs (thread_id, project_id, revision, phase, body)
      VALUES (${graphThreadId}, ${projectId}, 1, 'active', '{}')
    `;
    yield* sql`
      INSERT INTO task_graph_children (child_id, thread_id, node_id, attempt, prior_json)
      VALUES
        (${attempt1Thread}, ${graphThreadId}, 'impl', 1, '{}'),
        (${attempt2Thread}, ${graphThreadId}, 'impl', 2, NULL),
        (${reviewThread}, ${graphThreadId}, 'review', 1, NULL)
    `;

    yield* seedThreadAndRun({
      projectId,
      threadId: attempt1Thread,
      rootThreadId: graphThreadId,
      parentThreadId: graphThreadId,
      runId: RunId.make("run-g1"),
      instanceId: ProviderInstanceId.make("claudeAgent"),
      model: "claude-sonnet-4-5",
      turnTokenUsage: {
        usageStatus: "complete",
        usageScope: "main_agent",
        inputTokens: 200_000,
        outputTokens: 20_000,
        hasSubagents: false,
        models: ["claude-sonnet-4-5"],
      },
    });
    yield* seedThreadAndRun({
      projectId,
      threadId: attempt2Thread,
      rootThreadId: graphThreadId,
      parentThreadId: graphThreadId,
      runId: RunId.make("run-g2"),
      instanceId: ProviderInstanceId.make("claudeAgent"),
      model: "claude-sonnet-4-5",
      turnTokenUsage: {
        usageStatus: "complete",
        usageScope: "main_agent",
        inputTokens: 100_000,
        outputTokens: 10_000,
        hasSubagents: false,
        models: ["claude-sonnet-4-5"],
      },
    });
    yield* seedThreadAndRun({
      projectId,
      threadId: reviewThread,
      rootThreadId: graphThreadId,
      parentThreadId: graphThreadId,
      runId: RunId.make("run-g3"),
      instanceId: ProviderInstanceId.make("codex"),
      model: "gpt-5.4",
    });

    const ledger = yield* RunCostLedgerService.RunCostLedgerService;
    const summary = yield* ledger.getGraphSummary({ projectId, threadId: graphThreadId });

    assert.strictEqual(summary.summary.runCount, 3);
    assert.strictEqual(summary.summary.coverage, "partial");
    assert.strictEqual(summary.summary.unavailableRunCount, 1);
    assert.strictEqual(summary.byNode.length, 2);
    const implNode = summary.byNode.find((n) => n.nodeId === "impl");
    assert.strictEqual(implNode?.attempts, 2);
    assert.strictEqual(implNode?.summary.runCount, 2);
  }).pipe(Effect.provide(makeTestLayer(shells)));
});

it.effect("backfills unrecorded nested subagents spawned inside a task graph node", () => {
  const projectId = ProjectId.make("proj-graph-subagent");
  const graphThreadId = ThreadId.make("graph-parent-sub");
  const nodeThread = ThreadId.make("graph-node-sub");
  const nestedSubagentThread = ThreadId.make("graph-nested-subagent");

  const shells = new Map<ThreadId, OrchestrationV2ThreadShell>([
    [
      nodeThread,
      makeShell({
        id: nodeThread,
        projectId,
        rootThreadId: graphThreadId,
        parentThreadId: graphThreadId,
      }),
    ],
    [
      nestedSubagentThread,
      makeShell({
        id: nestedSubagentThread,
        projectId,
        rootThreadId: graphThreadId,
        parentThreadId: nodeThread,
      }),
    ],
  ]);

  return Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;
    yield* sql`
      INSERT INTO task_graphs (thread_id, project_id, revision, phase, body)
      VALUES (${graphThreadId}, ${projectId}, 1, 'active', '{}')
    `;
    yield* sql`
      INSERT INTO task_graph_children (child_id, thread_id, node_id, attempt, prior_json)
      VALUES (${nodeThread}, ${graphThreadId}, 'impl', 1, NULL)
    `;

    yield* seedThreadAndRun({
      projectId,
      threadId: nodeThread,
      rootThreadId: graphThreadId,
      parentThreadId: graphThreadId,
      runId: RunId.make("run-node-1"),
      instanceId: ProviderInstanceId.make("claudeAgent"),
      model: "claude-sonnet-4-5",
      turnTokenUsage: {
        usageStatus: "complete",
        usageScope: "main_agent",
        inputTokens: 100_000,
        outputTokens: 10_000,
        hasSubagents: true,
        models: ["claude-sonnet-4-5"],
      },
    });
    yield* seedThreadAndRun({
      projectId,
      threadId: nestedSubagentThread,
      rootThreadId: graphThreadId,
      parentThreadId: nodeThread,
      runId: RunId.make("run-nested-sub-1"),
      instanceId: ProviderInstanceId.make("claudeAgent"),
      model: "claude-sonnet-4-5",
      turnTokenUsage: {
        usageStatus: "complete",
        usageScope: "main_agent",
        inputTokens: 50_000,
        outputTokens: 5_000,
        hasSubagents: false,
        models: ["claude-sonnet-4-5"],
      },
    });

    const ledger = yield* RunCostLedgerService.RunCostLedgerService;
    const summary = yield* ledger.getGraphSummary({ projectId, threadId: graphThreadId });

    assert.strictEqual(summary.summary.runCount, 2);
    assert.strictEqual(summary.summary.totalTokens, 165_000);
    assert.strictEqual(summary.byNode.length, 1);
    assert.strictEqual(summary.byNode[0]?.nodeId, "impl");
    assert.strictEqual(summary.byNode[0]?.summary.runCount, 2);
  }).pipe(Effect.provide(makeTestLayer(shells)));
});

it.effect("deduplicates budget alerts per limit tuple and re-arms when the cap is raised", () => {
  const projectId = ProjectId.make("proj-alert-dedupe");
  const threadId = ThreadId.make("graph-alert-dedupe");
  const sent: Array<{ readonly event: string; readonly summary: string }> = [];

  const notifications = Layer.succeed(OutboundNotificationService.OutboundNotificationService, {
    notify: (input: { readonly event: string; readonly summary: string }) =>
      Effect.sync(() => {
        sent.push({ event: input.event, summary: input.summary });
      }),
    testWebhook: () => Effect.succeed({ delivered: true, statusCode: 200 }),
    start: Effect.void,
  } as unknown as OutboundNotificationService.OutboundNotificationService["Service"]);

  const base = Layer.mergeAll(
    Sqlite.layerMemory,
    ServerSettings.layerTest(DEFAULT_SERVER_SETTINGS),
    makePricingLayer(),
    notifications,
    Layer.succeed(ProjectionStore.ProjectionStoreV2, {
      getThreadShell: () => Effect.succeed(null),
    } as unknown as ProjectionStore.ProjectionStoreV2["Service"]),
  );
  const ledgerLayer = RunCostLedgerService.layer.pipe(Layer.provide(base));

  return Effect.gen(function* () {
    const ledger = yield* RunCostLedgerService.RunCostLedgerService;
    yield* ledger.notifyBudgetThreshold({
      scopeKey: `graph:${threadId}`,
      projectId,
      threadId,
      state: "exceeded",
      estimatedCostUsd: 2.1,
      totalTokens: 100_000,
      maxCostUsd: 2,
      maxTotalTokens: null,
    });
    // Same cap tuple must be deduplicated.
    yield* ledger.notifyBudgetThreshold({
      scopeKey: `graph:${threadId}`,
      projectId,
      threadId,
      state: "exceeded",
      estimatedCostUsd: 2.2,
      totalTokens: 105_000,
      maxCostUsd: 2,
      maxTotalTokens: null,
    });
    // Raising the cap to $5 re-arms notifications for the new limit.
    yield* ledger.notifyBudgetThreshold({
      scopeKey: `graph:${threadId}`,
      projectId,
      threadId,
      state: "exceeded",
      estimatedCostUsd: 5.1,
      totalTokens: 250_000,
      maxCostUsd: 5,
      maxTotalTokens: null,
    });

    assert.strictEqual(sent.length, 2);
    assert.strictEqual(sent[0]?.event, "budget.exceeded");
    assert.strictEqual(sent[1]?.event, "budget.exceeded");
  }).pipe(Effect.provide(Layer.mergeAll(base, ledgerLayer)));
});

it.effect("ModelPricingService.priceRecord never blocks on unreachable remote rate tables", () => {
  const hungHttpClient = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make(() => Effect.never),
  );
  const pricingLayer = ModelPricingService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        FileSystem.layerNoop({
          readFileString: () => Effect.fail("ENOENT" as never),
        }),
        Path.layer,
        Layer.succeed(ServerConfig.ServerConfig, {
          stateDir: "/tmp/model-pricing-test",
        } as unknown as ServerConfig.ServerConfig["Service"]),
        ServerSettings.layerTest({
          ...DEFAULT_SERVER_SETTINGS,
          usagePriceOverrides: {
            "custom-local-model": {
              inputCostPerMillionTokens: 2,
              outputCostPerMillionTokens: 8,
            },
          },
        }),
        hungHttpClient,
      ),
    ),
  );

  return Effect.gen(function* () {
    const pricing = yield* ModelPricingService.ModelPricingService;
    // Completes immediately without advancing TestClock even though HTTP never resolves.
    const priced = yield* pricing.priceRecord({
      model: "custom-local-model",
      totals: {
        uncachedInputTokens: 500_000,
        cachedInputTokens: 0,
        cacheCreationTokens: 0,
        outputTokens: 250_000,
        reasoningTokens: 0,
      },
    });
    assert.strictEqual(priced.costSource, "modelPriced");
    assert.strictEqual(priced.costUsd, 3);
  }).pipe(Effect.scoped, Effect.provide(pricingLayer));
});
