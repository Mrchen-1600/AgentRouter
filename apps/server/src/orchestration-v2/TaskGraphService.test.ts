import {
  DEFAULT_SERVER_SETTINGS,
  GraphPlan,
  GraphRecord,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  RunId,
  ThreadId,
  type ServerProvider,
  deriveReviewVerdict,
  graphPlanIssueDetail,
} from "@agentrouter/contracts";
import { assert, it } from "@effect/vitest";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as SqlClient from "effect/sql/SqlClient";
import * as TestClock from "effect/testing/TestClock";
import * as NodeServices from "@effect/platform-node/NodeServices";

import { KnowledgeService } from "../knowledge/KnowledgeService.ts";
import { ServerConfig } from "../config.ts";
import * as Sqlite from "../persistence/Sqlite.ts";
import { ManagedProjectFolders } from "../project/ManagedProjectFolders.ts";
import * as Projects from "../project/ProjectService.ts";
import * as ProviderInstanceRegistry from "../provider/ProviderInstanceRegistry.ts";
import * as Providers from "../provider/ProviderRegistry.ts";
import * as Settings from "../serverSettings.ts";
import { TextGeneration } from "../textGeneration/TextGeneration.ts";
import * as GitVcsDriver from "../vcs/GitVcsDriver.ts";
import * as Events from "./EventSink.ts";
import { OrchestratorV2 } from "./Orchestrator.ts";
import { ProviderAdapterRegistryV2 } from "./ProviderAdapterRegistry.ts";
import { ProviderSessionManagerV2 } from "./ProviderSessionManager.ts";
import * as Launch from "./ThreadLaunchService.ts";
import * as Threads from "./ThreadManagementService.ts";
import { TaskGraphService, layer as taskGraphLayer } from "./TaskGraphService.ts";
import * as VerificationService from "../verification/VerificationService.ts";
import * as ModelRoutingService from "../routing/ModelRoutingService.ts";
import * as ExecutionGuardrails from "./ExecutionGuardrails.ts";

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

  const missingVerifier: GraphPlan = {
    goal: "Gate without verifier",
    model: baseModel,
    mode: "full-access",
    nodes: [
      {
        id: "gate",
        kind: "command_gate",
        title: "Test Gate",
        task: "",
        role: "test",
        after: [],
        workspace: "shared",
      },
    ],
  };
  assert.equal(graphPlanIssueDetail(missingVerifier)?.code, "missing_verifier");

  const invalidGateWorkspace: GraphPlan = {
    goal: "Gate with worktree",
    model: baseModel,
    mode: "full-access",
    nodes: [
      {
        id: "gate",
        kind: "approval_gate",
        title: "Approve",
        task: "",
        role: "review",
        after: [],
        workspace: "worktree",
      },
    ],
  };
  assert.equal(graphPlanIssueDetail(invalidGateWorkspace)?.code, "invalid_gate_workspace");

  const nonAncestorRevision: GraphPlan = {
    goal: "Bad revision target",
    model: baseModel,
    mode: "full-access",
    nodes: [
      { id: "a", title: "A", task: "Do A", role: "implementation", after: [], workspace: "shared" },
      { id: "b", title: "B", task: "Do B", role: "implementation", after: [], workspace: "shared" },
      {
        id: "gate",
        kind: "command_gate",
        title: "Check A",
        task: "",
        role: "test",
        after: ["a"],
        workspace: "shared",
        verifier: { kind: "command", command: "vp test" },
        revision: { targetNodeId: "b", maxRounds: 2 },
      },
    ],
  };
  assert.equal(graphPlanIssueDetail(nonAncestorRevision)?.code, "revision_target_not_ancestor");

  const implRevisionDisallowed: GraphPlan = {
    goal: "Impl cannot declare revision",
    model: baseModel,
    mode: "full-access",
    nodes: [
      { id: "a", title: "A", task: "Do A", role: "implementation", after: [], workspace: "shared" },
      {
        id: "b",
        title: "B",
        task: "Do B",
        role: "implementation",
        after: ["a"],
        workspace: "shared",
        revision: { targetNodeId: "a", maxRounds: 2 },
      },
    ],
  };
  assert.equal(graphPlanIssueDetail(implRevisionDisallowed)?.code, "revision_not_allowed_on_node");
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
      const mockVerification = Layer.succeed(VerificationService.VerificationService, {
        verify: () => Effect.succeed({ status: "passed", summary: "ok", issues: [] }),
      });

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
            mockVerification,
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

it.effect("auto-nudges unreported nodes once and blocks read-only role edits", () =>
  Effect.gen(function* () {
    const nudges: Array<{ readonly threadId: ThreadId; readonly text: string }> = [];
    const childNudge = ThreadId.make("child-nudge-1");
    const childReviewDirty = ThreadId.make("child-review-dirty-1");
    const runNudge1 = RunId.make("run-nudge-1");
    const runNudge2 = RunId.make("run-nudge-2");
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
    const mockVerification = Layer.succeed(VerificationService.VerificationService, {
      verify: () => Effect.succeed({ status: "passed", summary: "ok", issues: [] }),
    });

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
          mockVerification,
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
    }).pipe(Effect.provide(testLayer));
  }),
);

it.effect(
  "runs zero-token command/approval gates, in-node verify-fix loops, and bounded cross-node revisions",
  () =>
    Effect.gen(function* () {
      const launchedPrompts: Array<{ readonly threadId: ThreadId; readonly text: string }> = [];
      const sentMessages: Array<{ readonly threadId: ThreadId; readonly text: string }> = [];
      const knowledgeContents = new Map<string, string>();
      const primaryModel = { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4" };

      let verifyCallCount = 0;
      const verifyResults: Array<{
        readonly status: "passed" | "failed" | "error";
        readonly summary: string;
        readonly issues: ReadonlyArray<{
          readonly severity: "error" | "warning";
          readonly message: string;
          readonly hint?: string;
        }>;
      }> = [];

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
        hasReceipt: () => Effect.succeed(false),
        getThreadRecords: () =>
          Effect.succeed({
            runs: [{ id: RunId.make("run-agent-1"), ordinal: 1, status: "completed" }],
            messages: [{ id: "m1", text: "done", streaming: false }],
            turnItems: [],
          }),
        sendToThread: (args: { readonly threadId: ThreadId; readonly text: string }) =>
          Effect.sync(() => {
            sentMessages.push({ threadId: args.threadId, text: args.text });
            return { run: { id: RunId.make(`run-fix-${sentMessages.length}`) } };
          }),
        isProviderInstanceEnabledForProject: () => Effect.succeed(true),
      } as unknown as Threads.ThreadManagementService["Service"]);

      const mockLaunch = Layer.succeed(Launch.ThreadLaunchService, {
        launch: (args: {
          readonly threadId: ThreadId;
          readonly initialMessage?: { readonly text: string };
        }) =>
          Effect.sync(() => {
            if (args.initialMessage) {
              launchedPrompts.push({ threadId: args.threadId, text: args.initialMessage.text });
            }
            return { thread: { id: args.threadId }, run: { id: RunId.make("run-launched") } };
          }),
      } as unknown as Launch.ThreadLaunchService["Service"]);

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
        ]),
      } as unknown as Providers.ProviderRegistry["Service"]);
      const mockEvents = Layer.succeed(Events.EventSinkV2, {
        latestSequence: () => Effect.succeed(0),
        stream: () => Effect.succeed({}),
      } as unknown as Events.EventSinkV2["Service"]);
      const mockAdapters = Layer.succeed(ProviderAdapterRegistryV2, {
        get: () =>
          Effect.succeed({
            getCapabilities: () => Effect.succeed({ tools: { supportsMcpTools: true } }),
          }),
      } as unknown as ProviderAdapterRegistryV2["Service"]);
      const mockKnowledge = Layer.succeed(KnowledgeService, {
        upsert: (input: { readonly entryId: string; readonly content: string }) =>
          Effect.sync(() => {
            const historyId = `kh_${knowledgeContents.size + 1}`;
            knowledgeContents.set(`${input.entryId}:${historyId}`, input.content);
            return { history: [{ id: historyId }] };
          }),
        read: (input: { readonly entryId: string; readonly historyId: string }) =>
          Effect.sync(() => ({
            content: knowledgeContents.get(`${input.entryId}:${input.historyId}`) ?? "",
          })),
        evaluateTaskGraphForKnowledge: () =>
          Effect.succeed({ evaluated: false, createdOrUpdatedProposals: 0 }),
      } as unknown as KnowledgeService["Service"]);
      const mockSessions = Layer.succeed(
        ProviderSessionManagerV2,
        {} as unknown as ProviderSessionManagerV2["Service"],
      );
      const mockFolders = Layer.succeed(ManagedProjectFolders, {
        isScratchProject: () => Effect.succeed(false),
      } as unknown as ManagedProjectFolders["Service"]);
      const mockOrchestrator = Layer.succeed(OrchestratorV2, {
        restartContinuationPending: () => Effect.succeed(false),
      } as unknown as OrchestratorV2["Service"]);
      const mockGit = Layer.succeed(GitVcsDriver.GitVcsDriver, {} as never);
      const mockConfig = ServerConfig.layerTest("/tmp/ws", "/tmp/base");
      const mockVerification = Layer.succeed(VerificationService.VerificationService, {
        verify: () =>
          Effect.sync(() => {
            const next = verifyResults[verifyCallCount++] ?? {
              status: "passed" as const,
              summary: "ok",
              issues: [],
            };
            return next;
          }),
      });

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
            mockVerification,
          ),
        ),
        Layer.provideMerge(Sqlite.layerMemory),
        Layer.provide(NodeServices.layer),
        Layer.provide(Layer.merge(FileSystem.layerNoop({}), Path.layer)),
      );

      yield* Effect.gen(function* () {
        const sql = yield* SqlClient.SqlClient;
        const graphs = yield* TaskGraphService;

        // 1. Zero-token command_gate -> approval_gate with checklist enforcement
        const gateThread = ThreadId.make("thread-gates");
        const gatePlan: GraphPlan = {
          goal: "Zero-token gate pipeline",
          model: primaryModel,
          mode: "full-access",
          nodes: [
            {
              id: "cmd",
              kind: "command_gate",
              title: "Run tests",
              task: "",
              role: "test",
              after: [],
              workspace: "shared",
              verifier: { kind: "command", command: "vp test" },
            },
            {
              id: "approve",
              kind: "approval_gate",
              title: "Release approval",
              task: "",
              role: "review",
              after: ["cmd"],
              workspace: "shared",
              approvalPrompt: "Confirm release checklist",
              approvalChecklist: ["Tests green", "Changelog updated"],
            },
          ],
        };
        verifyResults.push({ status: "passed", summary: "All 12 tests passed", issues: [] });
        yield* graphs.change({
          projectId,
          threadId: gateThread,
          revision: 0,
          action: { type: "start", plan: gatePlan },
        });
        yield* graphs.awaitPendingGates;

        const waitingApproval = yield* graphs.load({ projectId, threadId: gateThread });
        assert.equal(launchedPrompts.length, 0);
        assert.equal(waitingApproval?.attempts.find((a) => a.id === "cmd")?.state, "completed");
        assert.equal(
          waitingApproval?.attempts.find((a) => a.id === "approve")?.state,
          "waiting_approval",
        );
        assert.equal(waitingApproval?.phase, "blocked");

        // Checklist missing -> approve rejected
        const missingChecklist = yield* graphs
          .change({
            projectId,
            threadId: gateThread,
            revision: waitingApproval!.revision,
            action: { type: "approve", node: "approve", checkedItems: ["Tests green"] },
          })
          .pipe(Effect.flip);
        assert.include(missingChecklist.message, "检查项");

        // All checklist items checked -> graph completes
        const approved = yield* graphs.change({
          projectId,
          threadId: gateThread,
          revision: waitingApproval!.revision,
          action: {
            type: "approve",
            node: "approve",
            note: "LGTM",
            checkedItems: ["Tests green", "Changelog updated"],
          },
        });
        assert.equal(approved.phase, "completed");
        assert.equal(approved.attempts.find((a) => a.id === "approve")?.state, "completed");

        // 2. Cross-node bounded revision loop (command_gate fail -> impl attempt #2, untouched parallel branch, capped by maxRounds)
        const revThread = ThreadId.make("thread-revision");
        const revRecord: GraphRecord = {
          projectId,
          threadId: revThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Bounded cross-node revision",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "impl",
                title: "Implement",
                task: "Build feature",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
              {
                id: "docs",
                title: "Docs",
                task: "Write docs",
                role: "general",
                after: [],
                workspace: "shared",
              },
              {
                id: "test_gate",
                kind: "command_gate",
                title: "Unit test gate",
                task: "",
                role: "test",
                after: ["impl"],
                workspace: "shared",
                verifier: { kind: "command", command: "vp test" },
                revision: { targetNodeId: "impl", maxRounds: 1 },
              },
            ],
          },
          attempts: [
            {
              id: "impl",
              attempt: 1,
              state: "completed",
              rolePrompt: "Build feature",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-impl-1"),
              handoff: { entryId: "ke_1" as never, historyId: "kh_1" as never },
              submission: { key: "k1", summary: "Done v1", runId: RunId.make("r-impl-1") },
            },
            {
              id: "docs",
              attempt: 1,
              state: "completed",
              rolePrompt: "Write docs",
              roleLabel: "通用",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-docs-1"),
              handoff: { entryId: "ke_2" as never, historyId: "kh_2" as never },
              submission: { key: "k2", summary: "Docs done", runId: RunId.make("r-docs-1") },
            },
            {
              id: "test_gate",
              nodeKind: "command_gate",
              attempt: 1,
              state: "pending",
              rolePrompt: "",
              roleLabel: "命令检查",
              model: primaryModel,
              mode: "full-access",
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${revThread}, ${projectId}, 1, 'active', ${encodeGraph(revRecord)})`;
        verifyResults.push({
          status: "failed",
          summary: "1 test failed",
          issues: [{ severity: "error", message: "expected 200 got 500" }],
        });

        yield* graphs.recover({ projectId, threadId: revThread });
        yield* graphs.awaitPendingGates;

        const afterRev = yield* graphs.load({ projectId, threadId: revThread });
        assert.equal(afterRev?.revisionCount, 1);
        assert.equal(afterRev?.attempts.find((a) => a.id === "impl")?.attempt, 2);
        assert.equal(afterRev?.attempts.find((a) => a.id === "test_gate")?.attempt, 2);
        assert.equal(afterRev?.attempts.find((a) => a.id === "test_gate")?.state, "pending");
        assert.equal(afterRev?.attempts.find((a) => a.id === "docs")?.attempt, 1);
        assert.equal(afterRev?.attempts.find((a) => a.id === "docs")?.state, "completed");
        assert.include(launchedPrompts.at(-1)?.text ?? "", "expected 200 got 500");

        // 3. Tier 1 In-node verify-fix loop on agent node
        const selfVerifyThread = ThreadId.make("thread-self-verify");
        const selfChild = ThreadId.make("child-self-1");
        const selfRecord: GraphRecord = {
          projectId,
          threadId: selfVerifyThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "In-node verify fix loop",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "dev",
                title: "Dev with self check",
                task: "Write code",
                role: "implementation",
                after: [],
                workspace: "shared",
                verifier: { kind: "command", command: "vp test" },
                verifyMaxRounds: 2,
              },
            ],
          },
          attempts: [
            {
              id: "dev",
              attempt: 1,
              state: "running",
              rolePrompt: "Write code",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: selfChild,
              dispatched: true,
              runId: RunId.make("run-agent-1"),
              submission: {
                key: "k-self-1",
                summary: "Implemented v1",
                runId: RunId.make("run-agent-1"),
              },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${selfVerifyThread}, ${projectId}, 1, 'active', ${encodeGraph(selfRecord)})`;
        verifyResults.push({
          status: "failed",
          summary: "Type error in index.ts",
          issues: [{ severity: "error", message: "Property foo does not exist", hint: "Add foo" }],
        });

        yield* graphs.recover({ projectId, threadId: selfVerifyThread });
        const duringSelfVerify = yield* graphs.load({ projectId, threadId: selfVerifyThread });
        assert.equal(duringSelfVerify?.attempts[0]?.state, "running");
        assert.equal(duringSelfVerify?.attempts[0]?.verifyingRunId, RunId.make("run-agent-1"));
        yield* graphs.awaitPendingGates;
        const afterSelfFail = yield* graphs.load({ projectId, threadId: selfVerifyThread });
        const devAfterFail = afterSelfFail?.attempts[0];
        assert.equal(devAfterFail?.state, "running");
        assert.equal(devAfterFail?.verifyRound, 1);
        assert.isUndefined(devAfterFail?.verifyingRunId);
        assert.isUndefined(devAfterFail?.submission);
        assert.equal(sentMessages.at(-1)?.threadId, selfChild);
        assert.include(sentMessages.at(-1)?.text ?? "", "Property foo does not exist");

        // 4. Approval gate reject triggers cross-node revision, then stops once maxRounds is reached
        const rejectThread = ThreadId.make("thread-approval-reject");
        const rejectRecord: GraphRecord = {
          projectId,
          threadId: rejectThread,
          revision: 1,
          phase: "blocked",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Approval reject revision",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "impl",
                title: "Implement",
                task: "Build feature",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
              {
                id: "approve",
                kind: "approval_gate",
                title: "Sign off",
                task: "",
                role: "review",
                after: ["impl"],
                workspace: "shared",
                revision: { targetNodeId: "impl", maxRounds: 1 },
              },
            ],
          },
          attempts: [
            {
              id: "impl",
              attempt: 1,
              state: "completed",
              rolePrompt: "Build feature",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-rej-impl-1"),
              handoff: { entryId: "ke_r1" as never, historyId: "kh_r1" as never },
              submission: { key: "kr1", summary: "Done v1", runId: RunId.make("r-rej-1") },
            },
            {
              id: "approve",
              nodeKind: "approval_gate",
              attempt: 1,
              state: "waiting_approval",
              rolePrompt: "",
              roleLabel: "人工审批",
              model: primaryModel,
              mode: "full-access",
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${rejectThread}, ${projectId}, 1, 'blocked', ${encodeGraph(rejectRecord)})`;
        const afterReject = yield* graphs.change({
          projectId,
          threadId: rejectThread,
          revision: 1,
          action: { type: "reject", node: "approve", reason: "Need rate-limit guard" },
        });
        assert.equal(afterReject.revisionCount, 1);
        assert.equal(afterReject.attempts.find((a) => a.id === "impl")?.attempt, 2);
        assert.equal(afterReject.attempts.find((a) => a.id === "approve")?.state, "pending");
        assert.include(launchedPrompts.at(-1)?.text ?? "", "Need rate-limit guard");

        // 5. Review node changes_requested verdict triggers cross-node revision
        const reviewThread = ThreadId.make("thread-review-rev");
        const reviewChild = ThreadId.make("child-rev-node-1");
        const reviewRecord: GraphRecord = {
          projectId,
          threadId: reviewThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Review verdict revision",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "impl",
                title: "Implement",
                task: "Build feature",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
              {
                id: "rev",
                title: "Code review",
                task: "Review changes",
                role: "review",
                after: ["impl"],
                workspace: "shared",
                revision: { targetNodeId: "impl", maxRounds: 2 },
              },
            ],
          },
          attempts: [
            {
              id: "impl",
              attempt: 1,
              state: "completed",
              rolePrompt: "Build feature",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-rev-impl-1"),
              handoff: { entryId: "ke_rv1" as never, historyId: "kh_rv1" as never },
              submission: { key: "krv1", summary: "Done v1", runId: RunId.make("r-rv-1") },
            },
            {
              id: "rev",
              attempt: 1,
              state: "running",
              rolePrompt: "Review changes",
              roleLabel: "代码审查",
              model: primaryModel,
              mode: "full-access",
              child: reviewChild,
              dispatched: true,
              runId: RunId.make("run-agent-1"),
              submission: {
                key: "k-rev-1",
                summary: "Missing null check in parser",
                runId: RunId.make("run-agent-1"),
                verdict: "changes_requested",
              },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${reviewThread}, ${projectId}, 1, 'active', ${encodeGraph(reviewRecord)})`;
        yield* sql`INSERT INTO task_graph_children(child_id, thread_id, node_id, attempt) VALUES(${reviewChild}, ${reviewThread}, 'rev', 1)`;
        yield* sql`INSERT INTO task_graph_reports(child_id, report_key, run_id, body) VALUES(${reviewChild}, 'k-rev-1', 'run-agent-1', ${JSON.stringify({ action: "submit", key: "k-rev-1", summary: "Missing null check in parser", body: "Please guard null input at src/parser.ts:42" })})`;

        yield* graphs.recover({ projectId, threadId: reviewThread });
        const afterReviewRev = yield* graphs.load({ projectId, threadId: reviewThread });
        assert.equal(afterReviewRev?.revisionCount, 1);
        assert.equal(afterReviewRev?.attempts.find((a) => a.id === "impl")?.attempt, 2);
        assert.include(launchedPrompts.at(-1)?.text ?? "", "src/parser.ts:42");

        // 6. Test-role agent node with revision triggers cross-node revision on changes_requested
        const testRevThread = ThreadId.make("thread-test-rev");
        const testChild = ThreadId.make("child-test-rev-1");
        const testRevRecord: GraphRecord = {
          projectId,
          threadId: testRevThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Test verdict revision",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "impl",
                title: "Implement",
                task: "Build feature",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
              {
                id: "qa",
                title: "QA test",
                task: "Run integration tests",
                role: "test",
                after: ["impl"],
                workspace: "shared",
                revision: { targetNodeId: "impl", maxRounds: 2 },
              },
            ],
          },
          attempts: [
            {
              id: "impl",
              attempt: 1,
              state: "completed",
              rolePrompt: "Build feature",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-test-impl-1"),
              handoff: { entryId: "ke_tr1" as never, historyId: "kh_tr1" as never },
              submission: { key: "ktr1", summary: "Done v1", runId: RunId.make("r-tr-1") },
            },
            {
              id: "qa",
              attempt: 1,
              state: "running",
              rolePrompt: "Run integration tests",
              roleLabel: "测试验证",
              model: primaryModel,
              mode: "full-access",
              child: testChild,
              dispatched: true,
              runId: RunId.make("run-agent-1"),
              submission: {
                key: "k-qa-1",
                summary: "Login test failed with 500",
                runId: RunId.make("run-agent-1"),
                verdict: "changes_requested",
              },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${testRevThread}, ${projectId}, 1, 'active', ${encodeGraph(testRevRecord)})`;
        yield* sql`INSERT INTO task_graph_children(child_id, thread_id, node_id, attempt) VALUES(${testChild}, ${testRevThread}, 'qa', 1)`;
        yield* sql`INSERT INTO task_graph_reports(child_id, report_key, run_id, body) VALUES(${testChild}, 'k-qa-1', 'run-agent-1', ${JSON.stringify({ action: "submit", key: "k-qa-1", summary: "Login test failed with 500", body: "POST /login returned 500 on empty email" })})`;

        yield* graphs.recover({ projectId, threadId: testRevThread });
        const afterTestRev = yield* graphs.load({ projectId, threadId: testRevThread });
        assert.equal(afterTestRev?.revisionCount, 1);
        assert.equal(afterTestRev?.attempts.find((a) => a.id === "impl")?.attempt, 2);
        assert.include(launchedPrompts.at(-1)?.text ?? "", "POST /login returned 500");

        // 7. Forked graph revision invalidates sibling descendants of target while keeping independent branches intact
        const forkThread = ThreadId.make("thread-fork-rev");
        const forkRecord: GraphRecord = {
          projectId,
          threadId: forkThread,
          revision: 1,
          phase: "blocked",
          completionRule: "explicit",
          generation: 1,
          applied: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          plan: {
            goal: "Forked revision invalidation",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "impl",
                title: "Implement",
                task: "Build feature",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
              {
                id: "sibling",
                title: "Sibling docs",
                task: "Write docs for impl",
                role: "general",
                after: ["impl"],
                workspace: "shared",
              },
              {
                id: "approve",
                kind: "approval_gate",
                title: "Sign off",
                task: "",
                role: "review",
                after: ["impl"],
                workspace: "shared",
                revision: { targetNodeId: "impl", maxRounds: 2 },
              },
              {
                id: "independent",
                title: "Independent branch",
                task: "Unrelated task",
                role: "general",
                after: [],
                workspace: "shared",
              },
            ],
          },
          attempts: [
            {
              id: "impl",
              attempt: 1,
              state: "completed",
              rolePrompt: "Build feature",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-fork-impl-1"),
              handoff: { entryId: "ke_fi1" as never, historyId: "kh_fi1" as never },
              submission: { key: "kfi1", summary: "Done v1", runId: RunId.make("r-fi-1") },
            },
            {
              id: "sibling",
              attempt: 1,
              state: "completed",
              rolePrompt: "Write docs",
              roleLabel: "通用",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-fork-sib-1"),
              sha: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
              handoff: { entryId: "ke_fs1" as never, historyId: "kh_fs1" as never },
              submission: { key: "kfs1", summary: "Docs v1", runId: RunId.make("r-fs-1") },
            },
            {
              id: "approve",
              nodeKind: "approval_gate",
              attempt: 1,
              state: "waiting_approval",
              rolePrompt: "",
              roleLabel: "人工审批",
              model: primaryModel,
              mode: "full-access",
            },
            {
              id: "independent",
              attempt: 1,
              state: "completed",
              rolePrompt: "Unrelated task",
              roleLabel: "通用",
              model: primaryModel,
              mode: "full-access",
              child: ThreadId.make("child-fork-ind-1"),
              handoff: { entryId: "ke_find1" as never, historyId: "kh_find1" as never },
              submission: { key: "kfind1", summary: "Ind done", runId: RunId.make("r-find-1") },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${forkThread}, ${projectId}, 1, 'blocked', ${encodeGraph(forkRecord)})`;
        const afterForkReject = yield* graphs.change({
          projectId,
          threadId: forkThread,
          revision: 1,
          action: { type: "reject", node: "approve", reason: "Fix API shape" },
        });
        assert.equal(afterForkReject.attempts.find((a) => a.id === "impl")?.attempt, 2);
        // Sibling descendant depending on impl must also be invalidated to attempt 2 pending
        assert.equal(afterForkReject.attempts.find((a) => a.id === "sibling")?.attempt, 2);
        assert.equal(afterForkReject.attempts.find((a) => a.id === "sibling")?.state, "pending");
        // Stale applied SHA from invalidated descendant must be cleared
        assert.isUndefined(afterForkReject.applied);
        // Truly independent branch stays untouched
        assert.equal(afterForkReject.attempts.find((a) => a.id === "independent")?.attempt, 1);
        assert.equal(
          afterForkReject.attempts.find((a) => a.id === "independent")?.state,
          "completed",
        );

        // 8. Resuming a node that failed during in-node verification MUST re-run verifier instead of bypassing it
        const resumeVerifyThread = ThreadId.make("thread-resume-verify");
        const resumeChild = ThreadId.make("child-resume-verify-1");
        const resumeVerifyRecord: GraphRecord = {
          projectId,
          threadId: resumeVerifyThread,
          revision: 1,
          phase: "blocked",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Resume must not bypass verifier",
            model: primaryModel,
            mode: "full-access",
            nodes: [
              {
                id: "dev",
                title: "Dev with verifier",
                task: "Implement feature",
                role: "implementation",
                after: [],
                workspace: "shared",
                verifier: { kind: "command", command: "vp test" },
                verifyMaxRounds: 1,
              },
            ],
          },
          attempts: [
            {
              id: "dev",
              attempt: 1,
              state: "failed",
              failureKind: "verification_failed",
              rolePrompt: "Implement feature",
              roleLabel: "开发",
              model: primaryModel,
              mode: "full-access",
              child: resumeChild,
              dispatched: true,
              runId: RunId.make("run-agent-1"),
              verifyRound: 1,
              submission: {
                key: "k-rv-verify-1",
                summary: "Implemented v1",
                runId: RunId.make("run-agent-1"),
              },
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${resumeVerifyThread}, ${projectId}, 1, 'blocked', ${encodeGraph(resumeVerifyRecord)})`;
        yield* sql`INSERT INTO task_graph_children(child_id, thread_id, node_id, attempt) VALUES(${resumeChild}, ${resumeVerifyThread}, 'dev', 1)`;
        yield* sql`INSERT INTO task_graph_reports(child_id, report_key, run_id, body) VALUES(${resumeChild}, 'k-rv-verify-1', 'run-agent-1', ${JSON.stringify({ action: "submit", key: "k-rv-verify-1", summary: "Implemented v1", body: "Done" })})`;
        verifyResults.push({
          status: "failed",
          summary: "Still failing unit tests",
          issues: [{ severity: "error", message: "AssertionError in auth.test.ts" }],
        });

        const afterResume = yield* graphs.change({
          projectId,
          threadId: resumeVerifyThread,
          revision: 1,
          action: { type: "resume", node: "dev" },
        });
        assert.equal(afterResume.attempts[0]?.state, "running");
        assert.equal(afterResume.attempts[0]?.verifyingRunId, RunId.make("run-agent-1"));
        yield* graphs.awaitPendingGates;
        const afterResumeVerify = yield* graphs.load({ projectId, threadId: resumeVerifyThread });
        // Verifier failed again -> enters fix loop (running, verifyRound 1), MUST NOT be completed!
        assert.equal(afterResumeVerify?.attempts[0]?.state, "running");
        assert.equal(afterResumeVerify?.attempts[0]?.verifyRound, 1);
        assert.include(sentMessages.at(-1)?.text ?? "", "AssertionError in auth.test.ts");
      }).pipe(Effect.provide(testLayer));
    }),
);

it.effect(
  "routes review nodes cross-family and blocks pending nodes when graph budget is exceeded",
  () =>
    Effect.gen(function* () {
      const launchedModels: Array<{ readonly instanceId: string; readonly model: string }> = [];
      let budgetExceeded = false;

      const claudeModel = {
        instanceId: ProviderInstanceId.make("claudeAgent"),
        model: "claude-sonnet-4-5",
      };
      const codexModel = {
        instanceId: ProviderInstanceId.make("codex"),
        model: "gpt-5.4",
      };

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
        interruptThread: () => Effect.void,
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
            instanceId: ProviderInstanceId.make("claudeAgent"),
            driver: "claudeAgent",
            enabled: true,
            installed: true,
            status: "ready",
            availability: "available",
            auth: { status: "authenticated" },
            models: [
              {
                slug: "claude-sonnet-4-5",
                name: "Claude Sonnet 4.5",
                isCustom: false,
                isDefault: true,
                capabilities: null,
              },
            ],
            slashCommands: [],
            skills: [],
            version: null,
            checkedAt: "2026-12-26T00:00:00Z",
          },
          {
            instanceId: ProviderInstanceId.make("codex"),
            driver: "codex",
            enabled: true,
            installed: true,
            status: "ready",
            availability: "available",
            auth: { status: "authenticated" },
            models: [
              {
                slug: "gpt-5.4",
                name: "GPT-5.4",
                isCustom: false,
                isDefault: true,
                capabilities: null,
              },
            ],
            slashCommands: [],
            skills: [],
            version: null,
            checkedAt: "2026-12-26T00:00:00Z",
          },
        ]),
      } as unknown as Providers.ProviderRegistry["Service"]);

      const mockAdapters = Layer.succeed(ProviderAdapterRegistryV2, {
        get: () =>
          Effect.succeed({
            getCapabilities: () => Effect.succeed({ tools: { supportsMcpTools: true } }),
          }),
      } as unknown as ProviderAdapterRegistryV2["Service"]);

      const mockGuardrails = Layer.succeed(ExecutionGuardrails.ExecutionGuardrails, {
        resolveForProject: () => Effect.succeed(DEFAULT_SERVER_SETTINGS.executionGuardrails),
        assertCanDelegateSubagent: () => Effect.void,
        assertCanStartThreadRun: () => Effect.void,
        sweepWallClockTimeouts: Effect.succeed(0),
        assertCanAdvanceGraph: (input) => {
          const spentUsd = budgetExceeded ? 5.25 : 0;
          const limitUsd = input.maxCostUsd ?? null;
          if (limitUsd !== null && spentUsd >= limitUsd) {
            return Effect.fail(
              new ExecutionGuardrails.ExecutionGuardrailExceededError({
                kind: "max_cost_usd",
                limit: limitUsd,
                current: spentUsd,
                threadId: input.threadId,
              }),
            );
          }
          return Effect.succeed({ state: "ok" as const, budget: null });
        },
      });

      const routingLayer = ModelRoutingService.layer.pipe(
        Layer.provide(Layer.mergeAll(mockSettings, mockProviders, mockAdapters)),
      );

      const testLayer = taskGraphLayer.pipe(
        Layer.provide(
          Layer.mergeAll(
            mockThreads,
            mockLaunch,
            mockProjects,
            mockSettings,
            mockProviders,
            Layer.succeed(Events.EventSinkV2, {} as never),
            mockAdapters,
            Layer.succeed(KnowledgeService, {} as never),
            Layer.succeed(ProviderSessionManagerV2, {} as never),
            Layer.succeed(ManagedProjectFolders, {
              isScratchProject: () => Effect.succeed(false),
            } as unknown as ManagedProjectFolders["Service"]),
            Layer.succeed(OrchestratorV2, {} as never),
            Layer.succeed(GitVcsDriver.GitVcsDriver, {} as never),
            Layer.succeed(ServerConfig, { stateDir: "/tmp" } as never),
            Layer.succeed(VerificationService.VerificationService, {
              verify: () => Effect.succeed({ status: "passed", summary: "ok", issues: [] }),
            }),
            mockGuardrails,
            routingLayer,
          ),
        ),
        Layer.provideMerge(Sqlite.layerMemory),
        Layer.provide(NodeServices.layer),
        Layer.provide(Layer.merge(FileSystem.layerNoop({}), Path.layer)),
      );

      yield* Effect.gen(function* () {
        const sql = yield* SqlClient.SqlClient;
        const graphs = yield* TaskGraphService;

        // 1. Upstream impl completed on Claude -> downstream review must auto-route cross-family to Codex.
        const crossFamilyThread = ThreadId.make("thread-cross-family");
        const crossFamilyRecord: GraphRecord = {
          projectId,
          threadId: crossFamilyThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Cross-family review test",
            model: claudeModel,
            mode: "full-access",
            nodes: [
              {
                id: "impl",
                title: "Implement",
                task: "Write code",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
              {
                id: "rev",
                title: "Review",
                task: "Review code",
                role: "review",
                after: ["impl"],
                workspace: "shared",
              },
            ],
          },
          attempts: [
            {
              id: "impl",
              attempt: 1,
              state: "completed",
              rolePrompt: "Write code",
              roleLabel: "开发",
              model: claudeModel,
              mode: "full-access",
              child: ThreadId.make("child-impl-cf"),
              dispatched: true,
              handoff: { entryId: "ke_cf1" as never, historyId: "kh_cf1" as never },
              submission: { key: "kcf1", summary: "Implemented", runId: RunId.make("r-cf-1") },
            },
            {
              id: "rev",
              attempt: 1,
              state: "pending",
              rolePrompt: "Review code",
              roleLabel: "代码审查",
              model: claudeModel,
              mode: "full-access",
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${crossFamilyThread}, ${projectId}, 1, 'active', ${encodeGraph(crossFamilyRecord)})`;
        yield* graphs.recover({ projectId, threadId: crossFamilyThread });
        const afterCrossFamily = yield* graphs.load({ projectId, threadId: crossFamilyThread });
        const reviewAttempt = afterCrossFamily?.attempts.find((a) => a.id === "rev");
        assert.equal(reviewAttempt?.model.instanceId, codexModel.instanceId);
        assert.equal(reviewAttempt?.routingDecision?.strategy, "cross_family_review");
        assert.equal(reviewAttempt?.routingDecision?.constraintSatisfied, true);
        assert.equal(launchedModels.at(-1)?.instanceId, codexModel.instanceId);

        // 2. When graph budget is exceeded, pending node is blocked with failureKind="budget_exceeded" without launching.
        budgetExceeded = true;
        const launchCountBeforeBudget = launchedModels.length;
        const budgetThread = ThreadId.make("thread-budget-stop");
        const budgetRecord: GraphRecord = {
          projectId,
          threadId: budgetThread,
          revision: 1,
          phase: "active",
          completionRule: "explicit",
          generation: 1,
          plan: {
            goal: "Budget gate test",
            model: claudeModel,
            mode: "full-access",
            maxCostUsd: 5,
            nodes: [
              {
                id: "step1",
                title: "Step 1",
                task: "Do work",
                role: "implementation",
                after: [],
                workspace: "shared",
              },
            ],
          },
          attempts: [
            {
              id: "step1",
              attempt: 1,
              state: "pending",
              rolePrompt: "Do work",
              roleLabel: "开发",
              model: claudeModel,
              mode: "full-access",
            },
          ],
        };
        yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${budgetThread}, ${projectId}, 1, 'active', ${encodeGraph(budgetRecord)})`;
        yield* graphs.recover({ projectId, threadId: budgetThread });
        const afterBudget = yield* graphs.load({ projectId, threadId: budgetThread });
        const blockedAttempt = afterBudget?.attempts.find((a) => a.id === "step1");
        assert.equal(blockedAttempt?.state, "failed");
        assert.equal(blockedAttempt?.failureKind, "budget_exceeded");
        assert.equal(afterBudget?.phase, "blocked");
        assert.equal(launchedModels.length, launchCountBeforeBudget);

        // 3. Raising budget below spent amount ($5.10 < $5.25) is rejected cleanly before mutating node state.
        const stillTooLow = yield* Effect.flip(
          graphs.change({
            projectId,
            threadId: budgetThread,
            revision: afterBudget!.revision,
            action: {
              type: "update_budget",
              maxCostUsd: 5.1,
              maxTotalTokens: null,
              resumeBlockedNodes: true,
            },
          }),
        );
        assert.equal(stillTooLow.code, "GRAPH_GUARDRAIL_EXCEEDED");

        // 4. Raising budget above spent amount ($10 > $5.25) updates the plan, resumes the blocked node, and launches it.
        const resumedGraph = yield* graphs.change({
          projectId,
          threadId: budgetThread,
          revision: afterBudget!.revision,
          action: {
            type: "update_budget",
            maxCostUsd: 10,
            maxTotalTokens: null,
            resumeBlockedNodes: true,
          },
        });
        assert.equal(resumedGraph.plan.maxCostUsd, 10);
        assert.equal(resumedGraph.phase, "active");
        const resumedAttempt = resumedGraph.attempts.find((a) => a.id === "step1");
        assert.equal(resumedAttempt?.state, "starting");
        assert.equal(resumedAttempt?.failureKind, undefined);
        assert.equal(launchedModels.length, launchCountBeforeBudget + 1);
      }).pipe(Effect.provide(testLayer));
    }),
);

it.effect(
  "generateDraft refreshes stale quota limits and excludes quota-exhausted models before prompting AI",
  () =>
    Effect.gen(function* () {
      const nowMs = Date.parse("2026-12-26T13:00:00.000Z");
      yield* TestClock.setTime(nowMs);
      const agyId = ProviderInstanceId.make("antigravity");
      const codexId = ProviderInstanceId.make("codex");
      const promptsSeen: string[] = [];

      const agySnapshot: ServerProvider = {
        instanceId: agyId,
        driver: ProviderDriverKind.make("antigravity"),
        displayName: "Antigravity",
        enabled: true,
        installed: true,
        status: "ready",
        availability: "available",
        auth: { status: "authenticated" },
        models: [
          { slug: "gemini-neon", name: "Gemini Neon", isCustom: false, capabilities: null },
          {
            slug: "claude-sonnet-5-5",
            name: "Claude Sonnet 5.5",
            isCustom: false,
            capabilities: null,
          },
          {
            slug: "claude-opus-5-5",
            name: "Claude Opus 5.5",
            isCustom: false,
            capabilities: null,
          },
        ],
        usageLimits: {
          checkedAt: "2026-12-26T12:59:30.000Z",
          windows: [
            {
              id: "gemini-5h",
              kind: "session",
              label: "Gemini · 5-hour",
              usedPercent: 36,
              resetsAt: "2026-12-26T13:38:00.000Z",
            },
            {
              id: "3p-weekly",
              kind: "weekly",
              label: "Claude & GPT (shared) · Weekly",
              usedPercent: 100,
              resetsAt: "2026-12-27T05:23:00.000Z",
            },
            {
              id: "3p-5h",
              kind: "session",
              label: "Claude & GPT (shared) · 5-hour",
              usedPercent: 0,
            },
          ],
        },
        slashCommands: [],
        skills: [],
        version: null,
        checkedAt: "2026-12-26T12:59:30.000Z",
      };

      const staleCodex: ServerProvider = {
        instanceId: codexId,
        driver: ProviderDriverKind.make("codex"),
        displayName: "Codex",
        enabled: true,
        installed: true,
        status: "ready",
        availability: "available",
        auth: { status: "authenticated" },
        models: [{ slug: "gpt-5.4", name: "GPT-5.4", isCustom: false, capabilities: null }],
        usageLimits: {
          checkedAt: "2026-12-26T12:00:00.000Z",
          windows: [{ id: "primary", kind: "session", label: "Session", usedPercent: 20 }],
        },
        slashCommands: [],
        skills: [],
        version: null,
        checkedAt: "2026-12-26T12:00:00.000Z",
      };

      const providersRef = yield* Ref.make<ReadonlyArray<ServerProvider>>([
        agySnapshot,
        staleCodex,
      ]);
      const codexSnapshotRef = yield* Ref.make(staleCodex);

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
        isProviderInstanceEnabledForProject: () => Effect.succeed(true),
      } as unknown as Threads.ThreadManagementService["Service"]);

      const mockProjects = Layer.succeed(Projects.ProjectService, {
        getById: () => Effect.succeedSome({ id: projectId, title: "demo", workspaceRoot: "/tmp" }),
      } as unknown as Projects.ProjectService["Service"]);

      const mockSettings = Layer.succeed(Settings.ServerSettingsService, {
        getSettings: Effect.succeed(DEFAULT_SERVER_SETTINGS),
      } as unknown as Settings.ServerSettingsService["Service"]);

      const mockProviders = Layer.succeed(Providers.ProviderRegistry, {
        getProviders: Ref.get(providersRef),
      } as unknown as Providers.ProviderRegistry["Service"]);

      const mockInstances = Layer.succeed(ProviderInstanceRegistry.ProviderInstanceRegistry, {
        getInstance: (id: ProviderInstanceId) =>
          Effect.succeed(
            id === codexId
              ? ({
                  instanceId: codexId,
                  driverKind: ProviderDriverKind.make("codex"),
                  snapshot: {
                    getSnapshot: Ref.get(codexSnapshotRef),
                    refreshUsage: Ref.update(codexSnapshotRef, (current) => ({
                      ...current,
                      usageLimits: {
                        checkedAt: "2026-12-26T13:00:00.000Z",
                        windows: [
                          {
                            id: "primary",
                            kind: "session" as const,
                            label: "Session",
                            usedPercent: 100,
                            resetsAt: "2026-12-26T16:00:00.000Z",
                          },
                        ],
                      },
                    })),
                  },
                } as never)
              : undefined,
          ),
      } as unknown as ProviderInstanceRegistry.ProviderInstanceRegistry["Service"]);

      const mockAdapters = Layer.succeed(ProviderAdapterRegistryV2, {
        get: () =>
          Effect.succeed({
            getCapabilities: () => Effect.succeed({ tools: { supportsMcpTools: true } }),
          }),
      } as unknown as ProviderAdapterRegistryV2["Service"]);

      const mockTextGeneration = Layer.succeed(TextGeneration, {
        generateTaskGraphDraft: (input: { readonly prompt: string }) =>
          Effect.sync(() => {
            promptsSeen.push(input.prompt);
            return {
              goal: "分析前后端架构",
              projectContext: "demo",
              nodes: [
                {
                  id: "backend",
                  title: "后端分析",
                  task: "分析后端",
                  role: "research",
                  after: [],
                  workspace: "shared" as const,
                  modelInstanceId: agyId,
                  modelSlug: "claude-opus-5-5",
                },
                {
                  id: "frontend",
                  title: "前端分析",
                  task: "分析前端",
                  role: "research",
                  after: [],
                  workspace: "shared" as const,
                  modelInstanceId: agyId,
                  modelSlug: "gemini-neon",
                },
              ],
            };
          }),
      } as unknown as TextGeneration["Service"]);

      const testLayer = taskGraphLayer.pipe(
        Layer.provide(
          Layer.mergeAll(
            mockThreads,
            Layer.succeed(Launch.ThreadLaunchService, {} as never),
            mockProjects,
            mockSettings,
            mockProviders,
            mockInstances,
            Layer.succeed(Events.EventSinkV2, {} as never),
            mockAdapters,
            Layer.succeed(KnowledgeService, {} as never),
            Layer.succeed(ProviderSessionManagerV2, {} as never),
            Layer.succeed(ManagedProjectFolders, {
              isScratchProject: () => Effect.succeed(false),
            } as unknown as ManagedProjectFolders["Service"]),
            Layer.succeed(OrchestratorV2, {} as never),
            Layer.succeed(GitVcsDriver.GitVcsDriver, {} as never),
            Layer.succeed(ServerConfig, { stateDir: "/tmp" } as never),
            Layer.succeed(VerificationService.VerificationService, {
              verify: () => Effect.succeed({ status: "passed", summary: "ok", issues: [] }),
            }),
            mockTextGeneration,
          ),
        ),
        Layer.provideMerge(Sqlite.layerMemory),
        Layer.provide(NodeServices.layer),
        Layer.provide(Layer.merge(FileSystem.layerNoop({}), Path.layer)),
      );

      yield* Effect.gen(function* () {
        const graphs = yield* TaskGraphService;
        const plan = yield* graphs.generateDraft({
          projectId,
          threadId,
          prompt: "分析项目架构",
          model: { instanceId: agyId, model: "gemini-neon" },
          mode: "full-access",
        });

        assert.equal(promptsSeen.length, 1);
        assert.include(promptsSeen[0]!, "gemini-neon");
        assert.notInclude(promptsSeen[0]!, "claude-sonnet-5-5");
        assert.notInclude(promptsSeen[0]!, "claude-opus-5-5");
        assert.notInclude(promptsSeen[0]!, "gpt-5.4");
        assert.deepEqual(plan.model, { instanceId: agyId, model: "gemini-neon" });
        // Hallucinated exhausted model must be stripped so the node inherits healthy Gemini Neon.
        assert.isUndefined(plan.nodes[0]?.model);
        assert.deepEqual(plan.nodes[1]?.model, { instanceId: agyId, model: "gemini-neon" });

        // Explicitly choosing an exhausted planner model fails clearly.
        const exhaustedPlanner = yield* Effect.flip(
          graphs.generateDraft({
            projectId,
            threadId,
            prompt: "分析项目架构",
            model: { instanceId: agyId, model: "claude-opus-5-5" },
            mode: "full-access",
          }),
        );
        assert.include(exhaustedPlanner.message, "额度已用尽");

        // When every eligible model is exhausted, draft generation fails instead of proposing exhausted models.
        yield* Ref.set(providersRef, [
          {
            ...agySnapshot,
            usageLimits: {
              checkedAt: "2026-12-26T12:59:30.000Z",
              windows: [
                {
                  id: "gemini-5h",
                  kind: "session",
                  label: "Gemini · 5-hour",
                  usedPercent: 100,
                  resetsAt: "2026-12-26T13:38:00.000Z",
                },
                {
                  id: "3p-weekly",
                  kind: "weekly",
                  label: "Claude & GPT (shared) · Weekly",
                  usedPercent: 100,
                  resetsAt: "2026-12-27T05:23:00.000Z",
                },
              ],
            },
          },
          staleCodex,
        ]);
        const allExhausted = yield* Effect.flip(
          graphs.generateDraft({
            projectId,
            threadId,
            prompt: "分析项目架构",
            model: { instanceId: agyId, model: "gemini-neon" },
            mode: "full-access",
          }),
        );
        assert.include(allExhausted.message, "额度已用尽");
      }).pipe(Effect.provide(testLayer));
    }),
);
