import {
  CommandId,
  GraphError,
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
  type GraphNode,
  type GraphPlan,
  type ModelSelection,
  type RuntimeMode,
} from "@agentrouter/contracts";
import { rolePromptDigest } from "@agentrouter/shared/rolePromptDigest";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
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
import * as Providers from "../provider/ProviderRegistry.ts";
import * as Settings from "../serverSettings.ts";
import { forkParked } from "../serverActivation.ts";
import { withWorkspaceLease } from "../workspace/workspaceLease.ts";
import * as Events from "./EventSink.ts";
import { OrchestratorV2 } from "./Orchestrator.ts";
import * as Launch from "./ThreadLaunchService.ts";
import { ProviderAdapterRegistryV2 } from "./ProviderAdapterRegistry.ts";
import * as Threads from "./ThreadManagementService.ts";
import { taskDeliveryDigest as hash } from "./taskDeliveryStorage.ts";
import { makeGraphGit } from "./taskGraphGit.ts";

const fail = (message: string) => new GraphError({ message });
const storageError = () => new GraphError({ reason: "storage", message: "无法读写任务图记录。" });
const decode = Schema.decodeUnknownEffect(Schema.fromJsonString(GraphRecord));
const encode = Schema.encodeEffect(Schema.fromJsonString(GraphRecord));
const encodeChange = Schema.encodeEffect(Schema.fromJsonString(GraphChange));
const encodeAttempt = Schema.encodeEffect(Schema.fromJsonString(GraphAttempt));
const decodeProject = Schema.decodeEffect(GraphRecord.fields.projectId);
const keyed = (g: GraphAddress, n: GraphAttempt) =>
  hash(JSON.stringify([g.projectId, g.threadId, n.id, n.attempt]));
const ref = (g: GraphAddress) => `task-graph:${hash(JSON.stringify([g.projectId, g.threadId]))}`;
const setNode = (g: GraphRecord, next: GraphAttempt): GraphRecord => ({
  ...g,
  attempts: g.attempts.map((n) => (n.id === next.id ? next : n)),
});
const isReady = (g: GraphRecord, n: GraphNode) =>
  n.after.every((id) => g.attempts.some((a) => a.id === id && a.state === "completed"));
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
  const folders = yield* ManagedProjectFolders;
  const orchestrator = yield* OrchestratorV2,
    scope = yield* Effect.scope;
  const resuming = new Set<string>();
  const load = Effect.fn("TaskGraph.load")(function* (a: GraphAddress) {
    const [row] = yield* sql<{
      body: string;
    }>`SELECT body FROM task_graphs WHERE thread_id=${a.threadId} AND project_id=${a.projectId}`;
    return row ? yield* decode(row.body) : null;
  }, Effect.mapError(storageError));
  const put = Effect.fn("TaskGraph.put")(function* (g: GraphRecord, previous?: GraphAttempt) {
    const next = { ...g, revision: g.revision + 1 };
    const body = yield* encode(next).pipe(Effect.mapError(storageError));
    yield* sql
      .withTransaction(
        Effect.gen(function* () {
          const rows =
            yield* sql`INSERT INTO task_graphs(thread_id, project_id, revision, phase, body) VALUES(${g.threadId},${g.projectId},${next.revision},${g.phase},${body}) ON CONFLICT(thread_id) DO UPDATE SET revision=excluded.revision,phase=excluded.phase,body=excluded.body WHERE project_id=excluded.project_id AND revision=${g.revision} RETURNING revision`;
          if (!rows.length) return yield* fail("任务图已更新，请重新打开。");
          for (const n of g.attempts)
            if (n.child && n.state === "starting")
              yield* sql`INSERT OR IGNORE INTO task_graph_children(child_id,thread_id,node_id,attempt) VALUES(${n.child},${g.threadId},${n.id},${n.attempt})`;
          if (previous?.child)
            yield* sql`UPDATE task_graph_children SET prior_json=${yield* encodeAttempt(previous)} WHERE child_id=${previous.child}`;
        }),
      )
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
  const resolve = Effect.fn("TaskGraph.resolve")(function* (
    a: GraphAddress,
    node: GraphNode,
    plan: GraphPlan,
    ceiling: RuntimeMode,
    frozen?: GraphAttempt,
    project?: ProjectSettingsOverrides,
  ) {
    const entry =
      project ??
      (yield* settings.getSettings.pipe(Effect.mapError(storageError))).projectSettingsOverrides[
        a.projectId
      ];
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
    const model: ModelSelection = frozen?.model ?? node.model ?? role.defaultModel ?? plan.model;
    const provider = (yield* providers.getProviders).find((p) => p.instanceId === model.instanceId);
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
      return { ...n, state: "running", dispatched: true } satisfies GraphAttempt;
    }
    yield* resolve(g, node, g.plan, parent.runtimeMode, n);
    const parents = node.after.map((id) => g.attempts.find((a) => a.id === id)!);
    const commits = parents.flatMap((p) => (p.sha ? [p.sha] : []));
    const integrated =
      (node.workspace === "integrated" || (node.workspace === "worktree" && commits.length > 1)) &&
      g.base
        ? yield* git.prepare(cwd, keyed(g, n), g.base, commits)
        : undefined;
    const inputSha =
      integrated?.sha ?? (node.workspace === "worktree" ? (commits[0] ?? g.base) : undefined);
    if (inputSha && !n.inputSha) yield* put(setNode(g, { ...n, inputSha }));
    if (n.inputSha && n.inputSha !== inputSha)
      return yield* fail("节点输入版本已改变，不能继续旧尝试。");
    const text = [
      n.rolePrompt,
      ...(n.renderedRolePrompt ? [] : [`总目标：${g.plan.goal}`, `当前节点：${node.task}`]),
      ...parents.map(
        (p) =>
          `前置 ${p.id}（${p.child}，版本 ${p.sha ?? "无"}）：\n${(p.result ?? "").slice(0, 2000)}`,
      ),
    ].join("\n\n");
    yield* launches
      .launch({
        commandId: CommandId.make(msg),
        threadId: n.child,
        projectId: g.projectId,
        title: node.title,
        modelSelection: n.model,
        runtimeMode: n.mode,
        interactionMode: parent.interactionMode,
        graphLineage: {
          parentThreadId: g.threadId,
          rootThreadId: parent.lineage.rootThreadId,
          relationshipToParent: "subagent",
        },
        ...(parent.linkOrigin ? { linkOrigin: parent.linkOrigin } : {}),
        workspaceStrategy:
          integrated && node.workspace === "integrated"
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
      ...n,
      state: "running",
      dispatched: true,
      ...(inputSha ? { inputSha } : {}),
    } satisfies GraphAttempt;
  });
  const capture = Effect.fn("TaskGraph.capture")(function* (
    g: GraphRecord,
    n: GraphAttempt,
    include?: readonly string[],
  ) {
    if (!n.child || !n.inputSha) return yield* fail("没有可固定的工作区。");
    const shell = yield* threads.getThreadShell(n.child).pipe(Effect.mapError(storageError));
    if (!shell?.worktreePath || shell.projectId !== g.projectId)
      return yield* fail("节点工作区不可用。");
    if (!g.parentCheckout) return yield* fail("缺少父工作区。");
    yield* git.verifyCheckout(g.parentCheckout, shell.worktreePath);
    const integrated = g.plan.nodes.find((node) => node.id === n.id)?.workspace === "integrated";
    const files = yield* git.files(shell.worktreePath);
    if (integrated && (files.length || (yield* git.head(shell.worktreePath)) !== n.inputSha))
      return yield* fail("审查工作区已改变，请恢复已审版本或重新集成。");
    if (files.length && include === undefined)
      return {
        ...n,
        state: "awaiting_artifact",
        files: files.slice(0, 200),
      } satisfies GraphAttempt;
    if (files.length > 200 || (include && files.some((f) => !n.files?.includes(f))))
      return yield* fail("文件列表已改变或超出 200 个。请在子线程中整理并提交后再固定。");
    const sha = yield* git.capture(shell.worktreePath, n.inputSha, keyed(g, n), include);
    const { files: _files, ...rest } = n;
    return { ...rest, sha, state: "completed" } satisfies GraphAttempt;
  });
  const advance = Effect.fn("TaskGraph.advance")(function* (
    initial: GraphRecord,
  ): Effect.fn.Return<GraphRecord, GraphError> {
    let g = initial;
    if (g.phase === "draft") return g;
    for (const node of g.plan.nodes) {
      let n = g.attempts.find((a) => a.id === node.id)!;
      if (n.state === "pending" && isReady(g, node)) {
        n = { ...n, state: "starting", child: ThreadId.make(`graph-${keyed(g, n)}`) };
        g = yield* put(setNode(g, n));
      }
      if (n.state === "starting") {
        n = yield* launchNode(g, node, n).pipe(
          Effect.catch((e) =>
            Effect.succeed<GraphAttempt>({
              ...n,
              state: e.reason === "conflict" ? "conflict" : "failed",
              result: e.message.slice(0, 8000),
            }),
          ),
        );
        g = (yield* load(g)) ?? g;
        g = yield* put(setNode(g, n));
      }
      if (!n.child || (n.state !== "running" && n.state !== "waiting" && n.state !== "cancelling"))
        continue;
      if (n.state === "cancelling") {
        if (!(yield* threads.getThreadShell(n.child).pipe(Effect.mapError(storageError)))) {
          g = yield* put(setNode(g, { ...n, state: "cancelled" }));
          continue;
        }
        yield* threads
          .dispatch({
            type: "thread.stop",
            threadId: n.child,
            commandId: CommandId.make(`graph:stop:${keyed(g, n)}`),
          })
          .pipe(Effect.mapError((e) => fail(e.message)));
      }
      const projection = yield* threads
        .getThreadRecords(n.child, ["runs"])
        .pipe(Effect.mapError(storageError));
      let run = projection.runs.find(
        (r) => r.userMessageId === MessageId.make(`graph-${keyed(g, n)}`),
      );
      for (const candidate of projection.runs)
        if (
          run &&
          candidate.ordinal > run.ordinal &&
          (candidate.restartContinuationOfRunId === run.id ||
            candidate.usageLimitContinuationOfRunId === run.id)
        )
          run = candidate;
      if (
        !run ||
        !["completed", "failed", "cancelled", "rolled_back", "interrupted"].includes(run.status)
      ) {
        if (n.state !== "cancelling" && run) {
          const shell =
            run.status === "waiting"
              ? undefined
              : yield* threads.getThreadShell(n.child).pipe(Effect.mapError(storageError));
          const request = shell?.activeRunId === run.id ? shell.pendingRuntimeRequest : null;
          const state =
            run.status === "waiting" ||
            (request && request.blocking !== false && request.kind !== "dynamic_tool_call")
              ? "waiting"
              : "running";
          if (n.state !== state) g = yield* put(setNode(g, { ...n, state }));
        }
        continue;
      }
      if (n.state !== "cancelling" && (yield* orchestrator.restartContinuationPending(run))) {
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
      const { messages } = yield* threads
        .getThreadRecords(n.child, ["messages"], {
          messageRoles: ["assistant"],
          messageRunIds: [run.id],
        })
        .pipe(Effect.mapError(storageError));
      const result =
        messages
          .filter((m) => !m.streaming)
          .at(-1)
          ?.text.slice(0, 8000) ?? "";
      n = {
        ...n,
        result,
        state:
          n.state === "cancelling"
            ? "cancelled"
            : run.status === "completed"
              ? "completed"
              : run.status === "cancelled"
                ? "cancelled"
                : run.status === "failed"
                  ? "failed"
                  : "interrupted",
      };
      if (n.state === "completed" && node.workspace !== "shared") {
        n = yield* capture(g, n).pipe(
          Effect.catch((e) =>
            Effect.succeed<GraphAttempt>({
              ...n,
              state: "awaiting_artifact",
              result: [result, e.message].join("\n").slice(-8000),
            }),
          ),
        );
      }
      g = yield* put(setNode(g, n));
    }
    if (
      g.plan.nodes.some(
        (node) =>
          g.attempts.some((n) => n.id === node.id && n.state === "pending") && isReady(g, node),
      )
    )
      return yield* advanceAgain(g);
    const phase = g.attempts.every((n) => n.state === "completed")
      ? "completed"
      : g.attempts.some((n) => ["running", "waiting", "starting", "cancelling"].includes(n.state))
        ? "active"
        : "blocked";
    if (g.phase !== phase) g = yield* put({ ...g, phase });
    const token = `${g.generation}:${phase}`;
    if (phase !== "active" && g.notified !== token) {
      yield* root(g);
      const id = `${ref(g)}:notice:${token}`;
      yield* threads
        .sendToThread({
          projectId: g.projectId,
          threadId: g.threadId,
          commandId: CommandId.make(id),
          messageId: MessageId.make(id),
          mode: "queue",
          createdBy: "system",
          creationSource: "server",
          attachments: [],
          text: `任务图${phase === "completed" ? "已完成" : "需要处理"}：${g.plan.goal}\n${g.attempts.map((n) => `${n.id}：${n.state} ${n.child ?? ""} ${n.result?.slice(0, 800) ?? ""}`).join("\n")}`,
        })
        .pipe(Effect.mapError((e) => fail(e.message)));
      g = yield* put({ ...g, notified: token });
    }
    return g;
  });
  function advanceAgain(g: GraphRecord): Effect.Effect<GraphRecord, GraphError> {
    return advance(g);
  }
  const locked = <A, E, R>(a: GraphAddress, e: Effect.Effect<A, E, R>) =>
    withWorkspaceLease(ref(a), e);
  const change = Effect.fn("TaskGraph.change")(function* (input: GraphChange) {
    return yield* locked(
      input,
      Effect.gen(function* () {
        const ctx = yield* rootContext(input),
          old = yield* load(input),
          action = input.action;
        const lastChange = hash(yield* encodeChange(input).pipe(Effect.mapError(storageError)));
        if (old?.lastChange === lastChange) return old;
        if (input.revision !== (old?.revision ?? 0))
          return yield* fail("任务图已更新，请刷新后再操作。");
        if ("plan" in action) {
          if (old && old.phase !== "draft") return yield* fail("运行中的图不能修改。");
          const g: GraphRecord = {
            projectId: input.projectId,
            threadId: input.threadId,
            revision: input.revision,
            phase: "draft",
            generation: 1,
            plan: action.plan,
            attempts: [],
            lastChange,
          };
          if (action.type === "save") {
            yield* root(g);
            return yield* put(g);
          }
          const issue = graphPlanIssue(action.plan);
          if (issue) return yield* fail(issue);
          const ceiling = ctx.parent?.runtimeMode ?? g.plan.mode;
          if (runtimeModeRank(g.plan.mode) > runtimeModeRank(ceiling))
            return yield* fail("运行模式不能高于父线程。");
          const entry =
            (yield* settings.getSettings.pipe(Effect.mapError(storageError)))
              .projectSettingsOverrides[g.projectId] ?? {};
          const attempts = yield* Effect.forEach(g.plan.nodes, (node) =>
            resolve(g, node, g.plan, g.plan.mode, undefined, entry),
          );
          if (
            action.promptDigest === undefined &&
            (entry.agentRoleInputs !== undefined ||
              g.plan.projectContext !== undefined ||
              g.plan.nodes.some(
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
            action.promptDigest !== rolePromptDigest(attempts.map((n) => [n.id, n.rolePrompt]))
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
        const n = old.attempts.find((a) => a.id === action.node);
        if (!n) return yield* fail("节点不存在。");
        let updated: GraphAttempt;
        if (
          action.type === "cancel" &&
          ["pending", "running", "waiting", "starting", "conflict", "awaiting_artifact"].includes(
            n.state,
          )
        )
          updated = {
            ...n,
            state: ["pending", "conflict", "awaiting_artifact"].includes(n.state)
              ? "cancelled"
              : "cancelling",
          };
        else if (
          action.type === "retry" &&
          ["failed", "interrupted", "cancelled", "conflict"].includes(n.state)
        ) {
          updated =
            n.state === "conflict"
              ? { ...n, state: "starting" }
              : {
                  id: n.id,
                  model: n.model,
                  rolePrompt: n.rolePrompt,
                  ...(n.renderedRolePrompt ? { renderedRolePrompt: true } : {}),
                  roleLabel: n.roleLabel,
                  mode: n.mode,
                  attempt: n.attempt + 1,
                  state: "pending",
                };
        } else if (action.type === "capture" && n.state === "awaiting_artifact")
          updated = yield* capture(old, n, action.include);
        else return yield* fail("当前节点状态不允许该操作。");
        return yield* advance(
          yield* put(
            {
              ...setNode(old, updated),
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
        return Stream.concat(
          Stream.fromEffect(load(a)),
          Stream.fromSubscription(sub).pipe(
            Stream.filter((id) => id === a.threadId),
            Stream.mapEffect(() => load(a)),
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
  const start = forkParked(
    Effect.gen(function* () {
      const afterSequence = yield* events.latestSequence();
      const rows = yield* sql<{
        project_id: string;
        thread_id: string;
      }>`SELECT project_id,thread_id FROM task_graphs WHERE phase='active' OR (phase IN ('blocked','completed') AND coalesce(json_extract(body,'$.notified'),'') != (json_extract(body,'$.generation') || ':' || phase))`;
      for (const r of rows)
        yield* recover({
          projectId: yield* decodeProject(r.project_id),
          threadId: ThreadId.make(r.thread_id),
        });
      yield* events.stream({ afterSequence, eventType: "run.updated" }).pipe(
        Stream.merge(events.stream({ afterSequence, eventType: "runtime-request.updated" })),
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
            }>`SELECT g.project_id,g.thread_id FROM task_graph_children c JOIN task_graphs g ON g.thread_id=c.thread_id WHERE c.child_id=${event.threadId} AND c.prior_json IS NULL AND g.phase='active'`;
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
  return { change, apply, watch, start, diff, load };
});
export class TaskGraphService extends Context.Service<
  TaskGraphService,
  Effect.Success<typeof make>
>()("agentrouter/orchestration-v2/TaskGraphService") {}
export const layer = Layer.effect(TaskGraphService, make);
