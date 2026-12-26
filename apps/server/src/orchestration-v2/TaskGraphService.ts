// @effect-diagnostics nodeBuiltinImport:off -- Task graph digest keys hash small inputs synchronously.
import * as NodeCrypto from "node:crypto";
import {
  CommandId,
  DEFAULT_GRAPH_RETRY_ON,
  DEFAULT_SERVER_SETTINGS,
  GraphError,
  type GraphErrorCode,
  type GraphNodeFailureKind,
  type GraphPlanIssueCode,
  type GraphRevisionTrigger,
  GraphReportInput,
  KnowledgeEntryId,
  KnowledgeHistoryId,
  deriveReviewVerdict,
  graphNodeKind,
  graphPlanIssueDetail,
  graphReportInstructions,
  inferModelFamily,
  type ModelFamily,
  type RoutingDecision,
  type RunId,
  type ServerProvider,
  GraphRecord,
  MessageId,
  ThreadId,
  graphPlanIssue,
  renderAgentRole,
  type ProjectSettingsOverrides,
  type GraphAddress,
  type GraphApply,
  GraphAttempt,
  GraphChange,
  type GraphDiffInput,
  type GraphGenerateDraftInput,
  type GraphResultFileInput,
  type GraphNode,
  type GraphPlan,
  type ModelSelection,
  type RuntimeMode,
} from "@agentrouter/contracts";
import { rolePromptDigest } from "@agentrouter/shared/rolePromptDigest";
import {
  graphResultReferences,
  isGraphResultFilePath,
} from "@agentrouter/shared/graphResultReferences";
import { exhaustedUsageWindow } from "@agentrouter/shared/usageLimits";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as DateTime from "effect/DateTime";
import * as Fiber from "effect/Fiber";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as PubSub from "effect/PubSub";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as SqlClient from "effect/sql/SqlClient";
import {
  delegationConstraints,
  requireAgentRole,
  resolveRoleMode,
  runtimeModeRank,
} from "../mcp/delegatedTaskModes.ts";
import * as Projects from "../project/ProjectService.ts";
import { ManagedProjectFolders } from "../project/ManagedProjectFolders.ts";
import * as ProviderInstanceRegistry from "../provider/ProviderInstanceRegistry.ts";
import * as Providers from "../provider/ProviderRegistry.ts";
import * as Settings from "../serverSettings.ts";
import { forkParked } from "../serverActivation.ts";
import { withWorkspaceLease } from "../workspace/workspaceLease.ts";
import * as Events from "./EventSink.ts";
import { OrchestratorV2 } from "./Orchestrator.ts";
import * as Launch from "./ThreadLaunchService.ts";
import { ProviderAdapterRegistryV2 } from "./ProviderAdapterRegistry.ts";
import * as Threads from "./ThreadManagementService.ts";
import { makeGraphGit } from "./taskGraphGit.ts";
import { extractCompletedTurnItemFilePaths } from "./turnItemFiles.ts";
import { KnowledgeService } from "../knowledge/KnowledgeService.ts";
import * as CustomAutomationService from "../automation/CustomAutomationService.ts";
import * as OutboundNotificationService from "../notifications/OutboundNotificationService.ts";
import * as Scheduler from "../scheduling/Scheduler.ts";
import * as ModelRoutingService from "../routing/ModelRoutingService.ts";
import { ProviderSessionManagerV2 } from "./ProviderSessionManager.ts";
import * as ExecutionGuardrails from "./ExecutionGuardrails.ts";
import type { McpThreadCaller } from "../mcp/McpInvocationContext.ts";
import { TextGeneration } from "../textGeneration/TextGeneration.ts";
import * as VerificationService from "../verification/VerificationService.ts";
import {
  availableGraphRoles,
  buildTaskGraphDraftPrompt,
  collectProjectSnapshot,
  normalizeGeneratedTaskGraphPlan,
  type AvailablePlannerModel,
} from "./taskGraphDraftPlanner.ts";
import {
  buildCrossNodeRevisionFeedbackPrompt,
  buildInNodeVerifyFeedbackPrompt,
  evaluateCrossNodeRevision,
  formatApprovalHandoffMarkdown,
  formatVerificationFailureSummary,
  formatVerificationReportMarkdown,
} from "./taskGraphRevision.ts";

const fail = (message: string, code?: GraphErrorCode) =>
  new GraphError({ message, ...(code === undefined ? {} : { code }) });
const storageError = () =>
  new GraphError({ reason: "storage", code: "GRAPH_STORAGE", message: "无法读写任务图记录。" });
const planIssueErrorCode = (code: GraphPlanIssueCode): GraphErrorCode => {
  switch (code) {
    case "cycle":
      return "GRAPH_CYCLE";
    case "duplicate_node_id":
      return "GRAPH_DUPLICATE_NODE";
    default:
      return "GRAPH_PLAN_INVALID";
  }
};
const classifyFailureKind = (input: {
  readonly state: GraphAttempt["state"];
  readonly failureClass?: string | null;
  readonly interruptReason?: string | null;
}): GraphNodeFailureKind => {
  if (input.state === "needs_report") return "needs_report";
  if (input.state === "conflict") return "workspace_conflict";
  if (input.state === "handoff_failed") return "handoff_failed";
  if (input.failureClass === "usage_limit") return "usage_limit";
  const reason = input.interruptReason ?? "";
  if (
    reason.includes(ExecutionGuardrails.GUARDRAIL_TIMEOUT_REASON) ||
    reason.includes("timeout") ||
    reason.includes("超时")
  ) {
    return "timeout";
  }
  if (reason.includes("guardrail") || reason.includes("护栏")) return "guardrail";
  if (input.failureClass === "provider_error" || input.failureClass === "transport_error") {
    return "provider_error";
  }
  return "agent_failed";
};
const shouldAutoRetry = (
  node: GraphNode,
  attempt: GraphAttempt,
  failureKind: GraphNodeFailureKind,
): boolean => {
  const maxAttempts = node.policy?.maxAttempts ?? 1;
  if (attempt.attempt >= maxAttempts) return false;
  const retryOn = node.policy?.retryOn ?? DEFAULT_GRAPH_RETRY_ON;
  return retryOn.includes(failureKind);
};
const retryDelaySeconds = (node: GraphNode, attemptNumber: number): number => {
  const base = node.policy?.backoffSeconds ?? 30;
  return Math.min(600, base * 2 ** Math.max(0, attemptNumber - 1));
};
const markSkippedDependents = (
  g: GraphRecord,
  failedNodeId: string,
  nowIso: string,
): GraphRecord => {
  const skippedIds = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const candidate of g.plan.nodes) {
      if (skippedIds.has(candidate.id)) continue;
      if (
        candidate.after.includes(failedNodeId) ||
        candidate.after.some((parentId) => skippedIds.has(parentId))
      ) {
        skippedIds.add(candidate.id);
        changed = true;
      }
    }
  }
  let next = g;
  for (const attempt of next.attempts) {
    if (!skippedIds.has(attempt.id) || attempt.state !== "pending") continue;
    next = setNode(next, {
      ...attempt,
      state: "skipped",
      stage: "前置节点失败，已自动跳过",
      completedAt: nowIso,
    });
  }
  return next;
};
const resetSkippedDependents = (g: GraphRecord, rootNodeId: string): GraphRecord => {
  const dependentIds = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const candidate of g.plan.nodes) {
      if (dependentIds.has(candidate.id)) continue;
      if (
        candidate.after.includes(rootNodeId) ||
        candidate.after.some((parentId) => dependentIds.has(parentId))
      ) {
        dependentIds.add(candidate.id);
        changed = true;
      }
    }
  }
  let next = g;
  for (const attempt of next.attempts) {
    if (!dependentIds.has(attempt.id) || attempt.state !== "skipped") continue;
    const { completedAt: _c, stage: _s, ...rest } = attempt;
    next = setNode(next, { ...rest, state: "pending" });
  }
  return next;
};
const NODE_TIMEOUT_REASON = "任务图节点运行超时，已自动中断（timeout）。";
const AUTHOR_ROLES = new Set(["implementation", "frontend", "backend", "debugger"]);

function collectUpstreamAuthorFamilies(
  plan: GraphPlan,
  attempts: readonly GraphAttempt[],
  node: GraphNode,
  providerList: readonly ServerProvider[],
): readonly ModelFamily[] {
  const nodeById = new Map(plan.nodes.map((candidate) => [candidate.id, candidate]));
  const attemptById = new Map(attempts.map((attempt) => [attempt.id, attempt]));
  const providerById = new Map(providerList.map((provider) => [provider.instanceId, provider]));
  const families = new Set<ModelFamily>();
  const visited = new Set<string>();
  const stack = [...node.after];
  while (stack.length > 0) {
    const ancestorId = stack.pop()!;
    if (visited.has(ancestorId)) continue;
    visited.add(ancestorId);
    const ancestorNode = nodeById.get(ancestorId);
    if (!ancestorNode) continue;
    const ancestorAttempt = attemptById.get(ancestorId);
    const isAuthor =
      graphNodeKind(ancestorNode) === "agent" &&
      (ancestorNode.workspace !== "shared" || AUTHOR_ROLES.has(ancestorNode.role));
    if (isAuthor && ancestorAttempt) {
      const family =
        ancestorAttempt.routingDecision?.family ??
        inferModelFamily({
          model: ancestorAttempt.model.model,
          driver: providerById.get(ancestorAttempt.model.instanceId)?.driver ?? null,
        });
      if (family !== "other") families.add(family);
    }
    for (const parentId of ancestorNode.after) stack.push(parentId);
  }
  return [...families];
}
const decode = Schema.decodeUnknownEffect(Schema.fromJsonString(GraphRecord));
const encode = Schema.encodeEffect(Schema.fromJsonString(GraphRecord));
const encodeChange = Schema.encodeEffect(Schema.fromJsonString(GraphChange));
const encodeAttempt = Schema.encodeEffect(Schema.fromJsonString(GraphAttempt));
const decodeAttempt = Schema.decodeEffect(Schema.fromJsonString(GraphAttempt));
const reportJson = Schema.fromJsonString(GraphReportInput);
const decodeReport = Schema.decodeEffect(reportJson);
const encodeReport = Schema.encodeEffect(reportJson);
const decodeProject = Schema.decodeEffect(GraphRecord.fields.projectId);
const keyed = (g: GraphAddress, n: GraphAttempt) =>
  hash(JSON.stringify([g.projectId, g.threadId, n.id, n.attempt]));
const ref = (g: GraphAddress) => `task-graph:${hash(JSON.stringify([g.projectId, g.threadId]))}`;
const setNode = (g: GraphRecord, next: GraphAttempt): GraphRecord => ({
  ...g,
  attempts: g.attempts.map((n) => (n.id === next.id ? next : n)),
  activity: [
    ...(g.activity ?? []).slice(-95),
    {
      revision: g.revision + 1,
      node: next.id,
      attempt: next.attempt,
      state: next.state,
      detail: next.stage ?? "",
    },
  ],
});
const isReady = (g: GraphRecord, n: GraphNode) =>
  g.completionRule === "explicit" &&
  n.after.every((id) => {
    const attempt = g.attempts.find((a) => a.id === id);
    if (!attempt) return false;
    if (attempt.state === "completed" && attempt.handoff) return true;
    const parentNode = g.plan.nodes.find((candidate) => candidate.id === id);
    return (
      n.workspace === "shared" &&
      parentNode?.policy?.onExhausted === "continue" &&
      ["failed", "interrupted"].includes(attempt.state) &&
      attempt.nextRetryAt === undefined
    );
  });
const hash = (value: string) => NodeCrypto.createHash("sha256").update(value).digest("hex");

const POST_SUBMIT_SETTLE_DELAY = "20 seconds";
const DRAFT_QUOTA_STALE_MS = 60_000;
const DRAFT_QUOTA_REFRESH_TIMEOUT = "5 seconds";
const GRAPH_NEEDS_REPORT_NUDGE_INSTRUCTIONS =
  "本轮已结束但尚未调用 task_graph_report。如果任务已完成，请直接调用 task_graph_report（action=submit，填写 summary、body、evidence）提交成果；如需操作人补充信息，请调用 task_graph_report（action=ask，填写 body）。不要重复已经完成的工作。";
const GRAPH_RESUME_INSTRUCTIONS =
  "上一轮任务中断，现在从当前检查点继续执行。请基于已有对话进度以及当前工作区/worktree 中已保留的改动继续完成剩余工作，不要从头重复已完成部分。全部完成后调用 task_graph_report（action=submit）提交最终成果；如需操作人补充信息请调用 task_graph_report（action=ask）。";

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient,
    threads = yield* Threads.ThreadManagementService,
    launches = yield* Launch.ThreadLaunchService,
    events = yield* Events.EventSinkV2,
    projects = yield* Projects.ProjectService,
    settings = yield* Settings.ServerSettingsService,
    providers = yield* Providers.ProviderRegistry,
    git = yield* makeGraphGit;
  const changes = yield* PubSub.unbounded<ThreadId>();
  const adapters = yield* ProviderAdapterRegistryV2;
  const knowledge = yield* KnowledgeService;
  const sessions = yield* ProviderSessionManagerV2;
  const verification = yield* VerificationService.VerificationService;
  const postSubmitTimers = new Set<string>();
  const activeGateFibers = new Map<string, Fiber.Fiber<void, never>>();
  const commandGateKey = (threadId: ThreadId, nodeId: string, attempt: number) =>
    `gate:${threadId}:${nodeId}:${attempt}`;
  const agentVerifyKey = (threadId: ThreadId, nodeId: string, attempt: number, runId: RunId) =>
    `verify:${threadId}:${nodeId}:${attempt}:${runId}`;
  // Synchronize fiber start via a Deferred so the map entry is always registered before ensuring(delete) can run.
  const registerGateFiber = Effect.fnUntraced(function* (
    gateKey: string,
    work: Effect.Effect<void>,
  ) {
    if (activeGateFibers.has(gateKey)) return;
    const started = yield* Deferred.make<void>();
    const fiber = yield* Deferred.await(started).pipe(
      Effect.andThen(work),
      Effect.ensuring(Effect.sync(() => activeGateFibers.delete(gateKey))),
      Effect.forkIn(scope),
    );
    activeGateFibers.set(gateKey, fiber);
    yield* Deferred.succeed(started, undefined);
  });
  const interruptGateFiber = Effect.fnUntraced(function* (gateKey: string) {
    const runningFiber = activeGateFibers.get(gateKey);
    if (!runningFiber) return;
    activeGateFibers.delete(gateKey);
    yield* Fiber.interrupt(runningFiber).pipe(Effect.forkIn(scope), Effect.asVoid);
  });
  const folders = yield* ManagedProjectFolders;
  const fs = yield* FileSystem.FileSystem;
  const pathService = yield* Path.Path;
  const textGeneration = yield* Effect.serviceOption(TextGeneration);
  const providerInstances = yield* Effect.serviceOption(
    ProviderInstanceRegistry.ProviderInstanceRegistry,
  );
  const scheduler = yield* Effect.serviceOption(Scheduler.Scheduler);
  const customAutomations = yield* Effect.serviceOption(
    CustomAutomationService.CustomAutomationService,
  );
  const outboundNotifications = yield* Effect.serviceOption(
    OutboundNotificationService.OutboundNotificationService,
  );
  const executionGuardrails = yield* Effect.serviceOption(ExecutionGuardrails.ExecutionGuardrails);
  const modelRouting = yield* Effect.serviceOption(ModelRoutingService.ModelRoutingService);
  const orchestrator = yield* OrchestratorV2,
    scope = yield* Effect.scope;
  const resuming = new Set<string>();
  const load = Effect.fn("TaskGraph.load")(function* (a: GraphAddress) {
    const [row] = yield* sql<{
      body: string;
    }>`SELECT body FROM task_graphs WHERE thread_id=${a.threadId} AND project_id=${a.projectId}`;
    return row ? yield* decode(row.body) : null;
  }, Effect.mapError(storageError));
  const owner = Effect.fn("TaskGraph.owner")(function* (child: ThreadId) {
    const [row] = yield* sql<{
      thread_id: string;
      project_id: string;
      prior_json: string | null;
    }>`SELECT c.thread_id,g.project_id,c.prior_json FROM task_graph_children c JOIN task_graphs g ON g.thread_id=c.thread_id WHERE c.child_id=${child}`;
    if (!row) return null;
    return {
      address: {
        threadId: ThreadId.make(row.thread_id),
        projectId: yield* decodeProject(row.project_id),
      },
      prior: row.prior_json ? yield* decodeAttempt(row.prior_json) : null,
    };
  }, Effect.mapError(storageError));
  const writeRecord = Effect.fn("TaskGraph.writeRecord")(function* (
    g: GraphRecord,
    previous?: GraphAttempt | readonly GraphAttempt[],
  ) {
    const now = DateTime.formatIso(yield* DateTime.now);
    const next = {
      ...g,
      revision: g.revision + 1,
      ...(g.activity ? { activity: g.activity.map((a) => (a.at ? a : { ...a, at: now })) } : {}),
    };
    const body = yield* encode(next).pipe(Effect.mapError(storageError));
    const rows =
      yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${g.threadId},${g.projectId},${next.revision},${g.phase},${body}) ON CONFLICT(thread_id) DO UPDATE SET revision=excluded.revision,phase=excluded.phase,body=excluded.body WHERE project_id=excluded.project_id AND revision=${g.revision} RETURNING revision`.pipe(
        Effect.mapError(storageError),
      );
    if (!rows.length) return yield* fail("任务图已更新，请重新打开。");
    for (const n of g.attempts)
      if (n.child && n.state === "starting")
        yield* sql`INSERT OR IGNORE INTO task_graph_children(child_id,thread_id,node_id,attempt) VALUES(${n.child},${g.threadId},${n.id},${n.attempt})`.pipe(
          Effect.mapError(storageError),
        );
    const archived = previous === undefined ? [] : Array.isArray(previous) ? previous : [previous];
    for (const prev of archived) {
      if (prev.child) {
        yield* sql`UPDATE task_graph_children SET prior_json=${yield* encodeAttempt(prev).pipe(Effect.mapError(storageError))} WHERE child_id=${prev.child}`.pipe(
          Effect.mapError(storageError),
        );
      }
    }
    return next;
  });
  const put = Effect.fn("TaskGraph.put")(function* (
    g: GraphRecord,
    previous?: GraphAttempt | readonly GraphAttempt[],
  ) {
    const next = yield* sql
      .withTransaction(writeRecord(g, previous))
      .pipe(Effect.mapError((e) => (e._tag === "GraphError" ? e : storageError())));
    yield* PubSub.publish(changes, g.threadId);
    return next;
  });
  const rootContext = Effect.fn("TaskGraph.rootContext")(function* (a: GraphAddress) {
    const parent = yield* threads.getThreadShell(a.threadId).pipe(Effect.mapError(storageError));
    if (parent && (parent.projectId !== a.projectId || parent.deletedAt || parent.archivedAt))
      return yield* fail("父线程不可用，或已移至其他项目。");
    const project = Option.getOrUndefined(
      yield* projects.getById(a.projectId).pipe(Effect.mapError(storageError)),
    );
    if (!project) return yield* fail("项目不存在。");
    return {
      parent,
      root: parent?.worktreePath ?? project.workspaceRoot,
      projectRoot: project.workspaceRoot,
    };
  });
  type GraphBudgetCheckResult =
    | { readonly ok: true; readonly warning: boolean }
    | { readonly ok: false; readonly message: string };

  const checkGraphBudget = Effect.fnUntraced(function* (
    g: GraphRecord,
  ): Effect.fn.Return<GraphBudgetCheckResult> {
    if (Option.isNone(executionGuardrails)) {
      return { ok: true as const, warning: false };
    }
    return yield* executionGuardrails.value
      .assertCanAdvanceGraph({
        projectId: g.projectId,
        threadId: g.threadId,
        maxCostUsd: g.plan.maxCostUsd ?? null,
        maxTotalTokens: g.plan.maxTotalTokens ?? null,
        softAlertPercent: g.plan.budgetSoftAlertPercent ?? null,
      })
      .pipe(
        Effect.map((result) => ({ ok: true as const, warning: result.state === "warning" })),
        Effect.catch((error) => Effect.succeed({ ok: false as const, message: error.message })),
      );
  });

  const resolve = Effect.fn("TaskGraph.resolve")(function* (
    a: GraphAddress,
    node: GraphNode,
    plan: GraphPlan,
    ceiling: RuntimeMode,
    frozen?: GraphAttempt,
    project?: ProjectSettingsOverrides,
    existingAttempts?: readonly GraphAttempt[],
  ): Effect.fn.Return<GraphAttempt, GraphError> {
    const kind = graphNodeKind(node);
    if (kind !== "agent") {
      return {
        id: node.id,
        nodeKind: kind,
        attempt: 1,
        state: "pending",
        model: frozen?.model ?? plan.model,
        mode: frozen?.mode ?? ceiling,
        rolePrompt: "",
        roleLabel: kind === "command_gate" ? "命令检查" : "人工审批",
      } satisfies GraphAttempt;
    }
    const allSettings = yield* settings.getSettings.pipe(Effect.mapError(storageError));
    const entry = project ?? allSettings.projectSettingsOverrides[a.projectId];
    const role = yield* requireAgentRole(node.role, entry?.agentRoles).pipe(
      Effect.mapError((e) => fail(e.message)),
    );
    let rolePrompt = frozen?.rolePrompt;
    if (rolePrompt === undefined) {
      const rendered = renderAgentRole(role, {
        project: entry?.agentRoleInputs,
        projectContext: plan.projectContext,
        graphGoal: plan.goal,
        task: node.task,
        values: node.roleValues,
      });
      if (rendered.issue !== undefined) return yield* fail(`${node.title}：${rendered.issue}`);
      rolePrompt = rendered.text;
    }
    const allProviders = yield* providers.getProviders;
    let model: ModelSelection = frozen?.model ?? node.model ?? role.defaultModel ?? plan.model;
    let routingDecision: RoutingDecision | undefined = frozen?.routingDecision;
    if (frozen?.model === undefined && Option.isSome(modelRouting)) {
      const routingSettings = entry?.modelRouting ?? allSettings.modelRouting;
      const shouldAvoidUpstream =
        node.role === "review" &&
        node.model === undefined &&
        (node.crossFamilyReview ?? routingSettings.crossFamilyReview);
      const avoidFamilies = shouldAvoidUpstream
        ? collectUpstreamAuthorFamilies(plan, existingAttempts ?? [], node, allProviders)
        : [];
      const routed = yield* modelRouting.value
        .resolve({
          projectId: a.projectId,
          taskKind: "task_graph_node",
          roleId: node.role,
          explicitSelection: node.model ?? null,
          roleDefaultSelection: role.defaultModel ?? null,
          allowedModels: role.allowedModels,
          fallbackSelection: plan.model,
          preferredTier: node.routingTier ?? null,
          avoidFamilies,
          requireMcpTools: true,
        })
        .pipe(Effect.option);
      if (Option.isSome(routed)) {
        model = routed.value.selection;
        routingDecision = routed.value;
      }
    }
    const provider = allProviders.find((p) => p.instanceId === model.instanceId);
    if (
      !provider ||
      !provider.models.some((m) => m.slug === model.model) ||
      !(yield* threads.isProviderInstanceEnabledForProject({
        projectId: a.projectId,
        instanceId: model.instanceId,
      }))
    )
      return yield* fail(`${node.title}：项目中没有可用模型 ${model.model}。`);
    const constraints = delegationConstraints(
      { ...provider, enabled: true },
      yield* Effect.isSuccess(adapters.get(model.instanceId)),
    );
    if (constraints.length) return yield* fail(`${node.title}：${constraints.join(" ")}`);
    const adapter = yield* adapters.get(model.instanceId).pipe(Effect.mapError(storageError));
    if (
      !(yield* adapter.getCapabilities().pipe(Effect.mapError(storageError))).tools.supportsMcpTools
    )
      return yield* fail(`${node.title}：此 Provider 不支持节点交接所需的 MCP 工具。`);
    const mode = yield* resolveRoleMode(role, ceiling, frozen?.mode ?? node.mode, {
      modelSelection: model,
      supportedRuntimeModes: provider.supportedRuntimeModes,
    }).pipe(Effect.mapError((e) => fail(`${node.title}：${e.message}`)));
    return {
      id: node.id,
      attempt: 1,
      state: "pending",
      model,
      mode,
      rolePrompt,
      renderedRolePrompt: frozen?.renderedRolePrompt ?? !frozen,
      roleLabel: frozen?.roleLabel ?? role.label,
      ...(routingDecision !== undefined ? { routingDecision } : {}),
    } satisfies GraphAttempt;
  });
  const root = Effect.fn("TaskGraph.ensureParent")(function* (g: GraphRecord) {
    const ctx = yield* rootContext(g);
    if (!ctx.parent)
      yield* launches
        .launch({
          commandId: CommandId.make(`${ref(g)}:root`),
          threadId: g.threadId,
          projectId: g.projectId,
          title: g.plan.goal.trim().slice(0, 160) || "任务图草稿",
          modelSelection: g.plan.model,
          runtimeMode: g.plan.mode,
          interactionMode: "default",
          workspaceStrategy: { type: "root" },
          createdBy: "user",
          creationSource: "server",
        })
        .pipe(Effect.mapError((e) => fail(e.message)));
    return yield* rootContext(g);
  });
  const launchNode = Effect.fn("TaskGraph.launchNode")(function* (
    g: GraphRecord,
    node: GraphNode,
    n: GraphAttempt,
  ) {
    const { parent, root: cwd } = yield* root(g);
    if (!parent || !n.child) return yield* fail("父线程或节点身份缺失。");
    const msg = MessageId.make(`graph-${keyed(g, n)}`);
    if (yield* threads.hasReceipt(CommandId.make(`${msg}:initial-message`))) {
      const accepted = yield* threads
        .getThreadRecords(n.child, ["runs"])
        .pipe(Effect.mapError(storageError));
      if (
        accepted.thread.lineage.parentThreadId !== g.threadId ||
        !accepted.runs.some((run) => run.userMessageId === msg)
      )
        return yield* fail("已有派发回执与该节点不一致。");
      return { ...n, state: "starting", dispatched: true } satisfies GraphAttempt;
    }
    let effectiveAttempt = n;
    if (node.model === undefined && !n.fallbackUsed && Option.isSome(modelRouting)) {
      const refreshed = yield* resolve(
        g,
        node,
        g.plan,
        parent.runtimeMode,
        undefined,
        undefined,
        g.attempts,
      ).pipe(Effect.option);
      if (Option.isSome(refreshed)) {
        effectiveAttempt = {
          ...n,
          model: refreshed.value.model,
          ...(refreshed.value.routingDecision !== undefined
            ? { routingDecision: refreshed.value.routingDecision }
            : {}),
        };
      }
    }
    yield* resolve(g, node, g.plan, parent.runtimeMode, effectiveAttempt);
    const parents = node.after.map((id) => g.attempts.find((a) => a.id === id)!);
    const commits = parents.flatMap((p) => (p.sha ? [p.sha] : []));
    const integrated =
      (node.workspace === "integrated" || (node.workspace === "worktree" && commits.length > 1)) &&
      g.base
        ? yield* git.prepare(cwd, keyed(g, effectiveAttempt), g.base, commits)
        : undefined;
    const inputSha =
      integrated?.sha ??
      (node.workspace === "worktree"
        ? (effectiveAttempt.resumeFromSha ?? commits[0] ?? g.base)
        : undefined);
    if (inputSha && !effectiveAttempt.inputSha)
      yield* put(setNode(g, { ...effectiveAttempt, inputSha }));
    if (effectiveAttempt.inputSha && effectiveAttempt.inputSha !== inputSha)
      return yield* fail("节点输入版本已改变，不能继续旧尝试。");
    const text = [
      effectiveAttempt.rolePrompt,
      graphReportInstructions,
      ...(effectiveAttempt.renderedRolePrompt
        ? []
        : [`总目标：${g.plan.goal}`, `当前节点：${node.task}`]),
      ...(node.role === "test" && node.revision
        ? [
            "本节点已配置自动打回返工：若全部测试与验收均通过，请在报告首行写 NO_ISSUES；若发现需要上游修复的失败用例或缺陷，请写清复现步骤与错误日志（不要写 NO_ISSUES），系统将自动打回上游修复。",
          ]
        : []),
      ...(effectiveAttempt.revisionFeedback
        ? [buildCrossNodeRevisionFeedbackPrompt(effectiveAttempt.revisionFeedback)]
        : []),
      ...parents.map(
        (p) =>
          `前置 ${p.id} / 第 ${p.attempt} 次（${p.child ?? p.nodeKind ?? "gate"}，代码版本 ${p.sha ?? "无"}）：${p.submission?.summary ?? p.verification?.summary ?? p.approval?.note ?? p.result ?? ""}\nknowledge_read: ${JSON.stringify(p.handoff)}`,
      ),
    ].join("\n\n");
    yield* launches
      .launch({
        commandId: CommandId.make(msg),
        threadId: effectiveAttempt.child!,
        projectId: g.projectId,
        title: node.title,
        modelSelection: effectiveAttempt.model,
        runtimeMode: effectiveAttempt.mode,
        interactionMode: parent.interactionMode,
        graphLineage: {
          graphNode: true,
          parentThreadId: g.threadId,
          rootThreadId: parent.lineage.rootThreadId,
          relationshipToParent: "subagent",
        },
        ...(parent.linkOrigin ? { linkOrigin: parent.linkOrigin } : {}),
        workspaceStrategy:
          integrated && (node.workspace === "integrated" || node.workspace === "worktree")
            ? { type: "existing_worktree", worktreePath: integrated.cwd }
            : inputSha
              ? { type: "worktree", baseRef: inputSha, startFromOrigin: false }
              : parent.worktreePath
                ? { type: "existing_worktree", worktreePath: parent.worktreePath }
                : { type: "root" },
        initialMessage: { messageId: msg, text, attachments: [], senderThreadId: g.threadId },
        createdBy: "user",
        creationSource: "server",
      })
      .pipe(Effect.mapError((e) => fail(e.message)));
    return {
      ...effectiveAttempt,
      state: "starting",
      dispatched: true,
      ...(inputSha ? { inputSha } : {}),
    } satisfies GraphAttempt;
  });
  const capture = Effect.fn("TaskGraph.capture")(
    function* (g: GraphRecord, n: GraphAttempt, include?: readonly string[]) {
      if (!n.child || !n.inputSha) return yield* fail("没有可固定的工作区。");
      const shell = yield* threads.getThreadShell(n.child).pipe(Effect.mapError(storageError));
      if (!shell?.worktreePath || shell.projectId !== g.projectId)
        return yield* fail("节点工作区不可用。");
      if (!g.parentCheckout) return yield* fail("缺少父工作区。");
      yield* git.verifyCheckout(g.parentCheckout, shell.worktreePath);
      const planNode = g.plan.nodes.find((node) => node.id === n.id);
      const integrated = planNode?.workspace === "integrated";
      const files = yield* git.files(shell.worktreePath);
      if (integrated && (files.length || (yield* git.head(shell.worktreePath)) !== n.inputSha))
        return yield* fail("审查工作区已改变，请恢复已审版本或重新集成。");
      if (files.length > 200)
        return yield* fail("候选文件超过 200 个，请在节点工作区整理后重新检查。");
      const effectiveInclude =
        include === undefined && planNode?.autoCapture === true && files.length > 0
          ? files
          : include;
      if (
        files.length &&
        (effectiveInclude === undefined ||
          (include !== undefined &&
            (files.length !== n.files?.length || files.some((f) => !n.files?.includes(f)))))
      )
        return {
          ...n,
          state: "awaiting_artifact",
          stage: "请选择本次交接要纳入的文件",
          result: n.submission?.summary ?? n.result ?? "",
          files,
        } satisfies GraphAttempt;
      const sha = yield* git.capture(shell.worktreePath, n.inputSha, keyed(g, n), effectiveInclude);
      const { files: _files, ...rest } = n;
      return { ...rest, sha, stage: "已固定代码版本", state: "completed" } satisfies GraphAttempt;
    },
    (effect, _g, n, _include?: readonly string[]) =>
      effect.pipe(
        Effect.catch((e) => {
          const { files: _files, ...rest } = n;
          return Effect.succeed({
            ...rest,
            state: "awaiting_artifact",
            stage: "未能核对工作区，尚无可确认的文件清单",
            result: e.message.slice(0, 8000),
          } satisfies GraphAttempt);
        }),
      ),
  );
  const publish = Effect.fn("TaskGraph.publish")(function* (g: GraphRecord, n: GraphAttempt) {
    if (!n.submission || !n.child) return yield* fail("缺少节点提交。");
    const child = n.child,
      submission = n.submission;
    const [row] = yield* sql<{
      body: string;
    }>`SELECT body FROM task_graph_reports WHERE child_id=${child} AND report_key=${submission.key} AND run_id=${submission.runId}`.pipe(
      Effect.mapError(storageError),
    );
    if (!row) return yield* fail("提交记录不可用。");
    const data = yield* decodeReport(row.body).pipe(Effect.mapError(storageError));
    const entryId = KnowledgeEntryId.make(`graph_${keyed(g, n)}`);
    const content = [
      data.body,
      ...(data.evidence?.length ? ["依据：", ...data.evidence.map((v) => `- ${v}`)] : []),
    ].join("\n\n");
    const handoff = yield* sql
      .withTransaction(
        Effect.gen(function* () {
          const [saved] = yield* sql<{
            id: string;
          }>`SELECT id FROM knowledge_history WHERE entry_id=${entryId} AND source_thread_id=${child} AND action='create' AND next_content=${content} LIMIT 1`;
          const revision = saved
            ? KnowledgeHistoryId.make(saved.id)
            : (yield* knowledge.upsert(
                {
                  entryId,
                  scope: "thread",
                  projectId: g.projectId,
                  threadId: g.threadId,
                  sourceThreadId: child,
                  title: `${g.plan.nodes.find((v) => v.id === n.id)?.title ?? n.id} · 第 ${n.attempt} 次成果`,
                  summary: submission.summary,
                  content,
                },
                { kind: "agent", label: n.roleLabel },
              )).history[0]?.id;
          if (
            !revision ||
            (yield* knowledge.read({ entryId, historyId: revision }, child)).content !== content
          )
            return yield* fail("成果版本不可读。");
          return { entryId, historyId: revision };
        }),
      )
      .pipe(Effect.mapError((e) => fail(e.message)));
    return { ...n, handoff, result: submission.summary };
  });
  const publishGateHandoff = Effect.fn("TaskGraph.publishGateHandoff")(function* (
    g: GraphRecord,
    node: GraphNode,
    n: GraphAttempt,
    summary: string,
    content: string,
    actorKind: "user" | "agent",
  ) {
    const entryId = KnowledgeEntryId.make(`graph_${keyed(g, n)}`);
    const handoff = yield* sql
      .withTransaction(
        Effect.gen(function* () {
          const [saved] = yield* sql<{
            id: string;
          }>`SELECT id FROM knowledge_history WHERE entry_id=${entryId} AND source_thread_id=${g.threadId} AND action='create' AND next_content=${content} LIMIT 1`;
          const revision = saved
            ? KnowledgeHistoryId.make(saved.id)
            : (yield* knowledge.upsert(
                {
                  entryId,
                  scope: "thread",
                  projectId: g.projectId,
                  threadId: g.threadId,
                  sourceThreadId: g.threadId,
                  title: `${node.title} · 第 ${n.attempt} 次成果`,
                  summary: summary.slice(0, 1200),
                  content,
                },
                { kind: actorKind, label: n.roleLabel },
              )).history[0]?.id;
          if (
            !revision ||
            (yield* knowledge.read({ entryId, historyId: revision }, g.threadId)).content !==
              content
          ) {
            return yield* fail("成果版本不可读。");
          }
          return { entryId, historyId: revision };
        }),
      )
      .pipe(Effect.mapError((e) => fail(e.message)));
    return { ...n, handoff, result: summary.slice(0, 8000) } satisfies GraphAttempt;
  });

  const triggerCrossNodeRevision = Effect.fn("TaskGraph.triggerCrossNodeRevision")(function* (
    g: GraphRecord,
    triggerNode: GraphNode,
    triggerKind: GraphRevisionTrigger,
    reason: string,
    nowIso: string,
  ): Effect.fn.Return<
    | { readonly triggered: true; readonly graph: GraphRecord }
    | { readonly triggered: false; readonly reason: string },
    GraphError
  > {
    const eligibility = evaluateCrossNodeRevision(g, triggerNode, triggerKind);
    if (!eligibility.allowed) {
      return { triggered: false as const, reason: eligibility.reason };
    }
    for (const existing of g.attempts) {
      if (!eligibility.affectedIds.has(existing.id)) continue;
      yield* interruptGateFiber(commandGateKey(g.threadId, existing.id, existing.attempt));
      if (existing.verifyingRunId) {
        yield* interruptGateFiber(
          agentVerifyKey(g.threadId, existing.id, existing.attempt, existing.verifyingRunId),
        );
      }
      if (
        existing.child &&
        existing.runId &&
        ["running", "starting", "waiting", "cancelling"].includes(existing.state)
      ) {
        yield* threads
          .interruptThread({
            projectId: g.projectId,
            threadId: existing.child,
            commandId: CommandId.make(
              `graph:revision-cancel:${keyed(g, existing)}:${eligibility.nextTotalRound}`,
            ),
            runId: existing.runId,
            reason: `上游节点「${eligibility.targetNodeId}」正在返工，自动终止当前分支旧版本运行。`,
          })
          .pipe(Effect.ignore);
      }
    }
    const archived: GraphAttempt[] = [];
    const nextAttempts = g.attempts.map((existing) => {
      if (!eligibility.affectedIds.has(existing.id)) return existing;
      if (existing.child) archived.push(existing);
      const planNode = g.plan.nodes.find((candidate) => candidate.id === existing.id)!;
      const kind = graphNodeKind(planNode);
      const isTarget = existing.id === eligibility.targetNodeId;
      const resumeFromSha =
        isTarget &&
        eligibility.workspaceBase === "previous_attempt" &&
        planNode.workspace === "worktree" &&
        existing.sha
          ? existing.sha
          : undefined;
      return {
        id: existing.id,
        ...(kind === "agent" ? {} : { nodeKind: kind }),
        model: existing.model,
        rolePrompt: existing.rolePrompt,
        ...(existing.renderedRolePrompt ? { renderedRolePrompt: true } : {}),
        roleLabel: existing.roleLabel,
        mode: existing.mode,
        attempt: existing.attempt + 1,
        state: "pending" as const,
        ...(resumeFromSha ? { resumeFromSha } : {}),
        ...(isTarget
          ? {
              revisionFeedback: {
                fromNodeId: triggerNode.id,
                fromNodeTitle: triggerNode.title,
                round: eligibility.nextEdgeRound,
                reason: reason.slice(0, 8000),
              },
              stage: `收到「${triggerNode.title}」打回意见，准备第 ${eligibility.nextEdgeRound} 轮修复`,
            }
          : {
              stage: "上游返工中，等待重新执行",
            }),
      } satisfies GraphAttempt;
    });
    const appliedInvalidated =
      g.applied !== undefined &&
      g.attempts.some(
        (existing) => eligibility.allDescendantIds.has(existing.id) && existing.sha === g.applied,
      );
    const { applied: _staleApplied, ...baseGraph } = g;
    const nextGraph: GraphRecord = {
      ...baseGraph,
      ...(appliedInvalidated || g.applied === undefined ? {} : { applied: g.applied }),
      phase: "active",
      generation: g.generation + 1,
      attempts: nextAttempts,
      revisionCount: eligibility.nextTotalRound,
      revisionCountsByEdge: {
        ...g.revisionCountsByEdge,
        [eligibility.edgeKey]: eligibility.nextEdgeRound,
      },
      revisionHistory: [
        ...(g.revisionHistory ?? []).slice(-31),
        {
          round: eligibility.nextTotalRound,
          fromNodeId: triggerNode.id,
          targetNodeId: eligibility.targetNodeId,
          trigger: triggerKind,
          reason: reason.slice(0, 8000),
          at: nowIso,
        },
      ],
      activity: [
        ...(g.activity ?? []).slice(-95),
        {
          revision: g.revision + 1,
          node: eligibility.targetNodeId,
          attempt: (g.attempts.find((a) => a.id === eligibility.targetNodeId)?.attempt ?? 0) + 1,
          state: "pending",
          detail: `由「${triggerNode.title}」自动打回返工（第 ${eligibility.nextEdgeRound} 轮）`,
        },
      ],
    };
    const saved = yield* put(nextGraph, archived);
    return { triggered: true as const, graph: saved };
  });

  const startCommandGate = Effect.fn("TaskGraph.startCommandGate")(function* (
    address: GraphAddress,
    node: GraphNode,
    attempt: GraphAttempt,
    cwd: string,
  ) {
    const spec = node.verifier;
    if (!spec) return;
    const gateKey = commandGateKey(address.threadId, node.id, attempt.attempt);
    yield* registerGateFiber(
      gateKey,
      verification
        .verify({
          cwd,
          spec,
          env: {
            AGENTROUTER_PROJECT_ID: address.projectId,
            AGENTROUTER_THREAD_ID: address.threadId,
            AGENTROUTER_GRAPH_NODE_ID: node.id,
            AGENTROUTER_GRAPH_ATTEMPT: String(attempt.attempt),
          },
        })
        .pipe(
          Effect.flatMap((report) =>
            locked(
              address,
              Effect.gen(function* () {
                let g = yield* load(address);
                if (!g || g.phase === "draft") return;
                const current = g.attempts.find((candidate) => candidate.id === node.id);
                if (
                  !current ||
                  current.attempt !== attempt.attempt ||
                  current.state !== "running"
                ) {
                  return;
                }
                const nowIso = DateTime.formatIso(yield* DateTime.now);
                if (report.status === "passed") {
                  const content = formatVerificationReportMarkdown(node, report);
                  let settled: GraphAttempt = {
                    ...current,
                    state: "completed",
                    verification: report,
                    completedAt: nowIso,
                    stage: "检查通过",
                    ...(current.inputSha ? { sha: current.inputSha } : {}),
                  };
                  settled = yield* publishGateHandoff(
                    g,
                    node,
                    settled,
                    report.summary,
                    content,
                    "agent",
                  ).pipe(
                    Effect.catch((e) =>
                      Effect.succeed({
                        ...settled,
                        state: "handoff_failed" as const,
                        failureKind: "handoff_failed" as const,
                        result: e.message.slice(0, 8000),
                      }),
                    ),
                  );
                  g = yield* put(setNode(g, settled));
                  yield* advance(g);
                  return;
                }
                const failureSummary = formatVerificationFailureSummary(report);
                const failedAttempt: GraphAttempt = {
                  ...current,
                  state: "failed",
                  failureKind: "verification_failed",
                  verification: report,
                  completedAt: nowIso,
                  stage: report.status === "error" ? "检查运行异常" : "检查未通过",
                  result: failureSummary,
                };
                g = yield* put(setNode(g, failedAttempt));
                if (report.status === "failed" && node.revision) {
                  const revised = yield* triggerCrossNodeRevision(
                    g,
                    node,
                    "verification_failed",
                    failureSummary,
                    nowIso,
                  );
                  if (revised.triggered) {
                    yield* advance(revised.graph);
                    return;
                  }
                  g = yield* put(
                    setNode(g, {
                      ...failedAttempt,
                      stage: `检查未通过（${revised.reason}）`.slice(0, 160),
                    }),
                  );
                }
                if (node.policy?.onExhausted === "skip_dependents") {
                  g = yield* put(markSkippedDependents(g, node.id, nowIso));
                }
                yield* advance(g);
              }),
            ),
          ),
          Effect.catchCause((cause) =>
            Effect.logWarning("Command gate execution failed", {
              threadId: address.threadId,
              nodeId: node.id,
              cause,
            }),
          ),
        ),
    );
  });

  const startAgentVerifier = Effect.fn("TaskGraph.startAgentVerifier")(function* (
    address: GraphAddress,
    node: GraphNode,
    attempt: GraphAttempt,
    runId: RunId,
    cwd: string,
  ) {
    const spec = node.verifier;
    if (!spec) return;
    const verifyKey = agentVerifyKey(address.threadId, node.id, attempt.attempt, runId);
    yield* registerGateFiber(
      verifyKey,
      verification
        .verify({
          cwd,
          spec,
          env: {
            AGENTROUTER_PROJECT_ID: address.projectId,
            AGENTROUTER_THREAD_ID: address.threadId,
            AGENTROUTER_GRAPH_NODE_ID: node.id,
            AGENTROUTER_GRAPH_ATTEMPT: String(attempt.attempt),
          },
        })
        .pipe(
          Effect.flatMap((report) =>
            locked(
              address,
              Effect.gen(function* () {
                let g = yield* load(address);
                if (!g || g.phase === "draft") return;
                const current = g.attempts.find((candidate) => candidate.id === node.id);
                if (
                  !current ||
                  current.attempt !== attempt.attempt ||
                  current.state !== "running" ||
                  current.verifyingRunId !== runId
                ) {
                  return;
                }
                const nowIso = DateTime.formatIso(yield* DateTime.now);
                const { verifyingRunId: _vr, ...withoutVerifying } = current;
                if (report.status === "passed") {
                  g = yield* put(
                    setNode(g, {
                      ...withoutVerifying,
                      verifiedRunId: runId,
                      verification: report,
                      stage: "节点自检通过",
                    }),
                  );
                  yield* advance(g);
                  return;
                }
                if (report.status === "failed" && current.child) {
                  const maxRounds = node.verifyMaxRounds ?? 2;
                  const currentRound = current.verifyRound ?? 0;
                  if (currentRound < maxRounds) {
                    const verifyBudget = yield* checkGraphBudget(g);
                    if (!verifyBudget.ok) {
                      g = yield* put(
                        setNode(g, {
                          ...withoutVerifying,
                          state: "failed",
                          failureKind: "budget_exceeded",
                          completedAt: nowIso,
                          verification: report,
                          stage: "已达到任务图预算上限，停止节点自检回炉",
                          result: verifyBudget.message,
                        }),
                      );
                      yield* advance(g);
                      return;
                    }
                    if (verifyBudget.warning && !g.budgetWarningSent) {
                      g = yield* put({ ...g, budgetWarningSent: true });
                    }
                    const nextRound = currentRound + 1;
                    const sentFix = yield* threads
                      .sendToThread({
                        projectId: g.projectId,
                        threadId: current.child,
                        commandId: CommandId.make(
                          `graph:verify-fix:${keyed(g, current)}:${nextRound}`,
                        ),
                        messageId: MessageId.make(
                          `graph-verify-fix:${keyed(g, current)}:${nextRound}`,
                        ),
                        mode: "queue",
                        createdBy: "system",
                        creationSource: "server",
                        attachments: [],
                        text: buildInNodeVerifyFeedbackPrompt(report, nextRound, maxRounds),
                      })
                      .pipe(Effect.option);
                    if (Option.isSome(sentFix)) {
                      const {
                        submission: _sub,
                        completedAt: _ca,
                        failureKind: _fk,
                        ...runningRest
                      } = withoutVerifying;
                      g = yield* put(
                        setNode(g, {
                          ...runningRest,
                          state: "running",
                          runId: sentFix.value.run.id,
                          verification: report,
                          verifyRound: nextRound,
                          stage: `节点自检未通过，自动回炉修复（第 ${nextRound}/${maxRounds} 轮）`,
                        }),
                      );
                      yield* advance(g);
                      return;
                    }
                  }
                }
                const failureSummary = formatVerificationFailureSummary(report);
                const maxRounds = node.verifyMaxRounds ?? 2;
                const failedAttempt: GraphAttempt = {
                  ...withoutVerifying,
                  state: "failed",
                  failureKind: "verification_failed",
                  verification: report,
                  completedAt: nowIso,
                  stage:
                    report.status === "error"
                      ? "节点自检运行异常"
                      : `节点自检未通过（已达 ${maxRounds} 轮修复上限）`,
                  result: report.status === "error" ? report.summary : failureSummary,
                };
                g = yield* put(setNode(g, failedAttempt));
                if (report.status === "failed" && node.revision) {
                  const revised = yield* triggerCrossNodeRevision(
                    g,
                    node,
                    "verification_failed",
                    failureSummary,
                    nowIso,
                  );
                  if (revised.triggered) {
                    yield* advance(revised.graph);
                    return;
                  }
                  g = yield* put(
                    setNode(g, {
                      ...failedAttempt,
                      stage: `节点自检未通过（${revised.reason}）`.slice(0, 160),
                    }),
                  );
                }
                if (node.policy?.onExhausted === "skip_dependents") {
                  g = yield* put(markSkippedDependents(g, node.id, nowIso));
                }
                yield* advance(g);
              }),
            ),
          ),
          Effect.catchCause((cause) =>
            Effect.logWarning("Agent verifier execution failed", {
              threadId: address.threadId,
              nodeId: node.id,
              cause,
            }),
          ),
        ),
    );
  });

  const awaitPendingGates: Effect.Effect<void> = Effect.suspend(() => {
    const pending = [...activeGateFibers.values()];
    if (pending.length === 0) return Effect.void;
    return Effect.forEach(pending, (fiber) => Fiber.await(fiber), { discard: true }).pipe(
      Effect.andThen(awaitPendingGates),
    );
  });
  const enforceReadOnlyAttempt = Effect.fn("TaskGraph.enforceReadOnlyAttempt")(function* (
    g: GraphRecord,
    node: GraphNode,
    n: GraphAttempt,
    nowIso: string,
  ): Effect.fn.Return<GraphAttempt> {
    if (n.state !== "completed" || !n.child) return n;
    const currentSettings = yield* settings.getSettings.pipe(Effect.orElseSucceed(() => null));
    const automationHooks = {
      ...DEFAULT_SERVER_SETTINGS.automationHooks,
      ...currentSettings?.automationHooks,
      ...currentSettings?.projectSettingsOverrides[g.projectId]?.automationHooks,
    };
    if (
      !automationHooks.taskGraphCheckReadOnlyRoles ||
      !automationHooks.taskGraphReadOnlyRoles.includes(node.role)
    ) {
      return n;
    }

    const unauthorizedFiles = new Set<string>();
    if (node.workspace === "shared") {
      // Scan across all runs of this attempt so earlier pre-nudge or pre-question edits cannot bypass.
      const { turnItems: attemptItems } = yield* threads
        .getThreadRecords(n.child, ["turnItems"], {
          turnItemTypes: ["file_change", "checkpoint"],
        })
        .pipe(Effect.orElseSucceed(() => ({ turnItems: [] as ReadonlyArray<never> })));
      for (const item of attemptItems) {
        for (const filePath of extractCompletedTurnItemFilePaths(item)) {
          unauthorizedFiles.add(filePath.trim());
        }
      }
    } else if (n.inputSha) {
      const shell = yield* threads.getThreadShell(n.child).pipe(Effect.orElseSucceed(() => null));
      if (shell?.worktreePath && shell.projectId === g.projectId) {
        const dirtyFiles = yield* git
          .files(shell.worktreePath)
          .pipe(Effect.orElseSucceed(() => [] as ReadonlyArray<string>));
        for (const file of dirtyFiles) unauthorizedFiles.add(file);
        const currentHead = yield* git
          .head(shell.worktreePath)
          .pipe(Effect.orElseSucceed(() => n.inputSha!));
        if (currentHead !== n.inputSha) {
          unauthorizedFiles.add(`HEAD(${currentHead.slice(0, 7)})`);
        }
      }
    }
    if (unauthorizedFiles.size === 0) return n;

    const fileList = [...unauthorizedFiles].slice(0, 10).join("、");
    return {
      ...n,
      state: "failed",
      failureKind: "guardrail",
      completedAt: nowIso,
      stage: "只读角色修改了工作区，已拦截交接",
      result: `只读角色「${n.roleLabel}」不允许修改代码，但检测到工作区改动：${fileList}。`,
    };
  });

  const advance = Effect.fn("TaskGraph.advance")(function* (
    initial: GraphRecord,
  ): Effect.fn.Return<GraphRecord, GraphError> {
    let g = initial;
    if (g.phase === "draft") return g;
    const now = yield* DateTime.now;
    const nowIso = DateTime.formatIso(now);
    const currentSettings = yield* settings.getSettings.pipe(Effect.orElseSucceed(() => null));
    const projectGuardrails =
      currentSettings?.projectSettingsOverrides[g.projectId]?.executionGuardrails ??
      currentSettings?.executionGuardrails;
    const automationHooks = {
      ...DEFAULT_SERVER_SETTINGS.automationHooks,
      ...currentSettings?.automationHooks,
      ...currentSettings?.projectSettingsOverrides[g.projectId]?.automationHooks,
    };
    for (const node of g.plan.nodes) {
      let n = g.attempts.find((a) => a.id === node.id)!;
      const kind = graphNodeKind(node);
      if (kind === "approval_gate") {
        if (n.state === "pending" && isReady(g, node)) {
          let inputSha = n.inputSha;
          let conflictError: GraphError | null = null;
          if (node.workspace === "integrated" && g.base) {
            const ctx = yield* root(g);
            const parents = node.after.map((id) => g.attempts.find((a) => a.id === id)!);
            const commits = parents.flatMap((p) => (p.sha ? [p.sha] : []));
            const prepared = yield* git.prepare(ctx.root, keyed(g, n), g.base, commits).pipe(
              Effect.map((res) => ({ ok: true as const, sha: res.sha })),
              Effect.catch((e) => Effect.succeed({ ok: false as const, error: e })),
            );
            if (prepared.ok) {
              inputSha = prepared.sha;
            } else {
              conflictError = prepared.error;
            }
          }
          if (conflictError) {
            const state =
              conflictError.reason === "conflict" ? ("conflict" as const) : ("failed" as const);
            g = yield* put(
              setNode(g, {
                ...n,
                state,
                failureKind: state === "conflict" ? "workspace_conflict" : "agent_failed",
                completedAt: nowIso,
                stage: state === "conflict" ? "合并冲突，待解决" : "准备审批工作区失败",
                result: conflictError.message.slice(0, 8000),
              }),
            );
          } else {
            const {
              completedAt: _completedAt,
              failureKind: _failureKind,
              nextRetryAt: _nextRetryAt,
              approval: _approval,
              ...rest
            } = n;
            n = {
              ...rest,
              nodeKind: "approval_gate",
              state: "waiting_approval",
              startedAt: n.startedAt ?? nowIso,
              stage: "等待人工审批",
              ...(inputSha ? { inputSha } : {}),
            };
            g = yield* put(setNode(g, n));
            if (Option.isSome(outboundNotifications)) {
              yield* outboundNotifications.value
                .notify({
                  event: "approval.requested",
                  threadId: g.threadId,
                  projectId: g.projectId,
                  title: `${g.plan.goal} · ${node.title}`,
                  summary: node.approvalPrompt?.trim() || "任务图人工审批关卡等待你的确认。",
                })
                .pipe(Effect.ignore);
            }
          }
        }
        continue;
      }
      if (kind === "command_gate") {
        const gateKey = commandGateKey(g.threadId, node.id, n.attempt);
        if (n.state === "pending" && isReady(g, node)) {
          const ctx = yield* root(g);
          let verifyCwd = ctx.root;
          let inputSha = n.inputSha;
          let prepError: GraphError | null = null;
          if (node.workspace === "integrated" && g.base) {
            const parents = node.after.map((id) => g.attempts.find((a) => a.id === id)!);
            const commits = parents.flatMap((p) => (p.sha ? [p.sha] : []));
            const prepared = yield* git.prepare(ctx.root, keyed(g, n), g.base, commits).pipe(
              Effect.map((res) => ({ ok: true as const, cwd: res.cwd, sha: res.sha })),
              Effect.catch((e) => Effect.succeed({ ok: false as const, error: e })),
            );
            if (prepared.ok) {
              verifyCwd = prepared.cwd;
              inputSha = prepared.sha;
            } else {
              prepError = prepared.error;
            }
          }
          if (prepError) {
            const state =
              prepError.reason === "conflict" ? ("conflict" as const) : ("failed" as const);
            g = yield* put(
              setNode(g, {
                ...n,
                state,
                failureKind: state === "conflict" ? "workspace_conflict" : "verification_failed",
                completedAt: nowIso,
                stage: state === "conflict" ? "合并冲突，待解决" : "准备检查工作区失败",
                result: prepError.message.slice(0, 8000),
              }),
            );
            if (node.policy?.onExhausted === "skip_dependents") {
              g = yield* put(markSkippedDependents(g, node.id, nowIso));
            }
          } else {
            const {
              completedAt: _completedAt,
              failureKind: _failureKind,
              nextRetryAt: _nextRetryAt,
              verification: _verification,
              ...rest
            } = n;
            n = {
              ...rest,
              nodeKind: "command_gate",
              state: "running",
              startedAt: n.startedAt ?? nowIso,
              stage: "正在执行检查…",
              ...(inputSha ? { inputSha } : {}),
            };
            g = yield* put(setNode(g, n));
            yield* startCommandGate(
              { projectId: g.projectId, threadId: g.threadId },
              node,
              n,
              verifyCwd,
            );
          }
        } else if (n.state === "running" && !activeGateFibers.has(gateKey)) {
          g = yield* put(
            setNode(g, {
              ...n,
              state: "interrupted",
              completedAt: nowIso,
              stage: "检查因服务中断而未完成，请重试",
            }),
          );
        }
        continue;
      }
      if (n.state === "pending" && isReady(g, node)) {
        const budgetCheck = yield* checkGraphBudget(g);
        if (!budgetCheck.ok) {
          g = yield* put(
            setNode(g, {
              ...n,
              state: "failed",
              failureKind: "budget_exceeded",
              completedAt: nowIso,
              stage: "已达到任务图预算上限，已自动拦截",
              result: budgetCheck.message,
            }),
          );
          continue;
        }
        if (budgetCheck.warning && !g.budgetWarningSent) {
          g = yield* put({ ...g, budgetWarningSent: true });
        }
        const {
          completedAt: _completedAt,
          failureKind: _failureKind,
          nextRetryAt: _nextRetryAt,
          ...rest
        } = n;
        n = {
          ...rest,
          state: "starting",
          startedAt: n.startedAt ?? nowIso,
          child: ThreadId.make(`graph-${keyed(g, n)}`),
        };
        g = yield* put(setNode(g, n));
      }
      if (n.state === "starting" && !n.dispatched) {
        if (!g.completionRule) {
          g = yield* put(
            setNode(g, {
              ...n,
              state: "interrupted",
              completedAt: nowIso,
              failureKind: "agent_failed",
              result: "旧任务图未记录显式交接，请复制为新草稿。",
            }),
          );
          continue;
        }
        n = yield* launchNode(g, node, n).pipe(
          Effect.catch((e) => {
            const state = e.reason === "conflict" ? ("conflict" as const) : ("failed" as const);
            const failureKind = classifyFailureKind({
              state,
              failureClass: state === "failed" ? "provider_error" : null,
            });
            return Effect.succeed<GraphAttempt>({
              ...n,
              state,
              completedAt: nowIso,
              failureKind,
              result: e.message.slice(0, 8000),
            });
          }),
        );
        g = (yield* load(g)) ?? g;
        if (n.state === "failed" && n.failureKind && shouldAutoRetry(node, n, n.failureKind)) {
          const delaySeconds = retryDelaySeconds(node, n.attempt);
          n = {
            ...n,
            nextRetryAt: DateTime.formatIso(DateTime.add(now, { seconds: delaySeconds })),
            stage: `等待自动重试（${delaySeconds}s 后）`,
          };
        }
        g = yield* put(setNode(g, n));
        if (
          (n.state === "failed" || n.state === "conflict") &&
          n.nextRetryAt === undefined &&
          node.policy?.onExhausted === "skip_dependents"
        ) {
          g = yield* put(markSkippedDependents(g, node.id, nowIso));
        }
      }
      if (
        !n.child ||
        !["starting", "running", "waiting", "needs_report", "cancelling"].includes(n.state)
      )
        continue;
      if (n.state === "running" && n.verifyingRunId) {
        const verifyKey = agentVerifyKey(g.threadId, node.id, n.attempt, n.verifyingRunId);
        if (!activeGateFibers.has(verifyKey)) {
          const { verifyingRunId: _vr, ...withoutVerifying } = n;
          g = yield* put(
            setNode(g, {
              ...withoutVerifying,
              state: "interrupted",
              completedAt: nowIso,
              stage: "节点自检因服务中断未完成，请重试",
            }),
          );
        }
        continue;
      }
      if (n.state === "cancelling") {
        if (!(yield* threads.getThreadShell(n.child).pipe(Effect.mapError(storageError)))) {
          g = yield* put(setNode(g, { ...n, state: "cancelled" }));
          continue;
        }
      }
      const projection = yield* threads
        .getThreadRecords(n.child, ["runs"])
        .pipe(Effect.mapError(storageError));
      let run =
        projection.runs.find((r) => r.id === (n.submission?.runId ?? n.runId)) ??
        projection.runs.find((r) => r.userMessageId === MessageId.make(`graph-${keyed(g, n)}`));
      // Once a deliverable is recorded, stay pinned to the submitted run rather than chasing continuations.
      if (!n.submission) {
        for (const candidate of projection.runs)
          if (
            run &&
            candidate.ordinal > run.ordinal &&
            (!n.stopRequest ||
              candidate.id === n.runId ||
              candidate.restartContinuationOfRunId === run.id ||
              candidate.usageLimitContinuationOfRunId === run.id)
          )
            run = candidate;
      }
      if (n.state === "cancelling" && run && !Threads.isTerminalRunStatus(run.status)) {
        const active = projection.runs.findLast(
          (candidate) =>
            !Threads.isTerminalRunStatus(candidate.status) && candidate.status !== "queued",
        );
        if (active) run = active;
        const targetRunId = run.id;
        for (const queued of projection.runs.filter(
          (candidate) => candidate.status === "queued" && candidate.id !== targetRunId,
        ))
          yield* threads
            .dispatch({
              type: "queued-run.cancel",
              commandId: CommandId.make(`graph:stop-queued:${keyed(g, n)}:${queued.id}`),
              threadId: n.child,
              runId: queued.id,
            })
            .pipe(Effect.mapError((e) => fail(e.message)));
        const commandId = CommandId.make(`graph:stop:${keyed(g, n)}:${n.stopRequest ?? 0}`);
        const stopped = yield* (
          run.status === "queued"
            ? threads
                .dispatch({
                  type: "queued-run.cancel",
                  commandId,
                  threadId: n.child,
                  runId: run.id,
                })
                .pipe(Effect.asVoid)
            : threads
                .interruptThread({
                  projectId: g.projectId,
                  threadId: n.child,
                  commandId,
                  runId: run.id,
                  reason: "操作人取消了任务图节点。",
                })
                .pipe(Effect.asVoid)
        ).pipe(Effect.result);
        const { turnItems } = yield* threads
          .getThreadRecords(n.child, ["turnItems"], {
            turnItemRunId: run.id,
            turnItemTypes: ["run_interrupt_request"],
          })
          .pipe(Effect.mapError(storageError));
        const stage =
          stopped._tag === "Failure" ||
          turnItems.some((item) => item.type === "run_interrupt_request" && item.unresponsiveAt)
            ? "停止未确认，请重试或打开节点强制停止"
            : "已请求停止，等待运行终态";
        if (n.stage !== stage || n.runId !== run.id)
          g = yield* put(setNode(g, { ...n, stage, runId: run.id }));
        continue;
      }
      if (
        !run ||
        !["completed", "failed", "cancelled", "rolled_back", "interrupted"].includes(run.status)
      ) {
        if (n.state !== "cancelling" && run) {
          const submittedThisRun = n.submission?.runId === run.id;
          if (submittedThisRun) {
            const { turnItems } = yield* threads
              .getThreadRecords(n.child, ["turnItems"], {
                turnItemRunId: run.id,
                turnItemTypes: ["run_interrupt_request"],
              })
              .pipe(Effect.mapError(storageError));
            if (
              turnItems.some((item) => item.type === "run_interrupt_request" && item.unresponsiveAt)
            ) {
              // The deliverable is already stored and the wedged provider refused to exit; settle now.
              let settled: GraphAttempt = {
                ...n,
                state: "completed",
                runId: run.id,
                result: n.submission?.summary ?? n.result ?? "",
                stage: "已收件，强制收尾完成",
              };
              settled = yield* enforceReadOnlyAttempt(g, node, settled, nowIso);
              if (
                settled.state === "completed" &&
                node.verifier &&
                n.child &&
                n.verifiedRunId !== run.id
              ) {
                const verifyCwd =
                  node.workspace !== "shared"
                    ? ((yield* threads
                        .getThreadShell(n.child)
                        .pipe(Effect.orElseSucceed(() => null)))?.worktreePath ??
                      (yield* rootContext(g)).root)
                    : (yield* rootContext(g)).root;
                const { completedAt: _ca, failureKind: _fk, ...verifyingRest } = settled;
                const verifyingAttempt: GraphAttempt = {
                  ...verifyingRest,
                  state: "running",
                  runId: run.id,
                  verifyingRunId: run.id,
                  stage: "正在执行节点自检…",
                };
                g = yield* put(setNode(g, verifyingAttempt));
                yield* startAgentVerifier(
                  { projectId: g.projectId, threadId: g.threadId },
                  node,
                  verifyingAttempt,
                  run.id,
                  verifyCwd,
                );
                continue;
              }
              if (settled.state === "completed" && node.workspace !== "shared") {
                settled = yield* capture(g, settled);
              }
              if (settled.state === "completed") {
                settled = yield* publish(g, settled).pipe(
                  Effect.catch((e) =>
                    Effect.succeed({
                      ...settled,
                      state: "handoff_failed" as const,
                      result: e.message.slice(0, 8000),
                    }),
                  ),
                );
              }
              g = yield* put(setNode(g, settled));
              continue;
            }
            yield* schedulePostSubmitSettle(
              { projectId: g.projectId, threadId: g.threadId },
              n.child,
              run.id,
            );
          }
          const shell =
            run.status === "waiting"
              ? undefined
              : yield* threads.getThreadShell(n.child).pipe(Effect.mapError(storageError));
          const request = shell?.activeRunId === run.id ? shell.pendingRuntimeRequest : null;
          const sameQuestion = n.question?.runId === run.id;
          const state =
            run.status === "waiting" ||
            sameQuestion ||
            (request && request.blocking !== false && request.kind !== "dynamic_tool_call")
              ? "waiting"
              : run.status === "starting" || run.status === "queued" || run.status === "preparing"
                ? "starting"
                : "running";
          const stage = sameQuestion
            ? "等你回答"
            : state === "waiting"
              ? "等待原请求处理"
              : submittedThisRun
                ? "已收件，等待本轮结束"
                : run.status === "preparing"
                  ? "准备工作区"
                  : run.status === "starting"
                    ? "正在启动，尚无模型输出"
                    : run.status === "queued"
                      ? "已排队"
                      : "模型运行中";
          if (n.state !== state || n.runId !== run.id || n.stage !== stage) {
            const { question, ...rest } = n;
            g = yield* put(
              setNode(g, {
                ...rest,
                ...(sameQuestion && question ? { question } : {}),
                state,
                stage,
                runId: run.id,
              }),
            );
          }
        }
        continue;
      }
      if (
        n.runId === run.id &&
        (n.state === "needs_report" || (n.state === "waiting" && n.question?.runId === run.id)) &&
        n.stage === "本轮已结束"
      )
        continue;
      if (
        n.state !== "cancelling" &&
        !n.submission &&
        (yield* orchestrator.restartContinuationPending(run))
      ) {
        const id = run.id,
          address = { threadId: g.threadId, projectId: g.projectId };
        if (!resuming.has(id)) {
          resuming.add(id);
          yield* orchestrator.awaitRestartContinuation(run).pipe(
            Effect.andThen(() => recover(address)),
            Effect.ensuring(Effect.sync(() => resuming.delete(id))),
            Effect.forkIn(scope),
          );
        }
        continue;
      }
      if (n.submission?.runId === run.id) {
        const continuationIds = new Set<RunId>([run.id]);
        for (const candidate of projection.runs) {
          if (
            (candidate.restartContinuationOfRunId &&
              continuationIds.has(candidate.restartContinuationOfRunId)) ||
            (candidate.usageLimitContinuationOfRunId &&
              continuationIds.has(candidate.usageLimitContinuationOfRunId))
          ) {
            continuationIds.add(candidate.id);
            if (candidate.status === "queued") {
              yield* threads
                .dispatch({
                  type: "queued-run.cancel",
                  commandId: CommandId.make(
                    `graph:stop-post-submit:${keyed(g, n)}:${candidate.id}`,
                  ),
                  threadId: n.child,
                  runId: candidate.id,
                })
                .pipe(Effect.ignore);
            } else if (!Threads.isTerminalRunStatus(candidate.status)) {
              yield* threads
                .interruptThread({
                  projectId: g.projectId,
                  threadId: n.child,
                  commandId: CommandId.make(
                    `graph:stop-post-submit:${keyed(g, n)}:${candidate.id}`,
                  ),
                  runId: candidate.id,
                  reason: "任务图节点成果已收件，自动终止冗余续跑。",
                })
                .pipe(Effect.ignore);
            }
          }
        }
      }
      const { messages, turnItems } = yield* threads
        .getThreadRecords(n.child, ["messages", "turnItems"], {
          messageRoles: ["assistant"],
          messageRunIds: [run.id],
          turnItemTypes: ["error", "run_interrupt_request", "run_interrupt_result"],
          turnItemRunId: run.id,
        })
        .pipe(Effect.mapError(storageError));
      const failure = turnItems.findLast((item) => item.type === "error");
      const interruptRequest = turnItems.findLast((item) => item.type === "run_interrupt_request");
      const interruptReason =
        interruptRequest?.type === "run_interrupt_request" ? interruptRequest.message : null;
      const result =
        run.status === "failed" && failure
          ? failure.failure.message.slice(0, 8000)
          : (messages
              .filter((m) => !m.streaming)
              .at(-1)
              ?.text.slice(0, 8000) ?? "");
      const stopped = n.state === "cancelling",
        submitted = n.submission?.runId === run.id;
      const { question, nextRetryAt: _prevRetry, failureKind: _prevFailureKind, ...rest } = n;
      let state: GraphAttempt["state"] =
        submitted && !stopped
          ? "completed"
          : run.status === "completed"
            ? stopped
              ? "cancelled"
              : question?.runId === run.id
                ? "waiting"
                : "needs_report"
            : run.status === "cancelled" || (stopped && run.status === "interrupted")
              ? "cancelled"
              : run.status === "failed"
                ? "failed"
                : "interrupted";
      const effectiveMaxTurns =
        node.policy?.maxTurns ??
        g.plan.maxTurnsPerNode ??
        projectGuardrails?.maxTurnsPerThread ??
        undefined;
      const activeRunCount = projection.runs.filter(
        (candidate) => candidate.status !== "cancelled" && candidate.status !== "rolled_back",
      ).length;
      let guardrailExceeded = false;
      if (
        effectiveMaxTurns !== undefined &&
        (state === "waiting" || state === "needs_report") &&
        activeRunCount >= effectiveMaxTurns
      ) {
        state = "failed";
        guardrailExceeded = true;
      }
      const terminalFailureKind = guardrailExceeded
        ? ("guardrail" as const)
        : state === "failed" || state === "interrupted" || state === "needs_report"
          ? classifyFailureKind({
              state,
              failureClass: failure?.failure.class ?? null,
              interruptReason,
            })
          : undefined;
      const isTerminalState =
        state === "completed" ||
        state === "failed" ||
        state === "interrupted" ||
        state === "cancelled";
      n = {
        ...rest,
        ...(question?.runId === run.id && state === "waiting" ? { question } : {}),
        state,
        runId: run.id,
        ...(isTerminalState ? { completedAt: nowIso } : {}),
        ...(terminalFailureKind ? { failureKind: terminalFailureKind } : {}),
        result: guardrailExceeded
          ? `节点已达到单节点最大运行回合数（${activeRunCount}/${effectiveMaxTurns}）。`
          : state === "completed" && !result
            ? (n.submission?.summary ?? "")
            : result,
        stage: guardrailExceeded
          ? "已达到单节点运行回合上限"
          : stopped
            ? run.status === "completed"
              ? "回合先结束，已取消后续调度"
              : state === "cancelled"
                ? "已停止"
                : "停止期间运行失败"
            : submitted && run.status !== "completed"
              ? "已收件，自动收尾完成"
              : n.verifiedRunId === run.id
                ? "节点自检通过"
                : terminalFailureKind === "timeout"
                  ? "运行超时，已自动中断"
                  : "本轮已结束",
      };
      if (
        n.state === "needs_report" &&
        automationHooks.taskGraphAutoNudgeNeedsReport &&
        (n.nudgeCount ?? 0) < automationHooks.taskGraphMaxNudges &&
        n.child &&
        !guardrailExceeded
      ) {
        const nudgeBudget = yield* checkGraphBudget(g);
        if (!nudgeBudget.ok) {
          n = {
            ...n,
            state: "failed",
            failureKind: "budget_exceeded",
            completedAt: nowIso,
            stage: "已达到任务图预算上限，停止自动追问",
            result: nudgeBudget.message,
          };
        } else {
          if (nudgeBudget.warning && !g.budgetWarningSent) {
            g = yield* put({ ...g, budgetWarningSent: true });
          }
          const nudged = yield* threads
            .sendToThread({
              projectId: g.projectId,
              threadId: n.child,
              commandId: CommandId.make(`graph:nudge:${keyed(g, n)}:${run.id}`),
              messageId: MessageId.make(`graph-nudge:${keyed(g, n)}:${run.id}`),
              mode: "queue",
              createdBy: "system",
              creationSource: "server",
              attachments: [],
              text: GRAPH_NEEDS_REPORT_NUDGE_INSTRUCTIONS,
            })
            .pipe(Effect.option);
          if (Option.isSome(nudged)) {
            const { failureKind: _fk, completedAt: _ca, ...runningRest } = n;
            n = {
              ...runningRest,
              state: "running",
              runId: nudged.value.run.id,
              nudgeCount: (n.nudgeCount ?? 0) + 1,
              stage: "未提交成果，已自动在原线程追问补交",
            };
          }
        }
      }
      if (n.state === "completed") {
        n = yield* enforceReadOnlyAttempt(g, node, n, nowIso);
      }
      if (n.state === "completed" && node.verifier && n.child && n.verifiedRunId !== run.id) {
        const verifyCwd =
          node.workspace !== "shared"
            ? ((yield* threads.getThreadShell(n.child).pipe(Effect.orElseSucceed(() => null)))
                ?.worktreePath ?? (yield* rootContext(g)).root)
            : (yield* rootContext(g)).root;
        const { completedAt: _ca, failureKind: _fk, ...verifyingRest } = n;
        const verifyingAttempt: GraphAttempt = {
          ...verifyingRest,
          state: "running",
          runId: run.id,
          verifyingRunId: run.id,
          stage: "正在执行节点自检…",
        };
        g = yield* put(setNode(g, verifyingAttempt));
        yield* startAgentVerifier(
          { projectId: g.projectId, threadId: g.threadId },
          node,
          verifyingAttempt,
          run.id,
          verifyCwd,
        );
        continue;
      }
      if (n.state === "completed" && node.workspace !== "shared") {
        n = yield* capture(g, n);
      }
      if (n.state === "completed")
        n = yield* publish(g, n).pipe(
          Effect.catch((e) =>
            Effect.succeed({
              ...n,
              state: "handoff_failed" as const,
              failureKind: "handoff_failed" as const,
              completedAt: nowIso,
              result: e.message.slice(0, 8000),
            }),
          ),
        );
      if (
        (n.state === "failed" || n.state === "interrupted" || n.state === "needs_report") &&
        n.failureKind &&
        shouldAutoRetry(node, n, n.failureKind)
      ) {
        const delaySeconds = retryDelaySeconds(node, n.attempt);
        n = {
          ...n,
          nextRetryAt: DateTime.formatIso(DateTime.add(now, { seconds: delaySeconds })),
          stage: `等待自动重试（${delaySeconds}s 后）`,
        };
      }
      g = yield* put(setNode(g, n));
      if (
        n.state === "completed" &&
        (node.role === "review" || node.role === "test") &&
        n.submission?.verdict === "changes_requested" &&
        node.revision
      ) {
        let reviewReason = n.submission.summary;
        if (n.child) {
          const [reportRow] = yield* sql<{
            body: string;
          }>`SELECT body FROM task_graph_reports WHERE child_id=${n.child} AND report_key=${n.submission.key} AND run_id=${n.submission.runId}`.pipe(
            Effect.orElseSucceed(() => []),
          );
          if (reportRow?.body) {
            const parsed = yield* decodeReport(reportRow.body).pipe(Effect.option);
            if (Option.isSome(parsed)) {
              reviewReason = [parsed.value.summary, parsed.value.body].filter(Boolean).join("\n\n");
            }
          }
        }
        const revised = yield* triggerCrossNodeRevision(
          g,
          node,
          "changes_requested",
          reviewReason,
          nowIso,
        );
        if (revised.triggered) {
          return yield* advanceAgain(revised.graph);
        }
        g = yield* put(
          setNode(g, {
            ...n,
            stage: `审查未通过（${revised.reason}）`.slice(0, 160),
          }),
        );
      }
      if (
        ["failed", "interrupted", "conflict", "handoff_failed"].includes(n.state) &&
        n.nextRetryAt === undefined &&
        node.policy?.onExhausted === "skip_dependents"
      ) {
        g = yield* put(markSkippedDependents(g, node.id, nowIso));
      }
    }
    if (
      g.plan.nodes.some(
        (node) =>
          g.attempts.some((n) => n.id === node.id && n.state === "pending") && isReady(g, node),
      )
    )
      return yield* advanceAgain(g);
    const phase = g.attempts.every((n) => n.state === "completed" || n.state === "skipped")
      ? "completed"
      : g.attempts.some(
            (n) =>
              ["running", "waiting", "needs_report", "starting", "cancelling"].includes(n.state) ||
              n.nextRetryAt !== undefined,
          )
        ? "active"
        : "blocked";
    if (g.phase !== phase) {
      g = yield* put({ ...g, phase });
      if ((phase === "blocked" || phase === "completed") && Option.isSome(outboundNotifications)) {
        const failedCount = g.attempts.filter((n) =>
          ["failed", "interrupted", "conflict", "handoff_failed"].includes(n.state),
        ).length;
        const waitingCount = g.attempts.filter((n) =>
          ["waiting", "waiting_approval", "needs_report", "awaiting_artifact"].includes(n.state),
        ).length;
        yield* outboundNotifications.value
          .notify({
            event: phase === "completed" ? "task_graph.completed" : "task_graph.blocked",
            threadId: g.threadId,
            projectId: g.projectId,
            title: g.plan.goal,
            summary:
              phase === "completed"
                ? `Task graph completed (${g.attempts.filter((n) => n.state === "completed").length}/${g.attempts.length} nodes completed).`
                : `Task graph needs operator action (${waitingCount} waiting, ${failedCount} failed).`,
          })
          .pipe(Effect.ignore);
      }
      if (phase === "completed" && Option.isSome(customAutomations)) {
        const graphCwd = yield* rootContext(g).pipe(
          Effect.map((ctx) => ctx.root),
          Effect.orElseSucceed(() => g.parentCheckout ?? null),
        );
        if (graphCwd) {
          yield* customAutomations.value
            .runForTaskGraphCompleted({
              projectId: g.projectId,
              threadId: g.threadId,
              cwd: graphCwd,
              goal: g.plan.goal,
            })
            .pipe(
              Effect.asVoid,
              Effect.catchCause((cause) =>
                Effect.logWarning("Failed to execute custom task-graph completion automations", {
                  projectId: g.projectId,
                  threadId: g.threadId,
                  cause,
                }),
              ),
              Effect.forkIn(scope),
            );
        }
      }
      if (phase === "completed" && typeof knowledge.evaluateTaskGraphForKnowledge === "function") {
        yield* knowledge
          .evaluateTaskGraphForKnowledge({
            projectId: g.projectId,
            threadId: g.threadId,
            goal: g.plan.goal,
          })
          .pipe(
            Effect.asVoid,
            Effect.catchCause((cause) =>
              Effect.logWarning("Failed to evaluate completed task graph for project knowledge", {
                projectId: g.projectId,
                threadId: g.threadId,
                cause,
              }),
            ),
            Effect.forkIn(scope),
          );
      }
    }
    return g;
  });
  function advanceAgain(g: GraphRecord): Effect.Effect<GraphRecord, GraphError> {
    return advance(g);
  }
  const locked = <A, E, R>(a: GraphAddress, e: Effect.Effect<A, E, R>) =>
    withWorkspaceLease(ref(a), e);
  // Antigravity/ACP turns can stay open after `task_graph_report(submit)` finishes; settle them after a grace window.
  const schedulePostSubmitSettle = (
    address: GraphAddress,
    child: ThreadId,
    runId: RunId,
  ): Effect.Effect<void> =>
    Effect.suspend(() => {
      const timerKey = `${child}:${runId}`;
      if (postSubmitTimers.has(timerKey)) return Effect.void;
      postSubmitTimers.add(timerKey);
      return Effect.sleep(POST_SUBMIT_SETTLE_DELAY).pipe(
        Effect.andThen(
          locked(
            address,
            Effect.gen(function* () {
              const g = yield* load(address);
              const n = g?.attempts.find((candidate) => candidate.child === child);
              if (!g || !n || n.state !== "running" || n.submission?.runId !== runId) {
                return;
              }
              const records = yield* threads
                .getThreadRecords(child, ["runs"])
                .pipe(Effect.orElseSucceed(() => null));
              const currentRun = records?.runs.find((candidate) => candidate.id === runId);
              if (!currentRun || Threads.isTerminalRunStatus(currentRun.status)) return;
              const shell = yield* threads
                .getThreadShell(child)
                .pipe(Effect.orElseSucceed(() => null));
              if (
                shell?.activeRunId === runId &&
                shell.pendingRuntimeRequest !== null &&
                shell.pendingRuntimeRequest.blocking !== false &&
                shell.pendingRuntimeRequest.kind !== "dynamic_tool_call"
              ) {
                return;
              }
              yield* threads
                .interruptThread({
                  projectId: address.projectId,
                  threadId: child,
                  commandId: CommandId.make(`graph:settle-submit:${keyed(g, n)}:${runId}`),
                  runId,
                  reason: "任务图节点成果已收件，自动结束本轮。",
                })
                .pipe(Effect.ignore);
            }),
          ).pipe(Effect.ignore),
        ),
        Effect.ensuring(Effect.sync(() => postSubmitTimers.delete(timerKey))),
        Effect.forkIn(scope),
        Effect.asVoid,
      );
    });
  const acceptReport = Effect.fn("TaskGraph.acceptReport")(function* (
    child: ThreadId,
    runId: RunId,
    input: GraphReportInput,
  ) {
    const location = yield* owner(child);
    if (!location || location.prior) return yield* fail("此线程不是当前任务图节点。");
    return yield* locked(
      location.address,
      Effect.gen(function* () {
        const g = yield* load(location.address),
          n = g?.attempts.find((v) => v.child === child);
        if (!g || !n || !g.completionRule) return yield* fail("此尝试不能提交成果。");
        const body = yield* encodeReport(input).pipe(Effect.mapError(storageError));
        const [existing] = yield* sql<{
          body: string;
          run_id: string;
        }>`SELECT body,run_id FROM task_graph_reports WHERE child_id=${child} AND report_key=${input.key}`.pipe(
          Effect.mapError(storageError),
        );
        if (existing) {
          if (existing.body !== body || existing.run_id !== runId)
            return yield* fail("报告键已用于其他内容。");
          return { key: input.key, status: "received" as const };
        }
        const records = yield* threads
          .getThreadRecords(child, ["runs"])
          .pipe(Effect.mapError(storageError));
        const latest = records.runs.findLast((v) => v.status !== "queued");
        if (
          !latest ||
          latest.id !== runId ||
          Threads.isTerminalRunStatus(latest.status) ||
          !["running", "waiting", "needs_report", "starting"].includes(n.state) ||
          n.submission ||
          n.question?.runId === runId
        )
          return yield* fail("只能在本节点的当前活动回合报告一次结果或问题。");
        if (input.action === "submit" && !input.summary?.trim())
          return yield* fail("提交成果需要摘要。");
        if (input.action === "ask" && input.body.length > 8000)
          return yield* fail("问题不能超过 8000 个字符。");
        const planNode = g.plan.nodes.find((candidate) => candidate.id === n.id);
        const verdict =
          input.action === "submit" &&
          (planNode?.role === "review" ||
            (planNode?.role === "test" && planNode.revision !== undefined))
            ? deriveReviewVerdict({ summary: input.summary, body: input.body })
            : undefined;
        const updated: GraphAttempt =
          input.action === "ask"
            ? {
                ...n,
                state: "waiting",
                stage: "等你回答",
                runId,
                question: { key: input.key, text: input.body, runId },
              }
            : {
                ...n,
                state: "running",
                stage: "已收件，等待本轮结束",
                runId,
                submission: {
                  key: input.key,
                  summary: input.summary!,
                  runId,
                  ...(verdict === undefined ? {} : { verdict }),
                },
              };
        yield* sql
          .withTransaction(
            Effect.gen(function* () {
              yield* sql`INSERT INTO task_graph_reports(child_id,report_key,run_id,body) VALUES(${child},${input.key},${runId},${body})`.pipe(
                Effect.mapError(storageError),
              );
              yield* writeRecord(setNode(g, updated));
            }),
          )
          .pipe(Effect.mapError((e) => (e._tag === "GraphError" ? e : storageError())));
        yield* PubSub.publish(changes, g.threadId);
        if (input.action === "submit") {
          yield* schedulePostSubmitSettle(location.address, child, runId);
        }
        return { key: input.key, status: "received" as const };
      }),
    );
  });
  const reportAsAgent = Effect.fn("TaskGraph.reportAsAgent")(function* (
    caller: McpThreadCaller,
    input: GraphReportInput,
  ) {
    const shell = yield* threads
      .getThreadShell(caller.threadId)
      .pipe(Effect.mapError(storageError));
    if (!shell?.activeRunId || shell.providerInstanceId !== caller.providerInstanceId)
      return yield* fail("调用者没有活动运行。");
    const records = yield* threads
      .getThreadRecords(caller.threadId, ["runs", "providerThreads"], {
        runIds: [shell.activeRunId],
      })
      .pipe(Effect.mapError(storageError));
    const run = records.runs[0],
      session = records.providerThreads.find(
        (v) => v.id === run?.providerThreadId,
      )?.providerSessionId;
    if (
      !run ||
      !session ||
      !(yield* sessions.ownsMcpCredential({
        providerSessionId: session,
        threadId: caller.threadId,
        credentialId: caller.providerSessionId,
      }))
    )
      return yield* fail("当前凭据不属于该节点运行。");
    return yield* acceptReport(caller.threadId, run.id, input);
  });
  const change = Effect.fn("TaskGraph.change")(function* (input: GraphChange) {
    return yield* locked(
      input,
      Effect.gen(function* () {
        const ctx = yield* rootContext(input),
          old = yield* load(input),
          action = input.action;
        const lastChange = hash(yield* encodeChange(input).pipe(Effect.mapError(storageError)));
        if (old?.lastChange === lastChange) return old;
        if (action.type !== "answer" && input.revision !== (old?.revision ?? 0))
          return yield* fail("任务图已更新，请刷新后再操作。");
        if ("plan" in action) {
          if (yield* owner(input.threadId))
            return yield* fail("此线程属于已有任务图，请在父线程查看或复制为新草稿。");
          if (old && old.phase !== "draft") return yield* fail("运行中的图不能修改。");
          const g: GraphRecord = {
            projectId: input.projectId,
            threadId: input.threadId,
            revision: input.revision,
            phase: "draft",
            completionRule: "explicit",
            generation: 1,
            plan: action.plan,
            attempts: [],
            lastChange,
          };
          if (action.type === "save") {
            yield* root(g);
            return yield* put(g);
          }
          const issueDetail = graphPlanIssueDetail(action.plan);
          if (issueDetail) {
            return yield* fail(
              graphPlanIssue(action.plan) ?? "任务图配置无效。",
              planIssueErrorCode(issueDetail.code),
            );
          }
          const ceiling = ctx.parent?.runtimeMode ?? g.plan.mode;
          if (runtimeModeRank(g.plan.mode) > runtimeModeRank(ceiling))
            return yield* fail("运行模式不能高于父线程。");
          const entry =
            (yield* settings.getSettings.pipe(Effect.mapError(storageError)))
              .projectSettingsOverrides[g.projectId] ?? {};
          const attempts: GraphAttempt[] = [];
          for (const node of g.plan.nodes) {
            attempts.push(yield* resolve(g, node, g.plan, g.plan.mode, undefined, entry, attempts));
          }
          const agentNodes = g.plan.nodes.filter((node) => graphNodeKind(node) === "agent");
          if (
            action.promptDigest === undefined &&
            agentNodes.length > 0 &&
            (entry.agentRoleInputs !== undefined ||
              g.plan.projectContext !== undefined ||
              agentNodes.some(
                (node) =>
                  node.roleValues !== undefined ||
                  entry.agentRoles?.some(
                    (role) => role.id === node.role && role.prompt.includes("{{"),
                  ),
              ))
          )
            return yield* fail("请使用支持角色模板的客户端重新预览发送内容，再启动任务图。");
          if (
            action.promptDigest !== undefined &&
            action.promptDigest !==
              rolePromptDigest(
                attempts
                  .filter((n) => (n.nodeKind ?? "agent") === "agent")
                  .map((n) => [n.id, n.rolePrompt]),
              )
          ) {
            return yield* fail("角色模板或项目变量已更新。请重新预览发送内容，再启动任务图。");
          }
          const isolated = g.plan.nodes.some((n) => n.workspace !== "shared");
          if (isolated && (yield* folders.isScratchProject(g.projectId)))
            return yield* fail("独立 worktree 需要 Git 项目；临时项目请改用共享工作区。");
          const base = isolated ? yield* git.head(ctx.root) : undefined;
          if (base && ctx.root !== ctx.projectRoot) yield* git.requireBase(ctx.projectRoot, base);
          yield* root(g);
          return yield* advance(
            yield* put({
              ...g,
              attempts,
              phase: "active",
              ...(base
                ? { base, parentCheckout: ctx.root, parentBranch: yield* git.branch(ctx.root) }
                : {}),
            }),
          );
        }
        if (!old || old.phase === "draft") return yield* fail("任务图尚未启动。");
        if (action.type === "update_budget") {
          if (old.phase === "completed") return yield* fail("任务图已完成，无需调整预算。");
          const {
            maxCostUsd: _oldCost,
            maxTotalTokens: _oldTokens,
            budgetSoftAlertPercent: _oldSoft,
            ...basePlan
          } = old.plan;
          const nextSoft = action.budgetSoftAlertPercent ?? old.plan.budgetSoftAlertPercent;
          const nextPlan: GraphPlan = {
            ...basePlan,
            ...(action.maxCostUsd !== null ? { maxCostUsd: action.maxCostUsd } : {}),
            ...(action.maxTotalTokens !== null ? { maxTotalTokens: action.maxTotalTokens } : {}),
            ...(nextSoft !== undefined ? { budgetSoftAlertPercent: nextSoft } : {}),
          };
          const { budgetWarningSent: _clearedWarning, ...baseRecord } = old;
          let candidate: GraphRecord = {
            ...baseRecord,
            plan: nextPlan,
            lastChange,
          };
          const resumeBlocked = action.resumeBlockedNodes !== false;
          const archived: GraphAttempt[] = [];
          if (resumeBlocked) {
            const budgetCheck = yield* checkGraphBudget(candidate);
            if (!budgetCheck.ok) {
              return yield* fail(
                `新预算上限仍低于当前累计消耗：${budgetCheck.message}`,
                "GRAPH_GUARDRAIL_EXCEEDED",
              );
            }
            if (budgetCheck.warning) {
              candidate = { ...candidate, budgetWarningSent: true };
            }
            const resumedNodeIds: string[] = [];
            const nextAttempts = candidate.attempts.map((attempt): GraphAttempt => {
              if (attempt.state !== "failed" || attempt.failureKind !== "budget_exceeded") {
                return attempt;
              }
              resumedNodeIds.push(attempt.id);
              if (attempt.child) {
                archived.push(attempt);
                const planNode = nextPlan.nodes.find((item) => item.id === attempt.id);
                const kind = planNode ? graphNodeKind(planNode) : (attempt.nodeKind ?? "agent");
                return {
                  id: attempt.id,
                  ...(kind === "agent" ? {} : { nodeKind: kind }),
                  model: attempt.model,
                  rolePrompt: attempt.rolePrompt,
                  ...(attempt.renderedRolePrompt ? { renderedRolePrompt: true } : {}),
                  roleLabel: attempt.roleLabel,
                  mode: attempt.mode,
                  attempt: attempt.attempt + 1,
                  state: "pending",
                  stage: "预算已调整，重新排队执行",
                };
              }
              const {
                completedAt: _ca,
                failureKind: _fk,
                result: _res,
                nextRetryAt: _nr,
                ...cleanAttempt
              } = attempt;
              return {
                ...cleanAttempt,
                state: "pending",
                stage: "预算已调整，等待继续执行",
              };
            });
            candidate = { ...candidate, attempts: nextAttempts };
            for (const nodeId of resumedNodeIds) {
              candidate = resetSkippedDependents(candidate, nodeId);
            }
            if (resumedNodeIds.length > 0) {
              candidate = {
                ...candidate,
                phase: "active",
                generation: old.generation + 1,
              };
            }
          }
          const saved = yield* put(candidate, archived.length > 0 ? archived : undefined);
          return resumeBlocked ? yield* advance(saved) : saved;
        }
        if (!old.completionRule && (action.type !== "cancel" || old.phase === "completed"))
          return yield* fail("历史运行没有显式交接，请复制为新草稿。");
        const n = old.attempts.find((a) => a.id === action.node);
        const planNode = old.plan.nodes.find((candidate) => candidate.id === action.node);
        if (!n || !planNode) return yield* fail("节点不存在。");
        const nodeKind = graphNodeKind(planNode);
        let updated: GraphAttempt;
        if (action.type === "approve") {
          if (nodeKind !== "approval_gate" || n.state !== "waiting_approval") {
            return yield* fail("只有等待审批的人工审批节点可以执行通过操作。");
          }
          const requiredChecklist = planNode.approvalChecklist ?? [];
          const checkedSet = new Set(action.checkedItems ?? []);
          if (requiredChecklist.some((item) => !checkedSet.has(item))) {
            return yield* fail("请先勾选所有必填审批检查项再通过。");
          }
          const nowIso = DateTime.formatIso(yield* DateTime.now);
          const approvalRecord = {
            decision: "approved" as const,
            ...(action.note?.trim() ? { note: action.note.trim() } : {}),
            ...(action.checkedItems?.length ? { checkedItems: action.checkedItems } : {}),
            at: nowIso,
          };
          const summary = action.note?.trim()
            ? `审批通过：${action.note.trim()}`
            : "操作人已通过人工审批。";
          const content = formatApprovalHandoffMarkdown(planNode, approvalRecord);
          let approved: GraphAttempt = {
            ...n,
            state: "completed",
            approval: approvalRecord,
            completedAt: nowIso,
            stage: "已通过审批",
            ...(n.inputSha ? { sha: n.inputSha } : {}),
          };
          approved = yield* publishGateHandoff(
            old,
            planNode,
            approved,
            summary,
            content,
            "user",
          ).pipe(
            Effect.catch((e) =>
              Effect.succeed({
                ...approved,
                state: "handoff_failed" as const,
                failureKind: "handoff_failed" as const,
                result: e.message.slice(0, 8000),
              }),
            ),
          );
          updated = approved;
        } else if (action.type === "reject") {
          if (nodeKind !== "approval_gate" || n.state !== "waiting_approval") {
            return yield* fail("只有等待审批的人工审批节点可以执行驳回操作。");
          }
          const nowIso = DateTime.formatIso(yield* DateTime.now);
          const rejectedAttempt: GraphAttempt = {
            ...n,
            state: "failed",
            failureKind: "approval_rejected",
            approval: {
              decision: "rejected",
              note: action.reason,
              at: nowIso,
            },
            completedAt: nowIso,
            stage: "审批已驳回",
            result: action.reason,
          };
          const savedRejected = yield* put({
            ...setNode(old, rejectedAttempt),
            generation: old.generation + 1,
            lastChange,
          });
          if (planNode.revision) {
            const revised = yield* triggerCrossNodeRevision(
              savedRejected,
              planNode,
              "rejected",
              action.reason,
              nowIso,
            );
            if (revised.triggered) {
              return yield* advance(revised.graph);
            }
            const exhausted = yield* put(
              setNode(savedRejected, {
                ...rejectedAttempt,
                stage: `审批已驳回（${revised.reason}）`.slice(0, 160),
              }),
            );
            return yield* advance(exhausted);
          }
          return yield* advance(savedRejected);
        } else if (action.type === "answer") {
          if (
            !n.child ||
            n.attempt !== action.attempt ||
            n.runId !== action.runId ||
            (n.state !== "needs_report" && !(n.state === "waiting" && n.question))
          )
            return yield* fail("此问题已处理或需要响应原生请求。");
          const { runs } = yield* threads
            .getThreadRecords(n.child, ["runs"])
            .pipe(Effect.mapError(storageError));
          if (runs.at(-1)?.id !== action.runId) return yield* fail("节点已有新的回复。");
          const sent = yield* threads
            .sendToThread({
              projectId: old.projectId,
              threadId: n.child,
              commandId: CommandId.make(`graph:answer:${keyed(old, n)}:${action.runId}`),
              messageId: MessageId.make(`graph-answer:${keyed(old, n)}:${action.runId}`),
              mode: "queue",
              createdBy: "user",
              creationSource: "server",
              attachments: [],
              text: action.text,
            })
            .pipe(Effect.mapError((e) => fail(e.message)));
          const { question: _question, ...rest } = n;
          updated = { ...rest, state: "running", stage: "已发送回复", runId: sent.run.id };
        } else if (
          action.type === "cancel" &&
          [
            "pending",
            "running",
            "waiting",
            "waiting_approval",
            "needs_report",
            "handoff_failed",
            "cancelling",
            "starting",
            "conflict",
            "awaiting_artifact",
          ].includes(n.state)
        ) {
          if (nodeKind === "command_gate" && n.state === "running") {
            yield* interruptGateFiber(commandGateKey(old.threadId, n.id, n.attempt));
            updated = {
              ...n,
              stopRequest: (n.stopRequest ?? 0) + 1,
              stage: "操作人已取消检查",
              completedAt: DateTime.formatIso(yield* DateTime.now),
              state: "cancelled",
            };
          } else if (n.verifyingRunId && n.state === "running") {
            yield* interruptGateFiber(
              agentVerifyKey(old.threadId, n.id, n.attempt, n.verifyingRunId),
            );
            const { verifyingRunId: _vr, ...withoutVerifying } = n;
            updated = {
              ...withoutVerifying,
              stopRequest: (n.stopRequest ?? 0) + 1,
              stage: "操作人已取消节点自检",
              completedAt: DateTime.formatIso(yield* DateTime.now),
              state: "cancelled",
            };
          } else if (nodeKind === "approval_gate" && n.state === "waiting_approval") {
            updated = {
              ...n,
              stopRequest: (n.stopRequest ?? 0) + 1,
              stage: "操作人已取消审批",
              completedAt: DateTime.formatIso(yield* DateTime.now),
              state: "cancelled",
            };
          } else {
            if (n.child && n.submission && n.state !== "cancelling") {
              const { runs } = yield* threads
                .getThreadRecords(n.child, ["runs"], { runIds: [n.submission.runId] })
                .pipe(Effect.mapError(storageError));
              if (runs[0]?.status === "completed" && n.state === "running")
                return yield* advance(old);
            }
            updated = {
              ...n,
              stopRequest: (n.stopRequest ?? 0) + 1,
              stage: "操作人已请求取消",
              state: ["pending", "conflict", "awaiting_artifact", "handoff_failed"].includes(
                n.state,
              )
                ? "cancelled"
                : "cancelling",
            };
          }
        } else if (
          action.type === "resume" &&
          n.child &&
          ["failed", "interrupted", "cancelled"].includes(n.state)
        ) {
          const planNode = old.plan.nodes.find((candidate) => candidate.id === n.id);
          if (!planNode) return yield* fail("节点不存在。");
          if (!isReady(old, planNode)) return yield* fail("前置节点尚未全部完成，不能从断点继续。");
          const childShell = yield* threads
            .getThreadShell(n.child)
            .pipe(Effect.mapError(storageError));
          if (!childShell || childShell.projectId !== old.projectId)
            return yield* fail("原节点线程不可用，请点击「重新开始」发起新尝试。");
          if (planNode.workspace !== "shared") {
            const worktreePath = childShell.worktreePath;
            const worktreeExists = worktreePath
              ? yield* fs.exists(worktreePath).pipe(Effect.orElseSucceed(() => false))
              : false;
            if (!worktreePath || !worktreeExists)
              return yield* fail("原节点工作区目录不可用，请点击「重新开始」重建工作区。");
            if (!old.parentCheckout) return yield* fail("缺少父工作区，请点击「重新开始」。");
            yield* git.verifyCheckout(old.parentCheckout, worktreePath);
            if (!n.inputSha)
              return yield* fail("原节点缺少输入代码基线，请点击「重新开始」重建工作区。");
            const parents = planNode.after.map((id) => old.attempts.find((a) => a.id === id)!);
            const commits = parents.flatMap((p) => (p.sha ? [p.sha] : []));
            const baseConsistent =
              planNode.workspace === "worktree" && commits.length <= 1
                ? n.inputSha === (commits[0] ?? old.base)
                : yield* git.hasAncestors(worktreePath, n.inputSha, [
                    ...(old.base ? [old.base] : []),
                    ...commits,
                  ]);
            if (!baseConsistent)
              return yield* fail(
                "前置节点已产出新版本代码，不能继续旧工作区；请点击「重新开始」基于最新代码重跑。",
              );
            if (!(yield* git.hasAncestors(worktreePath, "HEAD", [n.inputSha])))
              return yield* fail(
                "原节点工作区提交历史已偏离输入基线；请点击「重新开始」重建工作区。",
              );
          }
          if (n.submission) {
            const nowIso = DateTime.formatIso(yield* DateTime.now);
            if (planNode.verifier && n.verifiedRunId !== n.submission.runId) {
              const checked = yield* enforceReadOnlyAttempt(
                old,
                planNode,
                { ...n, state: "completed" },
                nowIso,
              );
              if (checked.state !== "completed") {
                updated = checked;
              } else {
                const {
                  completedAt: _ca,
                  failureKind: _fk,
                  verifyingRunId: _vr,
                  nextRetryAt: _nr,
                  ...runningRest
                } = checked;
                updated = {
                  ...runningRest,
                  state: "running",
                  runId: n.submission.runId,
                  verifyRound: 0,
                  stage: "正在重新执行节点自检…",
                };
              }
            } else {
              let settled: GraphAttempt = {
                ...n,
                state: "completed",
                result: n.submission.summary,
                stage: "已沿用收件成果完成",
              };
              settled = yield* enforceReadOnlyAttempt(old, planNode, settled, nowIso);
              if (settled.state === "completed" && planNode.workspace !== "shared") {
                settled = yield* capture(old, settled);
              }
              if (settled.state === "completed") {
                settled = yield* publish(old, settled).pipe(
                  Effect.catch((e) =>
                    Effect.succeed({
                      ...settled,
                      state: "handoff_failed" as const,
                      result: e.message.slice(0, 8000),
                    }),
                  ),
                );
              }
              updated = settled;
            }
          } else {
            const sent = yield* threads
              .sendToThread({
                projectId: old.projectId,
                threadId: n.child,
                commandId: CommandId.make(`graph:resume:${keyed(old, n)}:${old.generation + 1}`),
                messageId: MessageId.make(`graph-resume:${keyed(old, n)}:${old.generation + 1}`),
                mode: "queue",
                createdBy: "user",
                creationSource: "server",
                attachments: [],
                text: GRAPH_RESUME_INSTRUCTIONS,
              })
              .pipe(Effect.mapError((e) => fail(e.message)));
            const { question: _question, stopRequest: _stopRequest, ...rest } = n;
            updated = {
              ...rest,
              state: "running",
              stage: "已从断点继续执行",
              runId: sent.run.id,
            };
          }
        } else if (action.type === "retry" && n.state === "handoff_failed")
          updated =
            nodeKind === "agent"
              ? { ...(yield* publish(old, n)), state: "completed" }
              : {
                  ...(yield* publishGateHandoff(
                    old,
                    planNode,
                    n,
                    n.verification?.summary ?? n.approval?.note ?? "已通过",
                    n.verification
                      ? formatVerificationReportMarkdown(planNode, n.verification)
                      : n.approval
                        ? formatApprovalHandoffMarkdown(planNode, n.approval)
                        : (n.result ?? ""),
                    nodeKind === "approval_gate" ? "user" : "agent",
                  )),
                  state: "completed",
                };
        else if (
          action.type === "retry" &&
          ["failed", "interrupted", "cancelled", "conflict", "skipped"].includes(n.state)
        ) {
          updated =
            n.state === "conflict"
              ? { ...n, state: "starting" }
              : {
                  id: n.id,
                  ...(nodeKind === "agent" ? {} : { nodeKind }),
                  model: n.model,
                  rolePrompt: n.rolePrompt,
                  ...(n.renderedRolePrompt ? { renderedRolePrompt: true } : {}),
                  roleLabel: n.roleLabel,
                  mode: n.mode,
                  attempt: n.attempt + 1,
                  state: "pending",
                };
        } else if (action.type === "capture" && n.state === "awaiting_artifact") {
          if (!n.submission) return yield* fail("旧任务图未记录显式成果，请复制为新草稿。");
          const captured = yield* capture(old, n, action.include);
          // Rechecking a blocked checkout does not start a new graph generation or wake its parent.
          if (captured.state === "awaiting_artifact")
            return yield* put({ ...setNode(old, captured), lastChange });
          updated = yield* publish(old, captured).pipe(
            Effect.catch((e) =>
              Effect.succeed({
                ...captured,
                state: "handoff_failed" as const,
                result: e.message,
              }),
            ),
          );
        } else return yield* fail("当前节点状态不允许该操作。");
        const withUpdated =
          action.type === "retry" || action.type === "resume"
            ? resetSkippedDependents(setNode(old, updated), action.node)
            : setNode(old, updated);
        return yield* advance(
          yield* put(
            {
              ...withUpdated,
              phase: "active",
              generation: old.generation + 1,
              lastChange,
            },
            updated.attempt !== n.attempt ? n : undefined,
          ),
        );
      }),
    );
  });
  const apply = Effect.fn("TaskGraph.apply")(function* (input: GraphApply) {
    return yield* locked(
      input,
      Effect.gen(function* () {
        const g = yield* load(input);
        if (!g || !g.base) return yield* fail("图中没有代码成果。");
        const node = g.plan.nodes.find((n) => n.id === input.node),
          n = g.attempts.find((n) => n.id === input.node);
        if (
          node?.workspace !== "integrated" ||
          n?.state !== "completed" ||
          n.sha !== input.sha ||
          n.inputSha !== input.sha
        )
          return yield* fail("请先完成对该集成版本的审查。");
        if (g.applied === input.sha) return g;
        if (g.revision !== input.revision) return yield* fail("任务图已更新，请重新核对。");
        const cwd = (yield* rootContext(g)).root;
        if (cwd !== g.parentCheckout)
          return yield* fail("父线程已切换工作区或分支，请重新集成和审查。");
        yield* git.apply(cwd, g.base, input.sha, g.parentBranch);
        return yield* put({ ...g, applied: input.sha });
      }),
    );
  });
  const watch = (a: GraphAddress) =>
    Stream.unwrap(
      Effect.gen(function* () {
        const sub = yield* PubSub.subscribe(changes);
        const location = yield* owner(a.threadId);
        const address = location?.address.projectId === a.projectId ? location.address : a;
        const read = load(address).pipe(
          Effect.flatMap((g) =>
            Effect.gen(function* () {
              if (!g || address === a) return g;
              const viewedAttempt =
                g.attempts.find((n) => n.child === a.threadId) ?? (yield* owner(a.threadId))?.prior;
              return viewedAttempt ? { ...g, viewedAttempt } : null;
            }),
          ),
        );
        return Stream.concat(
          Stream.fromEffect(read),
          Stream.fromSubscription(sub).pipe(
            Stream.filter((id) => id === address.threadId),
            Stream.mapEffect(() => read),
          ),
        );
      }),
    );
  const recover = (a: GraphAddress): Effect.Effect<void> =>
    locked(a, load(a).pipe(Effect.flatMap((g) => (g ? advance(g) : Effect.void)))).pipe(
      Effect.retry({
        while: (e) => e.reason === "storage",
        schedule: Schedule.spaced("2 seconds"),
      }),
      Effect.catchCause((cause) => Effect.logError("Task graph recovery failed", cause)),
      Effect.asVoid,
    );
  const sweepWatchdog = Effect.gen(function* () {
    const now = yield* DateTime.now;
    const nowMs = DateTime.toEpochMillis(now);
    const currentSettings = yield* settings.getSettings.pipe(Effect.orElseSucceed(() => null));
    const rows = yield* sql<{
      readonly project_id: string;
      readonly thread_id: string;
    }>`SELECT project_id,thread_id FROM task_graphs WHERE phase='active'`.pipe(
      Effect.orElseSucceed(() => []),
    );
    for (const row of rows) {
      const address: GraphAddress = {
        projectId: yield* decodeProject(row.project_id).pipe(
          Effect.orElseSucceed(() => null as never),
        ),
        threadId: ThreadId.make(row.thread_id),
      };
      if (!address.projectId) continue;
      yield* locked(
        address,
        Effect.gen(function* () {
          let g = yield* load(address);
          if (!g || g.phase !== "active") return;
          const projectGuardrails =
            currentSettings?.projectSettingsOverrides[g.projectId]?.executionGuardrails ??
            currentSettings?.executionGuardrails;
          let needsAdvance = false;
          for (const node of g.plan.nodes) {
            const currentAttempt: GraphAttempt | undefined = g.attempts.find(
              (candidate) => candidate.id === node.id,
            );
            if (!currentAttempt) continue;
            if (
              currentAttempt.nextRetryAt !== undefined &&
              Date.parse(currentAttempt.nextRetryAt) <= nowMs
            ) {
              const retryBudget: GraphBudgetCheckResult = yield* checkGraphBudget(g);
              if (!retryBudget.ok) {
                const { nextRetryAt: _nr, ...blockedRest } = currentAttempt;
                g = yield* put(
                  setNode(g, {
                    ...blockedRest,
                    state: "failed",
                    failureKind: "budget_exceeded",
                    completedAt: DateTime.formatIso(now),
                    stage: "已达到任务图预算上限，取消自动重试",
                    result: retryBudget.message,
                  }),
                );
                needsAdvance = true;
                continue;
              }
              const useFallback =
                (currentAttempt.failureKind === "usage_limit" ||
                  currentAttempt.failureKind === "provider_error") &&
                node.policy?.fallbackModel !== undefined &&
                !currentAttempt.fallbackUsed;
              const promoted: GraphAttempt = {
                id: currentAttempt.id,
                model: useFallback ? node.policy!.fallbackModel! : currentAttempt.model,
                rolePrompt: currentAttempt.rolePrompt,
                ...(currentAttempt.renderedRolePrompt ? { renderedRolePrompt: true } : {}),
                roleLabel: currentAttempt.roleLabel,
                mode: currentAttempt.mode,
                attempt: currentAttempt.attempt + 1,
                state: "pending",
                ...(useFallback || currentAttempt.fallbackUsed ? { fallbackUsed: true } : {}),
                stage: useFallback ? "已切换到备用模型自动重试" : "已触发自动重试",
              };
              g = yield* put(setNode(g, promoted), currentAttempt);
              needsAdvance = true;
              continue;
            }
            const timeoutMinutes =
              node.policy?.timeoutMinutes ??
              g.plan.maxWallClockMinutes ??
              projectGuardrails?.maxRunWallClockMinutes ??
              null;
            if (
              timeoutMinutes !== null &&
              (currentAttempt.state === "running" || currentAttempt.state === "starting") &&
              currentAttempt.startedAt &&
              currentAttempt.child &&
              currentAttempt.runId &&
              nowMs - Date.parse(currentAttempt.startedAt) >= timeoutMinutes * 60_000
            ) {
              yield* threads
                .interruptThread({
                  projectId: g.projectId,
                  threadId: currentAttempt.child,
                  commandId: CommandId.make(`graph:timeout:${keyed(g, currentAttempt)}`),
                  runId: currentAttempt.runId,
                  reason: NODE_TIMEOUT_REASON,
                })
                .pipe(Effect.ignore);
            }
          }
          if (needsAdvance) {
            yield* advance(g);
          }
        }),
      ).pipe(Effect.catchCause((cause) => Effect.logError("Task graph watchdog failed", cause)));
    }
  }).pipe(Effect.withSpan("TaskGraph.sweepWatchdog"));

  const start = forkParked(
    Effect.gen(function* () {
      if (Option.isSome(scheduler)) {
        yield* scheduler.value.register("task-graph-watchdog", sweepWatchdog);
      }
      const afterSequence = yield* events.latestSequence();
      const rows = yield* sql<{
        project_id: string;
        thread_id: string;
      }>`SELECT project_id,thread_id FROM task_graphs WHERE phase='active'`;
      for (const r of rows)
        yield* recover({
          projectId: yield* decodeProject(r.project_id),
          threadId: ThreadId.make(r.thread_id),
        });
      yield* events.stream({ afterSequence, eventType: "run.updated" }).pipe(
        Stream.merge(events.stream({ afterSequence, eventType: "runtime-request.updated" })),
        Stream.merge(
          events
            .stream({ afterSequence, eventType: "turn-item.updated" })
            .pipe(
              Stream.filter(
                ({ event }) =>
                  event.type === "turn-item.updated" &&
                  event.payload.type === "run_interrupt_request" &&
                  !!event.payload.unresponsiveAt,
              ),
            ),
        ),
        Stream.runForEach(({ event }) =>
          Effect.gen(function* () {
            if (
              event.type === "runtime-request.updated" &&
              event.payload.kind === "dynamic_tool_call"
            )
              return;
            const [row] = yield* sql<{
              project_id: string;
              thread_id: string;
            }>`SELECT g.project_id,g.thread_id FROM task_graph_children c JOIN task_graphs g ON g.thread_id=c.thread_id WHERE c.child_id=${event.threadId} AND c.prior_json IS NULL AND g.phase IN ('active','blocked')`;
            if (row)
              yield* recover({
                projectId: yield* decodeProject(row.project_id),
                threadId: ThreadId.make(row.thread_id),
              });
          }),
        ),
      );
    }).pipe(
      Effect.tapError((c) => Effect.logError("Task graph event stream interrupted", c)),
      Effect.retry(Schedule.spaced("2 seconds")),
      Effect.catchCause((c) => Effect.logError("Task graph worker stopped", c)),
    ),
  );
  const diff = Effect.fn("TaskGraph.diff")(function* (a: GraphDiffInput) {
    const g = yield* load(a),
      n = g?.attempts.find((v) => v.id === a.node);
    const sha =
      n?.sha ??
      (g?.plan.nodes.find((v) => v.id === a.node)?.workspace === "integrated"
        ? n?.inputSha
        : undefined);
    if (!g?.base || !sha || !g.parentCheckout) return yield* fail("尚无可审阅的固定版本。");
    if ((yield* rootContext(g)).root !== g.parentCheckout)
      return yield* fail("父线程已切换工作区。");
    return yield* git.diff(g.parentCheckout, g.base, sha);
  });
  const readResultFile = Effect.fn("TaskGraph.readResultFile")(function* (
    input: GraphResultFileInput,
  ) {
    if (!isGraphResultFilePath(input.path)) return yield* fail("文件引用必须是仓库相对路径。");
    const graph = yield* load(input);
    if (!graph) return yield* fail("任务图不可用。");
    const [row] = yield* sql<{
      child_id: string;
      prior_json: string | null;
    }>`SELECT child_id,prior_json FROM task_graph_children WHERE thread_id=${input.threadId} AND node_id=${input.node} AND attempt=${input.attempt}`.pipe(
      Effect.mapError(storageError),
    );
    const attempt = row?.prior_json
      ? yield* decodeAttempt(row.prior_json).pipe(Effect.mapError(storageError))
      : graph.attempts.find((node) => node.id === input.node && node.attempt === input.attempt);
    const isGateAttempt = attempt !== undefined && (attempt.nodeKind ?? "agent") !== "agent";
    if (
      !attempt ||
      (!isGateAttempt && (!attempt.child || attempt.child !== row?.child_id)) ||
      attempt.handoff?.historyId !== input.historyId
    )
      return yield* fail("节点尝试或已提交的报告版本不可用。");
    if (!attempt.sha || !graph.parentCheckout) return yield* fail("该节点未固定代码版本。");
    const context = yield* rootContext(graph);
    if (!context.parent || context.root !== graph.parentCheckout)
      return yield* fail("固定版本所在的原工作区不可用。");
    const report = yield* knowledge
      .read(attempt.handoff, graph.threadId)
      .pipe(Effect.mapError(() => fail("已提交的报告版本不可用。")));
    if (!graphResultReferences(report.content).some((reference) => reference.path === input.path))
      return yield* fail("该文件不在此报告的引用中。");
    return {
      path: input.path,
      sha: attempt.sha,
      text: yield* git.readResultFile(graph.parentCheckout, attempt.sha, input.path),
    };
  });
  const generateDraft = Effect.fn("TaskGraph.generateDraft")(function* (
    input: GraphGenerateDraftInput,
  ) {
    if (Option.isNone(textGeneration)) {
      return yield* fail("当前环境未启用模型文本生成服务。");
    }
    const ctx = yield* rootContext(input);
    const project = Option.getOrUndefined(
      yield* projects.getById(input.projectId).pipe(Effect.mapError(storageError)),
    );
    if (!project) return yield* fail("项目不存在。");
    const entry = (yield* settings.getSettings.pipe(Effect.mapError(storageError)))
      .projectSettingsOverrides[input.projectId];
    const roles = availableGraphRoles(entry?.agentRoles);
    const initialProviders = yield* providers.getProviders;
    const enabledByInstance = new Map<string, boolean>();
    for (const provider of initialProviders) {
      enabledByInstance.set(
        provider.instanceId,
        yield* threads.isProviderInstanceEnabledForProject({
          projectId: input.projectId,
          instanceId: provider.instanceId,
        }),
      );
    }
    const probeNowMs = DateTime.toEpochMillis(yield* DateTime.now);
    const isQuotaStale = (provider: ServerProvider) => {
      if (provider.usageLimits?.unavailable?.reason === "unsupported") return false;
      if (!provider.usageLimits || provider.usageLimits.unavailable) return true;
      const checkedMs = Date.parse(provider.usageLimits.checkedAt);
      return !Number.isFinite(checkedMs) || probeNowMs - checkedMs >= DRAFT_QUOTA_STALE_MS;
    };
    const refreshedUsageByInstance = new Map<string, ServerProvider["usageLimits"]>();
    if (Option.isSome(providerInstances)) {
      const staleCandidates = initialProviders.filter(
        (provider) =>
          enabledByInstance.get(provider.instanceId) === true &&
          delegationConstraints({ ...provider, enabled: true }, true).length === 0 &&
          isQuotaStale(provider),
      );
      yield* Effect.forEach(
        staleCandidates,
        (provider) =>
          Effect.gen(function* () {
            const instance = yield* providerInstances.value.getInstance(provider.instanceId);
            if (!instance?.snapshot.refreshUsage) return;
            yield* instance.snapshot.refreshUsage.pipe(
              Effect.timeoutOption(DRAFT_QUOTA_REFRESH_TIMEOUT),
              Effect.ignoreCause,
            );
            const refreshed = yield* instance.snapshot.getSnapshot.pipe(
              Effect.orElseSucceed(() => undefined),
            );
            if (refreshed?.usageLimits) {
              refreshedUsageByInstance.set(provider.instanceId, refreshed.usageLimits);
            }
          }),
        { concurrency: "unbounded", discard: true },
      );
    }
    const latestProviders =
      refreshedUsageByInstance.size > 0
        ? (yield* providers.getProviders).map((provider) => {
            const refreshedLimits = refreshedUsageByInstance.get(provider.instanceId);
            return refreshedLimits ? { ...provider, usageLimits: refreshedLimits } : provider;
          })
        : initialProviders;
    const nowMs = DateTime.toEpochMillis(yield* DateTime.now);
    const availableModels: AvailablePlannerModel[] = [];
    let totalEligibleModelsBeforeQuota = 0;
    for (const provider of latestProviders) {
      if (enabledByInstance.get(provider.instanceId) !== true) continue;
      const adapterOption = yield* Effect.option(adapters.get(provider.instanceId));
      if (Option.isNone(adapterOption)) continue;
      if (delegationConstraints({ ...provider, enabled: true }, true).length > 0) continue;
      const capabilities = yield* adapterOption.value
        .getCapabilities()
        .pipe(Effect.orElseSucceed(() => null));
      if (!capabilities?.tools.supportsMcpTools) continue;
      for (const model of provider.models) {
        totalEligibleModelsBeforeQuota += 1;
        if (exhaustedUsageWindow(provider, nowMs, model.slug) !== undefined) continue;
        availableModels.push({
          instanceId: provider.instanceId,
          providerName: provider.displayName ?? provider.instanceId,
          slug: model.slug,
          name: model.name,
        });
      }
    }
    const requestedProvider = latestProviders.find((p) => p.instanceId === input.model.instanceId);
    const requestedEnabled =
      requestedProvider !== undefined &&
      enabledByInstance.get(requestedProvider.instanceId) === true;
    if (
      !requestedProvider ||
      !requestedEnabled ||
      !requestedProvider.models.some((m) => m.slug === input.model.model) ||
      delegationConstraints({ ...requestedProvider, enabled: true }, true).length > 0
    ) {
      return yield* fail(`所选规划模型 ${input.model.model} 在当前项目中不可用。`);
    }
    if (exhaustedUsageWindow(requestedProvider, nowMs, input.model.model) !== undefined) {
      return yield* fail(
        `所选规划模型 ${input.model.model} 额度已用尽，请切换其他可用模型或等待额度重置。`,
      );
    }
    if (totalEligibleModelsBeforeQuota > 0 && availableModels.length === 0) {
      return yield* fail(
        "当前项目所有可用于任务图节点的模型额度均已用尽，请等待额度重置或启用其他可用模型后再试。",
      );
    }
    const defaultModel: ModelSelection = availableModels.some(
      (m) => m.instanceId === input.model.instanceId && m.slug === input.model.model,
    )
      ? input.model
      : availableModels[0]
        ? { instanceId: availableModels[0].instanceId, model: availableModels[0].slug }
        : input.model;
    const isScratchProject = yield* folders.isScratchProject(input.projectId);
    const projectSnapshot = yield* collectProjectSnapshot(ctx.root).pipe(
      Effect.provideService(FileSystem.FileSystem, fs),
      Effect.provideService(Path.Path, pathService),
    );
    const prompt = buildTaskGraphDraftPrompt({
      userPrompt: input.prompt,
      projectTitle: project.title,
      projectSnapshot,
      savedProjectContext: entry?.agentRoleInputs?.context,
      roles,
      models: availableModels,
      defaultModel,
      isScratchProject,
    });
    const generated = yield* textGeneration.value
      .generateTaskGraphDraft({
        cwd: ctx.root,
        prompt,
        modelSelection: input.model,
      })
      .pipe(
        Effect.mapError((cause) =>
          fail(cause.detail || "模型生成任务图草稿失败，请检查所选模型是否可用。"),
        ),
      );
    return yield* normalizeGeneratedTaskGraphPlan(generated, {
      userPrompt: input.prompt,
      defaultModel,
      mode: input.mode,
      roles,
      models: availableModels,
      isScratchProject,
    });
  });
  const clearDraft = Effect.fn("TaskGraph.clearDraft")(function* (address: GraphAddress) {
    return yield* locked(
      address,
      Effect.gen(function* () {
        const existing = yield* load(address);
        if (!existing) return;
        if (existing.phase !== "draft") {
          return yield* fail("已启动的任务图不能清空。");
        }
        yield* sql`DELETE FROM task_graphs WHERE thread_id=${address.threadId} AND project_id=${address.projectId} AND phase='draft'`.pipe(
          Effect.mapError(storageError),
        );
        yield* PubSub.publish(changes, address.threadId);
      }),
    );
  });
  return {
    change,
    apply,
    watch,
    subscribeChanges: PubSub.subscribe(changes),
    start,
    recover,
    sweepWatchdog,
    diff,
    readResultFile,
    load,
    acceptReport,
    reportAsAgent,
    generateDraft,
    clearDraft,
    awaitPendingGates,
  };
});
export class TaskGraphService extends Context.Service<
  TaskGraphService,
  Effect.Success<typeof make>
>()("agentrouter/orchestration-v2/TaskGraphService") {}
export const layer = Layer.effect(TaskGraphService, make);
