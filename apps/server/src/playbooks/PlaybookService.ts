import {
  CommandId,
  Playbook,
  PlaybookError,
  PlaybookId,
  PlaybookInputField,
  PlaybookPlanTemplate,
  PlaybookRepoFile,
  PlaybookSlug,
  ThreadId,
  extractPlaybookPlaceholders,
  graphNodeKind,
  graphPlanIssue,
  playbookCommandVerifiers,
  projectAgentRole,
  renderAgentRole,
  renderPlaybookPlanTemplate,
  slugifyPlaybookName,
  validatePlaybookInputValues,
  type GraphRecord,
  type ModelSelection,
  type PlaybookDeleteInput,
  type PlaybookDeleteResult,
  type PlaybookExportRepoInput,
  type PlaybookExportRepoResult,
  type PlaybookLaunchInput,
  type PlaybookListInput,
  type PlaybookListResult,
  type PlaybookNodeTemplate,
  type PlaybookRef,
  type PlaybookUpsertInput,
  type ProjectId,
  type RuntimeMode,
} from "@agentrouter/contracts";
import { playbookCommandDigest } from "@agentrouter/shared/playbookCommandDigest";
import { rolePromptDigest } from "@agentrouter/shared/rolePromptDigest";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as SqlClient from "effect/sql/SqlClient";

import { delegationConstraints } from "../mcp/delegatedTaskModes.ts";
import { ProviderAdapterRegistryV2 } from "../orchestration-v2/ProviderAdapterRegistry.ts";
import { TaskGraphService } from "../orchestration-v2/TaskGraphService.ts";
import * as ThreadLaunchService from "../orchestration-v2/ThreadLaunchService.ts";
import * as ThreadManagement from "../orchestration-v2/ThreadManagementService.ts";
import * as Projects from "../project/ProjectService.ts";
import * as Providers from "../provider/ProviderRegistry.ts";
import * as ServerSettings from "../serverSettings.ts";
import {
  frameUntrustedWebhookValue,
  untrustedWebhookFooter,
} from "../scheduledTasks/webhookTemplate.ts";

const REPO_PLAYBOOKS_REL_DIR = ".agentrouter/playbooks";

const PlaybookBodySchema = Schema.Struct({
  inputs: Schema.Array(PlaybookInputField),
  plan: PlaybookPlanTemplate,
});

const decodeBodyJson = Schema.decodeUnknownEffect(Schema.fromJsonString(PlaybookBodySchema));
const encodeBodyJson = Schema.encodeEffect(Schema.fromJsonString(PlaybookBodySchema));
const decodeRepoFileJson = Schema.decodeUnknownEffect(Schema.fromJsonString(PlaybookRepoFile));
const encodeRepoFile = Schema.encodeEffect(PlaybookRepoFile);
const decodeProjectId = Schema.decodeUnknownEffect(Playbook.fields.projectId);
const decodeSlug = Schema.decodeUnknownOption(PlaybookSlug);

interface PlaybookRow {
  readonly playbook_id: string;
  readonly scope: string;
  readonly project_id: string | null;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly body_json: string;
  readonly created_at: string;
  readonly updated_at: string;
}

const fail = (message: string) => new PlaybookError({ message });
const formatPrettyJson = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

export interface PlaybookLaunchOptions {
  readonly untrustedFrameId?: string | undefined;
}

export class PlaybookService extends Context.Service<
  PlaybookService,
  {
    readonly list: (input: PlaybookListInput) => Effect.Effect<PlaybookListResult, PlaybookError>;
    readonly get: (input: {
      readonly projectId?: ProjectId | undefined;
      readonly ref: PlaybookRef;
    }) => Effect.Effect<Playbook, PlaybookError>;
    readonly upsert: (input: PlaybookUpsertInput) => Effect.Effect<Playbook, PlaybookError>;
    readonly delete: (
      input: PlaybookDeleteInput,
    ) => Effect.Effect<PlaybookDeleteResult, PlaybookError>;
    readonly exportToRepo: (
      input: PlaybookExportRepoInput,
    ) => Effect.Effect<PlaybookExportRepoResult, PlaybookError>;
    readonly launch: (
      input: PlaybookLaunchInput,
      options?: PlaybookLaunchOptions,
    ) => Effect.Effect<GraphRecord, PlaybookError>;
  }
>()("agentrouter/playbooks/PlaybookService") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const random = yield* SecureRandom.SecureRandom;
  const projects = yield* Projects.ProjectService;
  const providers = yield* Providers.ProviderRegistry;
  const adapters = yield* ProviderAdapterRegistryV2;
  const threads = yield* ThreadManagement.ThreadManagementService;
  const threadLaunch = yield* Effect.serviceOption(ThreadLaunchService.ThreadLaunchService);
  const settings = yield* ServerSettings.ServerSettingsService;
  const taskGraphs = yield* TaskGraphService;

  const decodeRow = Effect.fnUntraced(function* (row: PlaybookRow) {
    const body = yield* decodeBodyJson(row.body_json).pipe(
      Effect.mapError(() => fail("模板内容损坏，无法解码。")),
    );
    const projectId = yield* decodeProjectId(row.project_id).pipe(
      Effect.mapError(() => fail("模板所属项目 ID 无效。")),
    );
    return {
      id: PlaybookId.make(row.playbook_id),
      source: "db" as const,
      scope: row.scope === "global" ? ("global" as const) : ("project" as const),
      projectId,
      slug: row.slug,
      name: row.name,
      description: row.description,
      inputs: [...body.inputs],
      plan: body.plan,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    } satisfies Playbook;
  });

  const validatePlaybookDefinition = (
    inputs: readonly PlaybookInputField[],
    plan: PlaybookPlanTemplate,
  ): string | undefined => {
    const seenNames = new Set<string>();
    for (const field of inputs) {
      if (seenNames.has(field.name)) return `参数名重复：${field.name}。`;
      seenNames.add(field.name);
      if (field.type === "enum" && (!field.options || field.options.length === 0)) {
        return `枚举参数「${field.label}」至少需要配置一个可选项。`;
      }
      if (field.pattern) {
        try {
          const compiled = new RegExp(field.pattern);
          void compiled;
        } catch {
          return `参数「${field.label}」的正则校验格式无效。`;
        }
      }
    }
    const referenced = extractPlaybookPlaceholders(plan);
    for (const name of referenced) {
      if (!seenNames.has(name)) {
        return `模板引用了未声明的参数 {{input.${name}}}，请在参数列表中声明。`;
      }
    }
    const sampleValues = Object.fromEntries(
      inputs.map((field) => [field.name, field.defaultValue?.trim() || "sample"]),
    );
    const placeholderModel: ModelSelection = {
      instanceId: "codex" as ModelSelection["instanceId"],
      model: "placeholder",
    };
    const rendered = renderPlaybookPlanTemplate(plan, sampleValues, {
      defaultModel: placeholderModel,
    });
    return graphPlanIssue(rendered);
  };

  const isWithinRoot = (rootReal: string, candidate: string) => {
    const rel = path.relative(rootReal, candidate);
    return !rel.startsWith("..") && !path.isAbsolute(rel);
  };

  const rejectSymlinkOrEscape = Effect.fn("PlaybookService.rejectSymlinkOrEscape")(function* (
    rootReal: string,
    targetPath: string,
  ) {
    // readLink succeeds on any symlink (including dangling ones), blocking symlink escape on write.
    const linkTarget = yield* fs.readLink(targetPath).pipe(Effect.option);
    if (Option.isSome(linkTarget)) {
      return yield* fail("拒绝通过符号链接写入模板文件，请检查 .agentrouter/playbooks 目录。");
    }
    const exists = yield* fs.exists(targetPath).pipe(Effect.orElseSucceed(() => false));
    if (exists) {
      const real = yield* fs.realPath(targetPath).pipe(Effect.orElseSucceed(() => targetPath));
      if (!isWithinRoot(rootReal, real)) {
        return yield* fail("模板文件路径超出项目目录范围。");
      }
    }
  });

  const resolveSafeRepoPlaybookPath = Effect.fn("PlaybookService.resolveSafeRepoPlaybookPath")(
    function* (workspaceRoot: string, slug: string) {
      const rootReal = yield* fs
        .realPath(workspaceRoot)
        .pipe(Effect.orElseSucceed(() => path.resolve(workspaceRoot)));
      const agentrouterDir = path.join(rootReal, ".agentrouter");
      const dir = path.join(agentrouterDir, "playbooks");
      const filePath = path.resolve(dir, `${slug}.json`);
      if (!isWithinRoot(rootReal, filePath)) {
        return yield* fail("模板文件路径超出项目目录范围。");
      }
      yield* rejectSymlinkOrEscape(rootReal, agentrouterDir);
      yield* rejectSymlinkOrEscape(rootReal, dir);
      yield* rejectSymlinkOrEscape(rootReal, filePath);
      return { rootReal, dir, filePath, repoPath: `${REPO_PLAYBOOKS_REL_DIR}/${slug}.json` };
    },
  );

  const readRepoPlaybooks = Effect.fn("PlaybookService.readRepoPlaybooks")(function* (
    projectId: ProjectId,
  ) {
    const projectOpt = yield* projects
      .getById(projectId)
      .pipe(Effect.orElseSucceed(() => Option.none()));
    if (Option.isNone(projectOpt)) return [] as Playbook[];
    const workspaceRoot = projectOpt.value.workspaceRoot;
    const dir = path.join(workspaceRoot, ".agentrouter", "playbooks");
    const exists = yield* fs.exists(dir).pipe(Effect.orElseSucceed(() => false));
    if (!exists) return [] as Playbook[];
    const entries = yield* fs
      .readDirectory(dir)
      .pipe(Effect.orElseSucceed((): readonly string[] => []));
    const results: Playbook[] = [];
    const rootReal = yield* fs
      .realPath(workspaceRoot)
      .pipe(Effect.orElseSucceed(() => path.resolve(workspaceRoot)));
    for (const entry of entries.toSorted()) {
      if (!entry.endsWith(".json")) continue;
      const rawSlug = entry.slice(0, -".json".length);
      const slugOpt = decodeSlug(rawSlug);
      if (Option.isNone(slugOpt)) continue;
      const fullPath = path.join(dir, entry);
      const realFile = yield* fs.realPath(fullPath).pipe(Effect.orElseSucceed(() => fullPath));
      const rel = path.relative(rootReal, realFile);
      if (rel.startsWith("..") || path.isAbsolute(rel)) continue;
      const raw = yield* fs.readFileString(realFile).pipe(Effect.option);
      if (Option.isNone(raw)) continue;
      const parsed = yield* decodeRepoFileJson(raw.value).pipe(
        Effect.tapError((cause) =>
          Effect.logWarning("Ignoring invalid repository playbook JSON", {
            projectId,
            file: entry,
            cause,
          }),
        ),
        Effect.option,
      );
      if (Option.isNone(parsed)) continue;
      const stat = yield* fs.stat(realFile).pipe(Effect.orElseSucceed(() => null));
      const mtimeIso =
        stat && Option.isSome(stat.mtime)
          ? stat.mtime.value.toISOString()
          : DateTime.formatIso(yield* DateTime.now);
      const data = parsed.value;
      results.push({
        id: PlaybookId.make(`repo:${slugOpt.value}`),
        source: "repo",
        scope: "project",
        projectId,
        slug: slugOpt.value,
        name: data.name,
        description: data.description ?? "",
        inputs: [...(data.inputs ?? [])],
        plan: data.plan,
        repoPath: `${REPO_PLAYBOOKS_REL_DIR}/${entry}`,
        createdAt: mtimeIso,
        updatedAt: mtimeIso,
      });
    }
    return results;
  });

  const writePlaybookRepoFile = Effect.fn("PlaybookService.writePlaybookRepoFile")(function* (
    projectId: ProjectId,
    playbook: Pick<Playbook, "slug" | "name" | "description" | "inputs" | "plan">,
  ) {
    const projectOpt = yield* projects
      .getById(projectId)
      .pipe(Effect.mapError(() => fail("无法读取目标项目信息。")));
    if (Option.isNone(projectOpt)) return yield* fail("目标项目不存在。");
    const target = yield* resolveSafeRepoPlaybookPath(
      projectOpt.value.workspaceRoot,
      playbook.slug,
    );
    const payload = yield* encodeRepoFile({
      version: 1,
      name: playbook.name,
      ...(playbook.description ? { description: playbook.description } : {}),
      ...(playbook.inputs.length > 0 ? { inputs: [...playbook.inputs] } : {}),
      plan: playbook.plan,
    }).pipe(Effect.mapError(() => fail("无法序列化模板文件。")));
    yield* fs
      .makeDirectory(target.dir, { recursive: true })
      .pipe(Effect.mapError(() => fail("无法创建 .agentrouter/playbooks 目录。")));
    const realDir = yield* fs.realPath(target.dir).pipe(Effect.orElseSucceed(() => target.dir));
    if (!isWithinRoot(target.rootReal, realDir)) {
      return yield* fail("模板目录指向项目工作区之外，已拒绝写入。");
    }
    yield* rejectSymlinkOrEscape(target.rootReal, target.filePath);
    yield* fs
      .writeFileString(target.filePath, formatPrettyJson(payload))
      .pipe(Effect.mapError(() => fail(`无法写入模板文件 ${target.repoPath}。`)));
    return target.repoPath;
  });

  const list: PlaybookService["Service"]["list"] = Effect.fn("PlaybookService.list")(
    function* (input) {
      const rows =
        input.projectId !== undefined
          ? yield* sql<PlaybookRow>`
            SELECT * FROM task_graph_playbooks
            WHERE scope = 'global' OR (scope = 'project' AND project_id = ${input.projectId})
            ORDER BY updated_at DESC, playbook_id ASC
          `.pipe(Effect.mapError(() => fail("无法读取模板列表。")))
          : yield* sql<PlaybookRow>`
            SELECT * FROM task_graph_playbooks
            ORDER BY updated_at DESC, playbook_id ASC
          `.pipe(Effect.mapError(() => fail("无法读取模板列表。")));

      const dbPlaybooks: Playbook[] = [];
      for (const row of rows) {
        const decoded = yield* decodeRow(row).pipe(Effect.option);
        if (Option.isSome(decoded)) dbPlaybooks.push(decoded.value);
      }
      const repoPlaybooks = input.projectId ? yield* readRepoPlaybooks(input.projectId) : [];
      return { playbooks: [...repoPlaybooks, ...dbPlaybooks] };
    },
  );

  const get: PlaybookService["Service"]["get"] = Effect.fn("PlaybookService.get")(
    function* (input) {
      if (input.ref.source === "repo") {
        if (!input.projectId) {
          return yield* fail("读取仓库模板需要指定所属项目。");
        }
        const targetSlug = input.ref.slug;
        const repoList = yield* readRepoPlaybooks(input.projectId);
        const found = repoList.find((item) => item.slug === targetSlug);
        if (!found) return yield* fail(`仓库中找不到模板 ${targetSlug}.json。`);
        return found;
      }
      const [row] = yield* sql<PlaybookRow>`
      SELECT * FROM task_graph_playbooks WHERE playbook_id = ${input.ref.id}
    `.pipe(Effect.mapError(() => fail("无法读取模板记录。")));
      if (!row) return yield* fail("找不到指定的任务图模板。");
      return yield* decodeRow(row);
    },
  );

  const upsert: PlaybookService["Service"]["upsert"] = Effect.fn("PlaybookService.upsert")(
    function* (input) {
      if (input.scope === "project" && !input.projectId) {
        return yield* fail("项目级模板必须关联一个项目。");
      }
      const validationIssue = validatePlaybookDefinition(input.inputs, input.plan);
      if (validationIssue) return yield* fail(validationIssue);

      const nowIso = DateTime.formatIso(yield* DateTime.now);
      const existing = input.id
        ? yield* sql<PlaybookRow>`
            SELECT * FROM task_graph_playbooks WHERE playbook_id = ${input.id}
          `.pipe(
            Effect.map((rows) => rows[0] ?? null),
            Effect.mapError(() => fail("无法读取已有模板。")),
          )
        : null;

      const id =
        input.id ??
        PlaybookId.make(
          `pb_${yield* random.uuidV4().pipe(Effect.mapError(() => fail("无法生成模板 ID。")))}`,
        );
      const slug = input.slug ?? existing?.slug ?? slugifyPlaybookName(input.name);
      const projectId = input.scope === "global" ? null : (input.projectId ?? null);
      const description = input.description ?? "";
      const bodyJson = yield* encodeBodyJson({ inputs: input.inputs, plan: input.plan }).pipe(
        Effect.mapError(() => fail("无法序列化模板内容。")),
      );
      const createdAt = existing?.created_at ?? nowIso;

      yield* sql`
        INSERT INTO task_graph_playbooks (
          playbook_id, scope, project_id, slug, name, description, body_json, created_at, updated_at
        ) VALUES (
          ${id}, ${input.scope}, ${projectId}, ${slug}, ${input.name}, ${description}, ${bodyJson}, ${createdAt}, ${nowIso}
        )
        ON CONFLICT(playbook_id) DO UPDATE SET
          scope = excluded.scope,
          project_id = excluded.project_id,
          slug = excluded.slug,
          name = excluded.name,
          description = excluded.description,
          body_json = excluded.body_json,
          updated_at = excluded.updated_at
      `.pipe(Effect.mapError(() => fail("保存模板失败。")));

      let repoPath: string | undefined;
      if (input.exportToRepo && input.projectId) {
        repoPath = yield* writePlaybookRepoFile(input.projectId, {
          slug,
          name: input.name,
          description,
          inputs: input.inputs,
          plan: input.plan,
        });
      }

      return {
        id,
        source: "db",
        scope: input.scope,
        projectId,
        slug,
        name: input.name,
        description,
        inputs: [...input.inputs],
        plan: input.plan,
        ...(repoPath ? { repoPath } : {}),
        createdAt,
        updatedAt: nowIso,
      } satisfies Playbook;
    },
  );

  const deletePlaybook: PlaybookService["Service"]["delete"] = Effect.fn("PlaybookService.delete")(
    function* (input) {
      if (input.id.startsWith("repo:")) {
        return yield* fail("仓库模板文件请在项目工作区中直接管理或删除。");
      }
      yield* sql`DELETE FROM task_graph_playbooks WHERE playbook_id = ${input.id}`.pipe(
        Effect.mapError(() => fail("删除模板失败。")),
      );
      return { id: input.id };
    },
  );

  const exportToRepo: PlaybookService["Service"]["exportToRepo"] = Effect.fn(
    "PlaybookService.exportToRepo",
  )(function* (input) {
    const playbook = yield* get({
      projectId: input.projectId,
      ref: { source: "db", id: input.id },
    });
    const repoPath = yield* writePlaybookRepoFile(input.projectId, playbook);
    return { path: repoPath, playbook: { ...playbook, repoPath } };
  });

  const resolveAvailableModels = Effect.fn("PlaybookService.resolveAvailableModels")(function* (
    projectId: ProjectId,
  ) {
    const allProviders = yield* providers.getProviders;
    const available: ModelSelection[] = [];
    for (const provider of allProviders) {
      const enabled = yield* threads
        .isProviderInstanceEnabledForProject({ projectId, instanceId: provider.instanceId })
        .pipe(Effect.orElseSucceed(() => false));
      if (!enabled) continue;
      const adapterOpt = yield* Effect.option(adapters.get(provider.instanceId));
      if (Option.isNone(adapterOpt)) continue;
      if (delegationConstraints({ ...provider, enabled: true }, true).length > 0) continue;
      const caps = yield* adapterOpt.value.getCapabilities().pipe(Effect.orElseSucceed(() => null));
      if (!caps?.tools.supportsMcpTools) continue;
      for (const model of provider.models) {
        available.push({ instanceId: provider.instanceId, model: model.slug });
      }
    }
    return available;
  });

  const launch: PlaybookService["Service"]["launch"] = Effect.fn("PlaybookService.launch")(
    function* (input, options) {
      const playbook = yield* get({ projectId: input.projectId, ref: input.playbookRef });
      const shouldStart = input.autoStart !== false;
      const repoCommands =
        playbook.source === "repo" ? playbookCommandVerifiers(playbook.plan) : [];
      if (shouldStart && repoCommands.length > 0) {
        const expectedHash = playbookCommandDigest(repoCommands);
        if (input.approvedRepoCommandsHash !== expectedHash) {
          return yield* fail(
            input.approvedRepoCommandsHash
              ? "仓库模板中的本地命令已发生变化，请重新核对命令并确认授权后再运行。"
              : "该仓库模板包含本地命令检查，直接启动前必须先核对命令并显式确认（或先载入草稿检查后再启动）。",
          );
        }
      }

      const validated = validatePlaybookInputValues(playbook.inputs, input.inputValues ?? {});
      if (!validated.ok) {
        return yield* fail(validated.issues.join(" "));
      }

      const currentSettings = yield* settings.getSettings.pipe(
        Effect.mapError(() => fail("无法读取服务器配置。")),
      );
      const projectOverride = currentSettings.projectSettingsOverrides[input.projectId];
      const available = yield* resolveAvailableModels(input.projectId);
      const isAvailable = (sel: ModelSelection | null | undefined): sel is ModelSelection =>
        sel != null &&
        available.some(
          (candidate) => candidate.instanceId === sel.instanceId && candidate.model === sel.model,
        );

      const fallbackModel =
        (isAvailable(input.model) ? input.model : null) ??
        (isAvailable(projectOverride?.defaultModelSelection)
          ? projectOverride!.defaultModelSelection
          : null) ??
        (isAvailable(currentSettings.defaultModelSelection)
          ? currentSettings.defaultModelSelection
          : null) ??
        available[0] ??
        input.model;

      if (!fallbackModel) {
        return yield* fail("当前项目中没有可用且支持任务图交接的 AI 模型。");
      }

      const resolveNodeModel = (node: PlaybookNodeTemplate): ModelSelection | undefined => {
        if (graphNodeKind(node) !== "agent") return undefined;
        const pref = node.modelPreference;
        if (pref?.kind === "exact" && isAvailable(pref.selection)) {
          return pref.selection;
        }
        if (pref?.kind === "role_default") {
          const role = projectAgentRole(node.role, projectOverride?.agentRoles);
          if (isAvailable(role?.defaultModel)) return role.defaultModel;
        }
        return undefined;
      };

      const frameId = options?.untrustedFrameId;
      const plan = renderPlaybookPlanTemplate(playbook.plan, validated.values, {
        defaultModel: fallbackModel,
        mode: input.mode as RuntimeMode | undefined,
        resolveNodeModel,
        ...(frameId
          ? {
              frameValue: (value: string) => frameUntrustedWebhookValue(value, frameId),
              untrustedFooter: untrustedWebhookFooter(frameId),
            }
          : {}),
      });

      const issue = graphPlanIssue(plan);
      if (issue) return yield* fail(issue);

      const prompts: [string, string][] = [];
      for (const node of plan.nodes) {
        if (graphNodeKind(node) !== "agent") continue;
        const role = projectAgentRole(node.role, projectOverride?.agentRoles);
        if (!role) return yield* fail(`${node.title}：角色 ${node.role} 不可用。`);
        const rendered = renderAgentRole(role, {
          project: projectOverride?.agentRoleInputs,
          projectContext: plan.projectContext,
          graphGoal: plan.goal,
          task: node.task,
          values: node.roleValues,
        });
        if (rendered.issue !== undefined) {
          return yield* fail(`${node.title}：${rendered.issue}`);
        }
        prompts.push([node.id, rendered.text]);
      }

      const threadId =
        input.threadId ??
        ThreadId.make(
          yield* random.uuidV4().pipe(Effect.mapError(() => fail("无法生成任务线程 ID。"))),
        );
      if (
        (input.workspaceStrategy !== undefined || input.title !== undefined) &&
        Option.isSome(threadLaunch)
      ) {
        const existingThread = yield* threads
          .getThreadShell(threadId)
          .pipe(Effect.orElseSucceed(() => null));
        if (existingThread === null) {
          yield* threadLaunch.value
            .launch({
              commandId: CommandId.make(`playbook-root:${threadId}`),
              threadId,
              projectId: input.projectId,
              title: input.title ?? (plan.goal.trim().slice(0, 160) || playbook.name),
              modelSelection: plan.model,
              runtimeMode: plan.mode,
              interactionMode: "default",
              workspaceStrategy: input.workspaceStrategy ?? { type: "root" },
              createdBy: "user",
              creationSource: "server",
            })
            .pipe(Effect.mapError((error) => fail(error.message)));
        }
      }
      const action = shouldStart
        ? {
            type: "start" as const,
            plan,
            promptDigest: rolePromptDigest(prompts),
          }
        : {
            type: "save" as const,
            plan,
          };

      const existing = yield* taskGraphs
        .load({ projectId: input.projectId, threadId })
        .pipe(Effect.orElseSucceed(() => null));
      return yield* taskGraphs
        .change({
          projectId: input.projectId,
          threadId,
          revision: existing?.revision ?? 0,
          action,
        })
        .pipe(Effect.mapError((error) => fail(error.message)));
    },
  );

  return PlaybookService.of({
    list,
    get,
    upsert,
    delete: deletePlaybook,
    exportToRepo,
    launch,
  });
});

export const layer = Layer.effect(PlaybookService, make);
