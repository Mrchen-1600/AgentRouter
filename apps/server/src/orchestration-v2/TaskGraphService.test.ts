import {
  DEFAULT_SERVER_SETTINGS,
  GraphPlan,
  GraphRecord,
  ProjectId,
  ProviderInstanceId,
  RunId,
  ThreadId,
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
