import {
  DEFAULT_SERVER_SETTINGS,
  GraphPlan,
  GraphRecord,
  ProjectId,
  ProviderInstanceId,
  RunId,
  ThreadId,
  deriveReviewVerdict,
  graphPlanIssueDetail,
} from "@agentrouter/contracts";
import { assert, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as TestClock from "effect/testing/TestClock";
import * as NodeServices from "@effect/platform-node/NodeServices";

import { KnowledgeService } from "../knowledge/KnowledgeService.ts";
import { TaskDeliveryService } from "./TaskDeliveryService.ts";
import { ServerConfig } from "../config.ts";
import * as Sqlite from "../persistence/Sqlite.ts";
import { ManagedProjectFolders } from "../project/ManagedProjectFolders.ts";
import * as Projects from "../project/ProjectService.ts";
import * as Providers from "../provider/ProviderRegistry.ts";
import * as Settings from "../serverSettings.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import * as Events from "./EventSink.ts";
import { OrchestratorV2 } from "./Orchestrator.ts";
import { ProviderAdapterRegistryV2 } from "./ProviderAdapterRegistry.ts";
import { ProviderSessionManagerV2 } from "./ProviderSessionManager.ts";
import * as Launch from "./ThreadLaunchService.ts";
import * as Threads from "./ThreadManagementService.ts";
import { TaskGraphService, layer as taskGraphLayer } from "./TaskGraphService.ts";

const encodeGraph = Schema.encodeSync(Schema.fromJsonString(GraphRecord));

const projectId = ProjectId.make("project-tg");
const threadId = ThreadId.make("thread-tg");

it("derives structured review verdicts without false-positives on negated NO_ISSUES prose", () => {
  assert.equal(deriveReviewVerdict({ body: "NO_ISSUES" }), "approved");
  assert.equal(deriveReviewVerdict({ body: "_NO_ISSUES_" }), "approved");
  assert.equal(
    deriveReviewVerdict({ body: "结论：**NO_ISSUES**\n已核对所有调用方。" }),
    "approved",
  );
  assert.equal(
    deriveReviewVerdict({ summary: "NO_ISSUES，无阻塞问题", body: "全部通过" }),
    "approved",
  );
  assert.equal(deriveReviewVerdict({ body: "NO_ISSUES（无阻塞问题）" }), "approved");
  assert.equal(deriveReviewVerdict({ body: "REVIEW_BLOCKED：无法读取目标提交" }), "blocked");
  assert.equal(
    deriveReviewVerdict({
      summary: "发现 2 个阻塞问题",
      body: "因为存在 SQL 越权，本次不能返回 NO_ISSUES，请先修复。",
    }),
    "changes_requested",
  );
  assert.equal(
    deriveReviewVerdict({ body: "Cannot return NO_ISSUES due to missing auth check." }),
    "changes_requested",
  );
});

it("returns structured plan issue codes for cycle and duplicate nodes", () => {
  const baseModel = { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" };
  const cyclic: GraphPlan = {
    goal: "Test cycle",
    model: baseModel,
    mode: "full-access",
    nodes: [
      { id: "a", title: "A", task: "Do A", role: "general", after: ["b"], workspace: "shared" },
      { id: "b", title: "B", task: "Do B", role: "general", after: ["a"], workspace: "shared" },
    ],
  };
  assert.equal(graphPlanIssueDetail(cyclic)?.code, "cycle");

  const dup: GraphPlan = {
    goal: "Test duplicate",
    model: baseModel,
    mode: "full-access",
    nodes: [
      { id: "a", title: "A", task: "Do A", role: "general", after: [], workspace: "shared" },
      { id: "a", title: "A2", task: "Do A2", role: "general", after: [], workspace: "shared" },
    ],
  };
  assert.equal(graphPlanIssueDetail(dup)?.code, "duplicate_node_id");
});

it.effect(
  "watchdog promotes due auto-retry with fallbackModel and interrupts timed-out nodes",
  () =>
    Effect.gen(function* () {
      const launchedModels: Array<{ readonly instanceId: string; readonly model: string }> = [];
      const interrupted: Array<{
        readonly threadId: ThreadId;
        readonly runId: RunId;
        readonly reason: string;
      }> = [];

      const mockThreads = Layer.succeed(Threads.ThreadManagementService, {
        getThreadShell: () =>
          Effect.succeed({
            id: threadId,
            projectId,
            runtimeMode: "full-access",
            interactionMode: "default",
            worktreePath: null,
            deletedAt: null,
            archivedAt: null,
            lineage: { rootThreadId: threadId },
          }),
        hasReceipt: () => Effect.succeed(false),
        getThreadRecords: () => Effect.succeed({ runs: [], messages: [], turnItems: [] }),
        isProviderInstanceEnabledForProject: () => Effect.succeed(true),
        interruptThread: (args: {
          readonly threadId: ThreadId;
          readonly runId: RunId;
          readonly reason?: string;
        }) =>
          Effect.sync(() => {
            interrupted.push({
              threadId: args.threadId,
              runId: args.runId,
              reason: args.reason ?? "",
            });
          }),
      } as unknown as Threads.ThreadManagementService["Service"]);

      const mockLaunch = Layer.succeed(Launch.ThreadLaunchService, {
        launch: (args: {
          readonly modelSelection: { readonly instanceId: string; readonly model: string };
        }) =>
          Effect.sync(() => {
            launchedModels.push(args.modelSelection);
            return {
              thread: { id: ThreadId.make("graph-launched") },
              run: { id: RunId.make("run-launched") },
            };
          }),
      } as unknown as Launch.ThreadLaunchService["Service"]);

      const mockProjects = Layer.succeed(Projects.ProjectService, {
        getById: () => Effect.succeedSome({ id: projectId, workspaceRoot: "/tmp" }),
      } as unknown as Projects.ProjectService["Service"]);

      const mockSettings = Layer.succeed(Settings.ServerSettingsService, {
        getSettings: Effect.succeed(DEFAULT_SERVER_SETTINGS),
      } as unknown as Settings.ServerSettingsService["Service"]);

      const mockProviders = Layer.succeed(Providers.ProviderRegistry, {
        getProviders: Effect.succeed([
          {
            instanceId: ProviderInstanceId.make("codex"),
            driver: "codex",
            enabled: true,
            installed: true,
            status: "ready",
            availability: "available",
            auth: { status: "authenticated" },
            models: [{ slug: "gpt-5.4", name: "GPT-5.4", isCustom: false, capabilities: null }],
            slashCommands: [],
            skills: [],
            version: null,
            checkedAt: "2026-01-01T00:00:00Z",
          },
          {
            instanceId: ProviderInstanceId.make("claudeAgent"),
            driver: "claudeAgent",
            enabled: true,
            installed: true,
            status: "ready",
            availability: "available",
            auth: { status: "authenticated" },
            models: [
              { slug: "claude-sonnet", name: "Claude Sonnet", isCustom: false, capabilities: null },
            ],
            slashCommands: [],
            skills: [],
            version: null,
            checkedAt: "2026-01-01T00:00:00Z",
          },
        ]),
      } as unknown as Providers.ProviderRegistry["Service"]);

      const mockEvents = Layer.succeed(Events.EventSinkV2, {} as never);
      const mockAdapters = Layer.succeed(ProviderAdapterRegistryV2, {
        get: () =>
          Effect.succeed({
            getCapabilities: () => Effect.succeed({ tools: { supportsMcpTools: true } }),
          }),
      } as unknown as ProviderAdapterRegistryV2["Service"]);
      const mockKnowledge = Layer.succeed(KnowledgeService, {} as never);
      const mockSessions = Layer.succeed(ProviderSessionManagerV2, {} as never);
      const mockFolders = Layer.succeed(ManagedProjectFolders, {
        isScratchProject: () => Effect.succeed(false),
      } as unknown as ManagedProjectFolders["Service"]);
      const mockOrchestrator = Layer.succeed(OrchestratorV2, {} as never);
      const mockGit = Layer.succeed(GitVcsDriver.GitVcsDriver, {} as never);
      const mockConfig = Layer.succeed(ServerConfig, { stateDir: "/tmp" } as never);

      const testLayer = taskGraphLayer.pipe(
        Layer.provide(
          Layer.mergeAll(
            mockThreads,
            mockLaunch,
            mockProjects,
            mockSettings,
            mockProviders,
            mockEvents,
            mockAdapters,
            mockKnowledge,
            mockSessions,
            mockFolders,
            mockOrchestrator,
            mockGit,
            mockConfig,
          ),
        ),
        Layer.provideMerge(Sqlite.layerMemory),
        Layer.provide(NodeServices.layer),
        Layer.provide(Layer.merge(FileSystem.layerNoop({}), Path.layer)),
      );

      yield* Effect.gen(function* () {
        const sql = yield* SqlClient.SqlClient;
        const graphs = yield* TaskGraphService;
        const now = yield* DateTime.now;
        const nowIso = DateTime.formatIso(now);
        const retryAtIso = DateTime.formatIso(DateTime.add(now, { seconds: 30 }));
        const primaryModel = { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" };
        const fallbackModel = {
          instanceId: ProviderInstanceId.make("claudeAgent"),
          model: "claude-sonnet",
        };

        const record: GraphRecord = {
          projectId,
          threadId,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Self-healing test",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "node-retry",
                title: "Retry node",
                task: "Do work",
                role: "general",
                after: [],
                workspace: "shared",
                policy: {
                  maxAttempts: 2,
                  backoffSeconds: 30,
                  fallbackModel,
                },
              },
              {
                id: "node-timeout",
                title: "Timeout node",
                task: "Slow work",
                role: "general",
                after: [],
                workspace: "shared",
                policy: {
                  timeoutMinutes: 2,
                },
              },
            ],
          },
          attempts: [
            {
              id: "node-retry",
              attempt: 1,
              state: "failed",
              rolePrompt: "Work",
              roleLabel: "General",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-retry-1"),
              dispatched: true,
              failureKind: "usage_limit",
              nextRetryAt: retryAtIso,
            },
            {
              id: "node-timeout",
              attempt: 1,
              state: "running",
              rolePrompt: "Slow",
              roleLabel: "General",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-timeout-1"),
              dispatched: true,
              runId: RunId.make("run-slow-1"),
              startedAt: nowIso,
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${threadId}, ${projectId}, 1, 'active', ${encodeGraph(record)})`;

        // Before retry deadline & timeout -> no action
        yield* TestClock.adjust("15 seconds");
        yield* graphs.sweepWatchdog;
        assert.equal(launchedModels.length, 0);
        assert.equal(interrupted.length, 0);

        // Past 30s retry deadline -> promotes attempt #2 with fallbackModel
        yield* TestClock.adjust("20 seconds");
        yield* graphs.sweepWatchdog;
        assert.equal(launchedModels.length, 1);
        assert.deepEqual(launchedModels[0], fallbackModel);
        const afterRetry = yield* graphs.load({ projectId, threadId });
        const retried = afterRetry?.attempts.find((a) => a.id === "node-retry");
        assert.equal(retried?.attempt, 2);
        assert.isTrue(retried?.fallbackUsed);

        // Past 2m timeout -> interrupts slow node
        yield* TestClock.adjust("2 minutes");
        yield* graphs.sweepWatchdog;
        assert.equal(interrupted.length, 1);
        assert.equal(interrupted[0]?.threadId, ThreadId.make("child-timeout-1"));
        assert.equal(interrupted[0]?.runId, RunId.make("run-slow-1"));
        assert.include(interrupted[0]?.reason ?? "", "timeout");
      }).pipe(Effect.provide(testLayer));
    }),
);

it.effect(
  "auto-nudges unreported nodes once, blocks read-only role edits, and gates auto-delivery on review verdict",
  () =>
    Effect.gen(function* () {
      const nudges: Array<{ readonly threadId: ThreadId; readonly text: string }> = [];
      const deliveredTitles: string[] = [];
      const childNudge = ThreadId.make("child-nudge-1");
      const childReview = ThreadId.make("child-review-1");
      const childReviewDirty = ThreadId.make("child-review-dirty-1");
      const runNudge1 = RunId.make("run-nudge-1");
      const runNudge2 = RunId.make("run-nudge-2");
      const runReview1 = RunId.make("run-review-1");
      const runReviewDirty1 = RunId.make("run-review-dirty-1");

      let nudgeCompletedRunCount = 1;
      const mockThreads = Layer.succeed(Threads.ThreadManagementService, {
        getThreadShell: (id: ThreadId) =>
          Effect.succeed({
            id,
            projectId,
            runtimeMode: "full-access",
            interactionMode: "default",
            worktreePath: null,
            deletedAt: null,
            archivedAt: null,
            lineage: { rootThreadId: threadId },
          }),
        getThreadProjection: (id: ThreadId) => {
          if (id === childNudge) {
            return Effect.succeed({
              thread: { id, projectId },
              runs:
                nudgeCompletedRunCount === 1
                  ? [{ id: runNudge1, ordinal: 1, status: "completed" }]
                  : [
                      { id: runNudge1, ordinal: 1, status: "completed" },
                      { id: runNudge2, ordinal: 2, status: "completed" },
                    ],
              messages: [],
              turnItems: [],
            });
          }
          if (id === childReview) {
            return Effect.succeed({
              thread: { id, projectId },
              runs: [{ id: runReview1, ordinal: 1, status: "completed" }],
              messages: [],
              turnItems: [],
            });
          }
          return Effect.succeed({
            thread: { id, projectId },
            runs: [
              { id: RunId.make("run-review-dirty-0"), ordinal: 1, status: "completed" },
              { id: runReviewDirty1, ordinal: 2, status: "completed" },
            ],
            messages: [],
            turnItems: [],
          });
        },
        getThreadRecords: (
          id: ThreadId,
          _fields?: ReadonlyArray<string>,
          filter?: { readonly turnItemRunId?: RunId },
        ) => {
          if (id === childNudge) {
            return Effect.succeed({
              runs:
                nudgeCompletedRunCount === 1
                  ? [{ id: runNudge1, ordinal: 1, status: "completed" }]
                  : [
                      { id: runNudge1, ordinal: 1, status: "completed" },
                      { id: runNudge2, ordinal: 2, status: "completed" },
                    ],
              messages: [
                {
                  id: "m-nudge",
                  text: "我做完了但是忘了调报告工具",
                  streaming: false,
                },
              ],
              turnItems: [],
            });
          }
          if (id === childReviewDirty) {
            const allTurnItems = [
              {
                type: "file_change",
                status: "completed",
                fileName: "src/app.ts",
                changes: [
                  { operation: "update", path: "src/app.ts" },
                  { operation: "update", path: "src/extra.ts" },
                ],
                runId: RunId.make("run-review-dirty-0"),
              },
            ];
            return Effect.succeed({
              runs: [
                { id: RunId.make("run-review-dirty-0"), ordinal: 1, status: "completed" },
                { id: runReviewDirty1, ordinal: 2, status: "completed" },
              ],
              messages: [{ id: "m-dirty", text: "提交审查结论", streaming: false }],
              turnItems: filter?.turnItemRunId
                ? allTurnItems.filter((item) => item.runId === filter.turnItemRunId)
                : allTurnItems,
            });
          }
          return Effect.succeed({
            runs: [{ id: runReview1, status: "completed" }],
            messages: [{ id: "m-rev", text: "发现 1 个阻塞问题", streaming: false }],
            turnItems: [
              {
                type: "file_change",
                status: "failed",
                fileName: "src/denied.ts",
                runId: runReview1,
              },
            ],
          });
        },
        sendToThread: (args: { readonly threadId: ThreadId; readonly text: string }) =>
          Effect.sync(() => {
            nudges.push({ threadId: args.threadId, text: args.text });
            return { run: { id: runNudge2 } };
          }),
        isProviderInstanceEnabledForProject: () => Effect.succeed(true),
      } as unknown as Threads.ThreadManagementService["Service"]);

      const mockLaunch = Layer.succeed(
        Launch.ThreadLaunchService,
        {} as unknown as Launch.ThreadLaunchService["Service"],
      );
      const mockProjects = Layer.succeed(Projects.ProjectService, {
        getById: () =>
          Effect.succeed({
            _tag: "Some",
            value: { id: projectId, workspaceRoot: "/tmp/ws", title: "TG" },
          }),
      } as unknown as Projects.ProjectService["Service"]);
      const mockSettings = Layer.succeed(Settings.ServerSettingsService, {
        getSettings: Effect.succeed(DEFAULT_SERVER_SETTINGS),
      } as unknown as Settings.ServerSettingsService["Service"]);
      const mockProviders = Layer.succeed(Providers.ProviderRegistry, {
        getProviders: Effect.succeed([]),
      } as unknown as Providers.ProviderRegistry["Service"]);
      const mockEvents = Layer.succeed(Events.EventSinkV2, {
        latestSequence: () => Effect.succeed(0),
        stream: () => Effect.succeed({}),
      } as unknown as Events.EventSinkV2["Service"]);
      const mockAdapters = Layer.succeed(
        ProviderAdapterRegistryV2,
        {} as unknown as ProviderAdapterRegistryV2["Service"],
      );
      const mockKnowledge = Layer.succeed(KnowledgeService, {
        upsert: () => Effect.succeed({ history: [{ id: "kh_rev_1" }] }),
        read: () => Effect.succeed({ content: "发现 1 个阻塞问题：缺少权限校验。" }),
        evaluateTaskGraphForKnowledge: () =>
          Effect.succeed({ evaluated: false, createdOrUpdatedProposals: 0 }),
      } as unknown as KnowledgeService["Service"]);
      const mockSessions = Layer.succeed(
        ProviderSessionManagerV2,
        {} as unknown as ProviderSessionManagerV2["Service"],
      );
      const mockFolders = Layer.succeed(ManagedProjectFolders, {
        namedProjectsRoot: "/tmp/projects",
      } as unknown as ManagedProjectFolders["Service"]);
      const mockOrchestrator = Layer.succeed(OrchestratorV2, {
        restartContinuationPending: () => Effect.succeed(false),
      } as unknown as OrchestratorV2["Service"]);
      const mockGit = Layer.succeed(GitVcsDriver.GitVcsDriver, {} as never);
      const mockConfig = ServerConfig.layerTest("/tmp/ws", "/tmp/base");
      const mockDelivery = Layer.succeed(TaskDeliveryService, {
        submit: (input: { readonly title: string }) =>
          Effect.sync(() => {
            deliveredTitles.push(input.title);
            return { deliveryId: "del_1" };
          }),
      } as unknown as TaskDeliveryService["Service"]);

      const testLayer = taskGraphLayer.pipe(
        Layer.provide(
          Layer.mergeAll(
            mockThreads,
            mockLaunch,
            mockProjects,
            mockSettings,
            mockProviders,
            mockEvents,
            mockAdapters,
            mockKnowledge,
            mockSessions,
            mockFolders,
            mockOrchestrator,
            mockGit,
            mockConfig,
            mockDelivery,
          ),
        ),
        Layer.provideMerge(Sqlite.layerMemory),
        Layer.provide(NodeServices.layer),
        Layer.provide(Layer.merge(FileSystem.layerNoop({}), Path.layer)),
      );

      yield* Effect.gen(function* () {
        const sql = yield* SqlClient.SqlClient;
        const graphs = yield* TaskGraphService;
        const primaryModel = { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" };

        const nudgeThread = ThreadId.make("thread-tg-nudge");
        const nudgeRecord: GraphRecord = {
          projectId,
          threadId: nudgeThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Auto-nudge test",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "n1",
                title: "Node 1",
                task: "Do work",
                role: "general",
                after: [],
                workspace: "shared",
              },
            ],
          },
          attempts: [
            {
              id: "n1",
              attempt: 1,
              state: "running",
              rolePrompt: "Work",
              roleLabel: "通用",
              model: primaryModel,
              mode: "full-access",
              child: childNudge,
              dispatched: true,
              runId: runNudge1,
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${nudgeThread}, ${projectId}, 1, 'active', ${encodeGraph(nudgeRecord)})`;

        // First unreported completion -> auto-nudge in-thread once
        yield* graphs.recover({ projectId, threadId: nudgeThread });
        const afterNudge = yield* graphs.load({ projectId, threadId: nudgeThread });
        assert.equal(afterNudge?.attempts[0]?.state, "running");
        assert.equal(afterNudge?.attempts[0]?.nudgeCount, 1);
        assert.equal(nudges.length, 1);
        assert.include(nudges[0]!.text, "task_graph_report");

        // Second unreported completion -> falls through to needs_report (no infinite loop)
        nudgeCompletedRunCount = 2;
        yield* graphs.recover({ projectId, threadId: nudgeThread });
        const afterSecondMiss = yield* graphs.load({ projectId, threadId: nudgeThread });
        assert.equal(afterSecondMiss?.attempts[0]?.state, "needs_report");
        assert.equal(nudges.length, 1);

        // Read-only role editing a shared workspace file -> blocked with guardrail failure
        const dirtyThread = ThreadId.make("thread-tg-dirty-review");
        const dirtyRecord: GraphRecord = {
          projectId,
          threadId: dirtyThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Read-only role test",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "rev-dirty",
                title: "Review Dirty",
                task: "Review",
                role: "review",
                after: [],
                workspace: "shared",
              },
            ],
          },
          attempts: [
            {
              id: "rev-dirty",
              attempt: 1,
              state: "running",
              rolePrompt: "Review",
              roleLabel: "代码审查",
              model: primaryModel,
              mode: "full-access",
              child: childReviewDirty,
              dispatched: true,
              runId: runReviewDirty1,
              submission: {
                key: "k-dirty",
                summary: "NO_ISSUES",
                runId: runReviewDirty1,
                verdict: "approved",
              },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${dirtyThread}, ${projectId}, 1, 'active', ${encodeGraph(dirtyRecord)})`;
        yield* graphs.recover({ projectId, threadId: dirtyThread });
        const dirtyAfter = yield* graphs.load({ projectId, threadId: dirtyThread });
        assert.equal(dirtyAfter?.attempts[0]?.state, "failed");
        assert.equal(dirtyAfter?.attempts[0]?.failureKind, "guardrail");
        assert.include(dirtyAfter?.attempts[0]?.result ?? "", "src/app.ts");
        assert.include(dirtyAfter?.attempts[0]?.result ?? "", "src/extra.ts");

        // Review node with changes_requested verdict blocks autoSubmitDelivery
        const deliveryThread = ThreadId.make("thread-tg-verdict-gate");
        const deliveryRecord: GraphRecord = {
          projectId,
          threadId: deliveryThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Review delivery gate test",
            model: primaryModel,
            mode: "full-access",
            autoSubmitDelivery: true,
            nodes: [
              {
                id: "rev",
                title: "Code Review",
                task: "Review code",
                role: "review",
                after: [],
                workspace: "shared",
              },
            ],
          },
          attempts: [
            {
              id: "rev",
              attempt: 1,
              state: "running",
              rolePrompt: "Review",
              roleLabel: "代码审查",
              model: primaryModel,
              mode: "full-access",
              child: childReview,
              dispatched: true,
              runId: runReview1,
              submission: {
                key: "k-rev",
                summary: "存在 1 处阻塞问题",
                runId: runReview1,
                verdict: "changes_requested",
              },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${deliveryThread}, ${projectId}, 1, 'active', ${encodeGraph(deliveryRecord)})`;
        yield* sql`INSERT INTO task_graph_children(child_id, thread_id, node_id, attempt) VALUES(${childReview}, ${deliveryThread}, 'rev', 1)`;
        yield* sql`INSERT INTO task_graph_reports(child_id, report_key, run_id, body) VALUES(${childReview}, 'k-rev', ${runReview1}, ${JSON.stringify({ action: "submit", key: "k-rev", summary: "存在 1 处阻塞问题", body: "发现 1 个阻塞问题：缺少权限校验。" })})`;
        yield* graphs.recover({ projectId, threadId: deliveryThread });
        const gatedAfter = yield* graphs.load({ projectId, threadId: deliveryThread });
        assert.equal(gatedAfter?.phase, "completed");
        assert.equal(deliveredTitles.length, 0);
        assert.include(gatedAfter?.attempts[0]?.stage ?? "", "拦截自动交付");
        yield* graphs.recover({ projectId, threadId: deliveryThread });
        const gatedAfterRepeat = yield* graphs.load({ projectId, threadId: deliveryThread });
        assert.equal(gatedAfterRepeat?.revision, gatedAfter?.revision);
      }).pipe(Effect.provide(testLayer));
    }),
);
