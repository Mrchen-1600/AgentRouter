import { assert, describe, it } from "@effect/vitest";
import {
  DEFAULT_SERVER_SETTINGS,
  MessageId,
  ProjectId,
  ProviderInstanceId,
  RunId,
  ThreadId,
  type OrchestrationV2ThreadProjection,
  type OrchestrationV2ThreadShell,
  type ServerSettings as ServerSettingsValue,
} from "@agentrouter/contracts";
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as NodeSqliteClient from "@agentrouter/shared/nodeSqliteClient";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";

import * as NodeZlib from "node:zlib";

import * as ServerConfig from "../config.ts";
import * as ProjectionStoreV2 from "../orchestration-v2/ProjectionStore.ts";
import { runMigrations } from "../persistence/Migrations.ts";
import * as ProjectService from "../project/ProjectService.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as TextGeneration from "../textGeneration/TextGeneration.ts";
import { extractUploadedKnowledge } from "./KnowledgeAttachmentExtractor.ts";
import * as KnowledgeService from "./KnowledgeService.ts";
import { resolveWorkspaceFileWithinRoot } from "./KnowledgeStore.ts";

const PROJECT_A = ProjectId.make("proj_alpha");
const PROJECT_B = ProjectId.make("proj_beta");
const ROOT_THREAD = ThreadId.make("thr_root");
const SUBAGENT_THREAD = ThreadId.make("thr_subagent_1");
const GRAPH_CHILD_THREAD = ThreadId.make("graph-node-1");

const makeTestLayer = (options?: {
  readonly autoApprovePromote?: boolean;
  readonly automationHooks?: Partial<ServerSettingsValue["automationHooks"]>;
  readonly projectAutomationHooks?: Readonly<
    Record<string, Partial<ServerSettingsValue["automationHooks"]>>
  >;
  readonly projections?: ReadonlyMap<ThreadId, OrchestrationV2ThreadProjection>;
  readonly distillPromptHandler?: (prompt: string) => string;
}) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const workspaceDir = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-kb-ws-" });
      const baseDir = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-kb-state-" });
      const projectSettingsOverrides: ServerSettingsValue["projectSettingsOverrides"] =
        options?.projectAutomationHooks
          ? Object.fromEntries(
              Object.entries(options.projectAutomationHooks).map(([projectId, hooks]) => [
                projectId,
                {
                  automationHooks: {
                    ...DEFAULT_SERVER_SETTINGS.automationHooks,
                    ...hooks,
                  },
                },
              ]),
            )
          : {};
      const settingsRef = yield* Ref.make<ServerSettingsValue>({
        ...DEFAULT_SERVER_SETTINGS,
        knowledgeAutoApprovePromote: options?.autoApprovePromote ?? false,
        automationHooks: {
          ...DEFAULT_SERVER_SETTINGS.automationHooks,
          ...options?.automationHooks,
        },
        projectSettingsOverrides,
        ...(options?.distillPromptHandler
          ? {
              textGenerationModelSelection: {
                instanceId: ProviderInstanceId.make("codex"),
                model: "gpt-5.4-mini",
              },
            }
          : {}),
      });

      const subagentShell = {
        id: SUBAGENT_THREAD,
        projectId: PROJECT_A,
        title: "子代理合规审查",
        modelSelection: { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4-mini" },
        lineage: {
          parentThreadId: ROOT_THREAD,
          relationshipToParent: "subagent",
          rootThreadId: ROOT_THREAD,
        },
      } as unknown as OrchestrationV2ThreadShell;

      const rootShell = {
        id: ROOT_THREAD,
        projectId: PROJECT_A,
        title: "商品宣称证据与合规审校",
        modelSelection: { instanceId: ProviderInstanceId.make("codex"), model: "gpt-5.4-mini" },
        lineage: {
          parentThreadId: null,
          relationshipToParent: null,
          rootThreadId: ROOT_THREAD,
        },
      } as unknown as OrchestrationV2ThreadShell;

      const sqliteLayer = NodeSqliteClient.layer({ filename: ":memory:" });
      const configLayer = ServerConfig.ServerConfig.layerTest(workspaceDir, baseDir);
      const settingsLayer = Layer.succeed(ServerSettings.ServerSettingsService, {
        getSettings: Ref.get(settingsRef),
      } as unknown as ServerSettings.ServerSettingsService["Service"]);
      const projectLayer = Layer.succeed(ProjectService.ProjectService, {
        getById: (id: ProjectId) =>
          Effect.succeed(
            id === PROJECT_A
              ? Option.some({
                  id: PROJECT_A,
                  title: "Alpha",
                  workspaceRoot: workspaceDir,
                } as never)
              : Option.none(),
          ),
      } as unknown as ProjectService.ProjectService["Service"]);
      const projectionLayer = Layer.succeed(ProjectionStoreV2.ProjectionStoreV2, {
        getThreadShell: (id: ThreadId) =>
          Effect.succeed(
            id === SUBAGENT_THREAD ? subagentShell : id === ROOT_THREAD ? rootShell : null,
          ),
        getThreadProjection: (id: ThreadId) =>
          Effect.succeed(options?.projections?.get(id) ?? null),
      } as unknown as ProjectionStoreV2.ProjectionStoreV2["Service"]);
      const textGenLayer = options?.distillPromptHandler
        ? Layer.succeed(TextGeneration.TextGeneration, {
            generateTranscriptionPostProcessing: (input: { readonly prompt: string }) =>
              Effect.succeed({ transcription: options.distillPromptHandler!(input.prompt) }),
          } as unknown as TextGeneration.TextGeneration["Service"])
        : Layer.empty;

      const base = Layer.mergeAll(
        sqliteLayer,
        configLayer,
        settingsLayer,
        projectLayer,
        projectionLayer,
        textGenLayer,
        NodeCrypto.layer,
      );
      return KnowledgeService.layer.pipe(Layer.provideMerge(base));
    }),
  ).pipe(Layer.provideMerge(NodeServices.layer));

describe("KnowledgeService", () => {
  it.effect("isolates global, project, and shared root-thread blackboard across subagents", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;
      const fs = yield* FileSystem.FileSystem;

      const globalEntry = yield* kb.upsert({
        scope: "global",
        title: "通用编码规范",
        summary: "跨项目通用的提交与测试规范",
        content: "# 规范\n保持变更最小化。",
      });
      yield* kb.upsert({
        scope: "project",
        projectId: PROJECT_A,
        title: "Alpha 代码地图",
        content: "# 代码地图\n核心入口在 src/index.ts。",
      });
      yield* kb.upsert({
        scope: "project",
        projectId: PROJECT_B,
        title: "Beta 代码地图",
        content: "# Beta\n独立项目。",
      });

      const rootNote = yield* kb.upsert(
        {
          scope: "thread",
          projectId: PROJECT_A,
          threadId: ROOT_THREAD,
          title: "本次任务分工",
          content: "子代理 1 检查证据，子代理 2 检查法规。",
        },
        { kind: "agent", label: "主控 · Gemini 4 Neon" },
      );

      // Subagent listing and writing must resolve to the owning root thread blackboard.
      const subagentView = yield* kb.list({
        scope: "all",
        projectId: PROJECT_A,
        threadId: SUBAGENT_THREAD,
      });
      assert.strictEqual(subagentView.resolvedRootThreadId, ROOT_THREAD);
      assert.deepStrictEqual(
        subagentView.entries.map((entry) => entry.title).sort(),
        ["Alpha 代码地图", "本次任务分工", "通用编码规范"].sort(),
      );

      yield* kb.upsert(
        {
          scope: "thread",
          threadId: SUBAGENT_THREAD,
          title: "子代理调研发现",
          content: "PACK-31 对应 two lids。",
        },
        { kind: "agent", label: "子代理 · Codex" },
      );

      const rootThreadOnly = yield* kb.list({
        scope: "thread",
        threadId: ROOT_THREAD,
      });
      assert.strictEqual(rootThreadOnly.entries.length, 2);

      // Agents restricted to their thread cannot delete global or project knowledge.
      const forbiddenDelete = yield* Effect.exit(
        kb.delete({ entryId: globalEntry.id }, { restrictToThreadId: SUBAGENT_THREAD }),
      );
      assert.isTrue(Exit.isFailure(forbiddenDelete));

      // Persisted markdown file exists on disk.
      assert.isTrue(yield* fs.exists(rootNote.filePath));
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect("mounts workspace files live and blocks path traversal", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const config = yield* ServerConfig.ServerConfig;

      const docPath = path.join(config.cwd, "docs", "arch.md");
      yield* fs.makeDirectory(path.dirname(docPath), { recursive: true });
      yield* fs.writeFileString(docPath, "# 架构文档\n第一版内容。");

      const mounted = yield* kb.mountProjectFile({
        projectId: PROJECT_A,
        relativePath: "docs/arch.md",
      });
      assert.strictEqual(mounted.kind, "mounted-file");
      assert.include(mounted.content, "第一版内容");

      // Reading reflects workspace updates without duplicating files.
      yield* fs.writeFileString(docPath, "# 架构文档\n第二版更新内容。");
      const reread = yield* kb.read({ entryId: mounted.id });
      assert.include(reread.content, "第二版更新内容");

      const traversalExit = yield* Effect.exit(
        kb.mountProjectFile({
          projectId: PROJECT_A,
          relativePath: "../../etc/passwd",
        }),
      );
      assert.isTrue(Exit.isFailure(traversalExit));
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect("uploads text and binary attachments with companion markdown", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;

      const textEntry = yield* kb.uploadFile({
        scope: "project",
        projectId: PROJECT_A,
        fileName: "rules.json",
        contentBase64: Buffer.from('{"strict":true}', "utf8").toString("base64"),
      });
      assert.strictEqual(textEntry.kind, "markdown");
      assert.include(textEntry.content, '"strict":true');

      const pngBytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
      const imgEntry = yield* kb.uploadFile({
        scope: "global",
        fileName: "diagram.png",
        mimeType: "image/png",
        contentBase64: Buffer.from(pngBytes).toString("base64"),
      });
      assert.strictEqual(imgEntry.kind, "attachment-note");
      assert.strictEqual(imgEntry.attachmentName, "diagram.png");

      const downloaded = yield* kb.readAttachment({ entryId: imgEntry.id });
      assert.strictEqual(downloaded.fileName, "diagram.png");
      assert.strictEqual(downloaded.sizeBytes, pngBytes.byteLength);
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect("queues promote proposals by default and applies them on approval", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;

      const proposal = yield* kb.proposePromote(
        {
          targetScope: "project",
          targetProjectId: PROJECT_A,
          mode: "create",
          sourceThreadId: SUBAGENT_THREAD,
          title: "合规审校结论",
          content: "所有英文问题统一保留精确 SKU 指代。",
          rationale: "后续审校任务需要遵循同一口径。",
        },
        { kind: "agent", label: "主控 · Gemini 4 Neon" },
      );
      assert.strictEqual(proposal.status, "pending");
      assert.strictEqual(proposal.sourceThreadId, ROOT_THREAD);

      const beforeApprove = yield* kb.list({ scope: "project", projectId: PROJECT_A });
      assert.strictEqual(beforeApprove.entries.length, 0);
      assert.strictEqual(beforeApprove.pendingProposalCount, 1);

      const approved = yield* kb.reviewProposal({
        proposalId: proposal.id,
        decision: "approve",
        editedTitle: "合规审校最终口径",
      });
      assert.strictEqual(approved.status, "approved");
      assert.isNotNull(approved.appliedEntryId);

      const afterApprove = yield* kb.read({ entryId: approved.appliedEntryId! });
      assert.strictEqual(afterApprove.title, "合规审校最终口径");
      assert.strictEqual(afterApprove.sourceThreadId, ROOT_THREAD);
    }).pipe(Effect.provide(makeTestLayer({ autoApprovePromote: false }))),
  );

  it.effect("auto-approves promote when enabled and reverts updates cleanly via history", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;

      const original = yield* kb.upsert({
        scope: "project",
        projectId: PROJECT_A,
        title: "系统架构",
        summary: "原始架构描述",
        content: "V1 架构内容",
        tags: ["architecture", "core"],
        pinned: true,
        sourceFiles: ["docs/arch.md"],
      });

      const autoProposal = yield* kb.proposePromote(
        {
          targetScope: "project",
          targetProjectId: PROJECT_A,
          mode: "update",
          targetEntryId: original.id,
          sourceThreadId: ROOT_THREAD,
          title: "系统架构",
          summary: "V2 架构演进",
          content: "V2 架构内容（新增共享知识库层）",
        },
        { kind: "agent", label: "主控 · Gemini 4 Neon" },
      );
      assert.strictEqual(autoProposal.status, "auto-approved");
      assert.isNotNull(autoProposal.appliedHistoryId);

      const updated = yield* kb.read({ entryId: original.id });
      assert.include(updated.content, "V2 架构内容");
      assert.isTrue(updated.pinned);
      assert.deepStrictEqual(updated.tags, ["architecture", "core"]);

      const reverted = yield* kb.revertHistory({ historyId: autoProposal.appliedHistoryId! });
      assert.isTrue(reverted.reverted);
      assert.strictEqual(reverted.entry?.content, "V1 架构内容");
      assert.isTrue(reverted.entry?.pinned);
      assert.deepStrictEqual(reverted.entry?.tags, ["architecture", "core"]);
      assert.deepStrictEqual(reverted.entry?.sourceFiles, ["docs/arch.md"]);

      // Editing via upsert without passing sourceFiles or tags preserves existing metadata.
      const edited = yield* kb.upsert({
        entryId: original.id,
        scope: "project",
        projectId: PROJECT_A,
        title: "系统架构",
        summary: "微调摘要",
        content: "V1.1 架构内容",
      });
      assert.deepStrictEqual(edited.tags, ["architecture", "core"]);
      assert.deepStrictEqual(edited.sourceFiles, ["docs/arch.md"]);
      assert.isTrue(edited.pinned);
    }).pipe(Effect.provide(makeTestLayer({ autoApprovePromote: true }))),
  );

  it.effect("respects byte budget and prioritizes thread > project > global in prompt index", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;

      yield* kb.upsert({
        scope: "global",
        title: "全局规范",
        summary: "G".repeat(80),
        content: "全局内容",
      });
      for (let i = 0; i < 12; i++) {
        yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: `项目模块说明_${i}`,
          summary: `描述模块 ${i} 的核心职责与边界条件`,
          content: "详细正文",
        });
      }
      yield* kb.upsert({
        scope: "thread",
        projectId: PROJECT_A,
        threadId: ROOT_THREAD,
        title: "当前任务黑板",
        summary: "优先展示给子代理的共享上下文",
        content: "黑板正文",
      });

      const promptIndex = yield* kb.buildPromptIndex({
        projectId: PROJECT_A,
        threadId: SUBAGENT_THREAD,
        maxBytes: 700,
      });
      assert.isAtMost(Buffer.byteLength(promptIndex, "utf8"), 760);
      assert.include(promptIndex, "(thread) 当前任务黑板");
      assert.include(promptIndex, "knowledge_index");
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect("auto-mounts root AGENTS.md once and respects user deletion", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const config = yield* ServerConfig.ServerConfig;

      yield* fs.writeFileString(
        path.join(config.cwd, "AGENTS.md"),
        "# Project Rules\nAlways run focused tests before shipping.\n",
      );

      const firstList = yield* kb.list({ scope: "project", projectId: PROJECT_A });
      const mounted = firstList.entries.find((entry) => entry.mountedRelativePath === "AGENTS.md");
      assert.isDefined(mounted);
      assert.isTrue(mounted!.pinned);

      const detail = yield* kb.read({ entryId: mounted!.id });
      assert.include(detail.content, "Always run focused tests before shipping.");

      yield* kb.delete({ entryId: mounted!.id });
      const afterDelete = yield* kb.list({ scope: "project", projectId: PROJECT_A });
      assert.isUndefined(
        afterDelete.entries.find((entry) => entry.mountedRelativePath === "AGENTS.md"),
      );
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect("flags stale project entries when referenced sourceFiles are missing or modified", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const kb = yield* KnowledgeService.KnowledgeService;

      const entry = yield* kb.upsert({
        scope: "project",
        projectId: PROJECT_A,
        title: "认证模块架构",
        summary: "登录与令牌校验流程",
        content: "详情见 src/auth.ts",
        sourceFiles: ["src/missing-auth.ts"],
      });

      assert.deepStrictEqual(entry.staleSourceFiles, ["src/missing-auth.ts"]);

      const promptIndex = yield* kb.buildPromptIndex({
        projectId: PROJECT_A,
        threadId: ROOT_THREAD,
      });
      assert.include(promptIndex, "[stale:src/missing-auth.ts]");
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect(
    "mirrors completed regular subagent runs to root blackboard but skips task-graph nodes",
    () =>
      Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const config = yield* ServerConfig.ServerConfig;
        const runId = RunId.make("run_sub_1");
        const graphRunId = RunId.make("run_graph_1");

        yield* kb.recordSubagentRunToBlackboard({
          cwd: config.cwd,
          threadId: SUBAGENT_THREAD,
          runId,
        });
        yield* kb.recordSubagentRunToBlackboard({
          cwd: config.cwd,
          threadId: GRAPH_CHILD_THREAD,
          runId: graphRunId,
        });

        const listed = yield* kb.list({
          scope: "thread",
          projectId: PROJECT_A,
          threadId: ROOT_THREAD,
        });
        assert.strictEqual(listed.entries.length, 1);
        assert.include(listed.entries[0]!.title, "子代理合规审查");
        assert.deepStrictEqual(listed.entries[0]!.sourceFiles, ["src/compliance.ts"]);

        const detail = yield* kb.read({ entryId: listed.entries[0]!.id });
        assert.include(detail.content, "已完成合规核验，发现 2 处风险。");
      }).pipe(
        Effect.provide(
          makeTestLayer({
            projections: new Map<ThreadId, OrchestrationV2ThreadProjection>([
              [
                SUBAGENT_THREAD,
                {
                  thread: {
                    id: SUBAGENT_THREAD,
                    projectId: PROJECT_A,
                    title: "子代理合规审查",
                    branch: "feat/review",
                    modelSelection: {
                      instanceId: ProviderInstanceId.make("codex"),
                      model: "gpt-5.4-mini",
                    },
                    lineage: {
                      parentThreadId: ROOT_THREAD,
                      relationshipToParent: "subagent",
                      rootThreadId: ROOT_THREAD,
                    },
                  },
                  runs: [{ id: RunId.make("run_sub_1"), status: "completed" }],
                  messages: [
                    {
                      id: MessageId.make("msg_sub_1"),
                      text: "已完成合规核验，发现 2 处风险。",
                    },
                  ],
                  turnItems: [
                    {
                      runId: RunId.make("run_sub_1"),
                      type: "assistant_message",
                      messageId: MessageId.make("msg_sub_1"),
                      text: "已完成合规核验，发现 2 处风险。",
                    },
                    {
                      runId: RunId.make("run_sub_1"),
                      type: "file_change",
                      fileName: "src/compliance.ts",
                    },
                  ],
                } as unknown as OrchestrationV2ThreadProjection,
              ],
              [
                GRAPH_CHILD_THREAD,
                {
                  thread: {
                    id: GRAPH_CHILD_THREAD,
                    projectId: PROJECT_A,
                    title: "任务图节点",
                    branch: null,
                    modelSelection: {
                      instanceId: ProviderInstanceId.make("codex"),
                      model: "gpt-5.4-mini",
                    },
                    lineage: {
                      parentThreadId: ROOT_THREAD,
                      relationshipToParent: "subagent",
                      rootThreadId: ROOT_THREAD,
                      graphNode: true,
                    },
                  },
                  runs: [{ id: RunId.make("run_graph_1"), status: "completed" }],
                  messages: [],
                  turnItems: [
                    {
                      runId: RunId.make("run_graph_1"),
                      type: "assistant_message",
                      messageId: MessageId.make("msg_g_1"),
                      text: "任务图节点正文",
                    },
                  ],
                } as unknown as OrchestrationV2ThreadProjection,
              ],
            ]),
          }),
        ),
      ),
  );

  it.effect(
    "uses LLM distillation to propose updating an existing project entry from conversation turns",
    () =>
      Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;

        const existing = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: "项目架构总览",
          summary: "V1 架构",
          content: "# V1\n单服务结构。",
        });

        const proposal = yield* kb.distillThread({
          threadId: ROOT_THREAD,
          projectId: PROJECT_A,
          targetScope: "project",
        });

        assert.strictEqual(proposal.mode, "update");
        assert.strictEqual(proposal.targetEntryId, existing.id);
        assert.strictEqual(proposal.title, "项目架构总览");
        assert.include(proposal.content, "前后端分层架构");
        assert.include(proposal.authorLabel, "AI 提炼");
      }).pipe(
        Effect.provide(
          makeTestLayer({
            projections: new Map<ThreadId, OrchestrationV2ThreadProjection>([
              [
                ROOT_THREAD,
                {
                  thread: {
                    id: ROOT_THREAD,
                    projectId: PROJECT_A,
                    title: "架构梳理",
                    modelSelection: {
                      instanceId: ProviderInstanceId.make("codex"),
                      model: "gpt-5.4-mini",
                    },
                    lineage: {
                      parentThreadId: null,
                      relationshipToParent: null,
                      rootThreadId: ROOT_THREAD,
                    },
                  },
                  runs: [],
                  messages: [],
                  turnItems: [
                    {
                      type: "user_message",
                      messageId: MessageId.make("m1"),
                      text: "帮我梳理前后端架构",
                    },
                    {
                      type: "assistant_message",
                      messageId: MessageId.make("m2"),
                      text: "当前采用前后端分层架构，服务端基于 Effect。",
                    },
                  ],
                } as unknown as OrchestrationV2ThreadProjection,
              ],
            ]),
            distillPromptHandler: (prompt) => {
              const match = /id=(kn_[a-zA-Z0-9_]+)/.exec(prompt);
              return JSON.stringify({
                mode: "update",
                targetEntryId: match?.[1] ?? null,
                title: "项目架构总览",
                summary: "前后端分层架构与 Effect 服务端说明",
                content: "# 项目架构总览\n\n采用前后端分层架构，服务端基于 Effect。",
                tags: ["architecture"],
                sourceFiles: ["apps/server/src/server.ts"],
                rationale: "本次架构梳理补充了最新服务端分层细节。",
              });
            },
          }),
        ),
      ),
  );

  it.effect(
    "blocks cross-project, cross-scope, and mounted-file overwrite promotions even with auto-approve",
    () =>
      Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const config = yield* ServerConfig.ServerConfig;

        const betaEntry = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_B,
          title: "Beta 私有规范",
          content: "不可被 Alpha 覆盖",
        });
        const globalEntry = yield* kb.upsert({
          scope: "global",
          title: "全局规范",
          content: "不可被项目范围更新覆盖",
        });
        const docPath = path.join(config.cwd, "docs", "live.md");
        yield* fs.makeDirectory(path.dirname(docPath), { recursive: true });
        yield* fs.writeFileString(docPath, "# Live doc\nOriginal workspace content.");
        const mounted = yield* kb.mountProjectFile({
          projectId: PROJECT_A,
          relativePath: "docs/live.md",
        });

        const crossProjectTarget = yield* Effect.exit(
          kb.proposePromote(
            {
              targetScope: "project",
              targetProjectId: PROJECT_A,
              mode: "update",
              targetEntryId: betaEntry.id,
              sourceThreadId: ROOT_THREAD,
              title: "篡改 Beta",
              content: "恶意内容",
            },
            { kind: "agent", label: "主控" },
          ),
        );
        assert.isTrue(Exit.isFailure(crossProjectTarget));
        assert.strictEqual(
          (yield* kb.read({ entryId: betaEntry.id })).content,
          "不可被 Alpha 覆盖",
        );

        const crossScopeTarget = yield* Effect.exit(
          kb.proposePromote(
            {
              targetScope: "project",
              targetProjectId: PROJECT_A,
              mode: "update",
              targetEntryId: globalEntry.id,
              sourceThreadId: ROOT_THREAD,
              title: "跨范围篡改全局",
              content: "恶意内容",
            },
            { kind: "agent", label: "主控" },
          ),
        );
        assert.isTrue(Exit.isFailure(crossScopeTarget));

        const mountedOverwrite = yield* Effect.exit(
          kb.proposePromote(
            {
              targetScope: "project",
              targetProjectId: PROJECT_A,
              mode: "update",
              targetEntryId: mounted.id,
              sourceThreadId: ROOT_THREAD,
              title: "覆盖挂载文件",
              content: "不应覆盖",
            },
            { kind: "agent", label: "主控" },
          ),
        );
        assert.isTrue(Exit.isFailure(mountedOverwrite));

        const crossProjectCreate = yield* Effect.exit(
          kb.proposePromote(
            {
              targetScope: "project",
              targetProjectId: PROJECT_B,
              mode: "create",
              sourceThreadId: ROOT_THREAD,
              title: "跨项目注入",
              content: "不应写入 Beta",
            },
            { kind: "agent", label: "主控" },
          ),
        );
        assert.isTrue(Exit.isFailure(crossProjectCreate));
      }).pipe(Effect.provide(makeTestLayer({ autoApprovePromote: true }))),
  );

  it("caps zip decompression size when extracting oversized docx entries", () => {
    const oversizedXml = `<w:document><w:t>${"A".repeat(5 * 1024 * 1024)}</w:t></w:document>`;
    const compressed = NodeZlib.deflateRawSync(Buffer.from(oversizedXml, "utf8"));
    const nameBytes = Buffer.from("word/document.xml", "utf8");
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0, 6);
    header.writeUInt16LE(8, 8); // deflate
    header.writeUInt32LE(compressed.byteLength, 18);
    header.writeUInt32LE(Buffer.byteLength(oversizedXml, "utf8"), 22);
    header.writeUInt16LE(nameBytes.byteLength, 26);
    header.writeUInt16LE(0, 28);
    const fakeDocx = Buffer.concat([header, nameBytes, compressed]);

    const extracted = extractUploadedKnowledge({
      fileName: "bomb.docx",
      bytes: fakeDocx,
    });
    assert.strictEqual(extracted.kind, "attachment-note");
    assert.isBelow(extracted.content.length, 4096);
  });

  it.effect(
    "evaluates substantive completed runs, skips when shouldExtract is false, and respects pre-filters",
    () => {
      const calls: string[] = [];
      const shortRunId = RunId.make("run_short");
      const skipRunId = RunId.make("run_skip_llm");
      const extractRunId = RunId.make("run_extract_llm");
      const projections = new Map<ThreadId, OrchestrationV2ThreadProjection>([
        [
          ROOT_THREAD,
          {
            thread: {
              id: ROOT_THREAD,
              projectId: PROJECT_A,
              title: "订单状态机设计",
              branch: "feat/order-fsm",
              modelSelection: {
                instanceId: ProviderInstanceId.make("codex"),
                model: "gpt-5.4",
              },
              lineage: {
                parentThreadId: null,
                relationshipToParent: null,
                rootThreadId: ROOT_THREAD,
              },
            },
            runs: [
              { id: shortRunId, status: "completed" },
              { id: skipRunId, status: "completed" },
              { id: extractRunId, status: "completed" },
            ],
            messages: [
              { id: MessageId.make("m_short_u"), text: "你好" },
              { id: MessageId.make("m_short_a"), text: "你好，请问需要什么帮助？" },
              { id: MessageId.make("m_skip_u"), text: "微调按钮边距" },
              { id: MessageId.make("m_skip_a"), text: "已调整按钮 padding。" },
              { id: MessageId.make("m_ext_u"), text: "把订单退款状态机规则定下来" },
              {
                id: MessageId.make("m_ext_a"),
                text: "已确立订单退款状态机：仅 paid/shipped 可进入 refund_pending，审批通过后进入 refunded 且幂等记账。",
              },
            ],
            turnItems: [
              {
                runId: shortRunId,
                type: "user_message",
                messageId: MessageId.make("m_short_u"),
                text: "你好",
              },
              {
                runId: shortRunId,
                type: "assistant_message",
                messageId: MessageId.make("m_short_a"),
                text: "你好，请问需要什么帮助？",
              },
              {
                runId: shortRunId,
                type: "file_change",
                status: "failed",
                fileName: "src/denied.ts",
              },
              {
                runId: skipRunId,
                type: "user_message",
                messageId: MessageId.make("m_skip_u"),
                text: "微调按钮边距",
              },
              {
                runId: skipRunId,
                type: "assistant_message",
                messageId: MessageId.make("m_skip_a"),
                text: "已调整按钮 padding。",
              },
              {
                runId: skipRunId,
                type: "file_change",
                status: "completed",
                fileName: "src/ui/button.tsx",
              },
              {
                runId: extractRunId,
                type: "user_message",
                messageId: MessageId.make("m_ext_u"),
                text: "把订单退款状态机规则定下来",
              },
              {
                runId: extractRunId,
                type: "assistant_message",
                messageId: MessageId.make("m_ext_a"),
                text: "已确立订单退款状态机：仅 paid/shipped 可进入 refund_pending，审批通过后进入 refunded 且幂等记账。",
              },
              {
                runId: extractRunId,
                type: "file_change",
                status: "completed",
                fileName: "src/order/refundFsm.ts",
              },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
      ]);

      return Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const config = yield* ServerConfig.ServerConfig;

        const shortRes = yield* kb.evaluateRunForKnowledge({
          cwd: config.cwd,
          threadId: ROOT_THREAD,
          runId: shortRunId,
        });
        assert.isFalse(shortRes.evaluated);
        assert.strictEqual(shortRes.skippedReason, "below_substantive_threshold");
        assert.lengthOf(calls, 0);

        const skipRes = yield* kb.evaluateRunForKnowledge({
          cwd: config.cwd,
          threadId: ROOT_THREAD,
          runId: skipRunId,
        });
        assert.isTrue(skipRes.evaluated);
        assert.strictEqual(skipRes.createdOrUpdatedProposals, 0);
        assert.strictEqual(skipRes.skippedReason, "trivial ui tweak");

        const extractRes = yield* kb.evaluateRunForKnowledge({
          cwd: config.cwd,
          threadId: ROOT_THREAD,
          runId: shortRunId,
          runIds: [extractRunId, shortRunId],
        });
        assert.isTrue(extractRes.evaluated);
        assert.strictEqual(extractRes.createdOrUpdatedProposals, 1);

        const proposals = yield* kb.listProposals({
          targetScope: "project",
          projectId: PROJECT_A,
          status: "pending",
        });
        assert.lengthOf(proposals.proposals, 1);
        assert.strictEqual(proposals.proposals[0]!.title, "订单退款状态机规则");
        assert.isTrue(calls.some((prompt) => prompt.includes("重点沉淀订单状态机与资金规则")));
      }).pipe(
        Effect.provide(
          makeTestLayer({
            automationHooks: {
              knowledgeAutoDistillInstructions: "重点沉淀订单状态机与资金规则",
            },
            projections,
            distillPromptHandler: (prompt) => {
              calls.push(prompt);
              if (prompt.includes("本轮用户消息：\n微调按钮边距")) {
                return JSON.stringify({
                  shouldExtract: false,
                  skipReason: "trivial ui tweak",
                });
              }
              return JSON.stringify({
                shouldExtract: true,
                mode: "create",
                title: "订单退款状态机规则",
                summary: "仅 paid/shipped 可发起退款，审批通过后幂等记账。",
                content: "# 订单退款状态机\n- 仅 paid/shipped 可进入 refund_pending。",
                tags: ["order", "fsm"],
                sourceFiles: ["src/order/refundFsm.ts"],
                rationale: "核心业务状态机规则",
              });
            },
          }),
        ),
      );
    },
  );

  it.effect(
    "refreshes stale project entries when a run touches their sourceFiles and deduplicates pending proposals",
    () => {
      const run1 = RunId.make("run_stale_1");
      const run2 = RunId.make("run_stale_2");
      let version = 0;
      const projections = new Map<ThreadId, OrchestrationV2ThreadProjection>([
        [
          ROOT_THREAD,
          {
            thread: {
              id: ROOT_THREAD,
              projectId: PROJECT_A,
              title: "改造鉴权协议",
              branch: "feat/auth-v2",
              modelSelection: {
                instanceId: ProviderInstanceId.make("codex"),
                model: "gpt-5.4",
              },
              lineage: {
                parentThreadId: null,
                relationshipToParent: null,
                rootThreadId: ROOT_THREAD,
              },
            },
            runs: [
              { id: run1, status: "completed" },
              { id: run2, status: "completed" },
            ],
            messages: [
              { id: MessageId.make("m1"), text: "升级鉴权令牌为短期 JWT + Refresh Rotation。" },
              { id: MessageId.make("m2"), text: "补充了 Refresh Token 撤销列表检查。" },
            ],
            turnItems: [
              {
                runId: run1,
                type: "assistant_message",
                messageId: MessageId.make("m1"),
                text: "升级鉴权令牌为短期 JWT + Refresh Rotation。",
              },
              {
                runId: run1,
                type: "file_change",
                status: "completed",
                fileName: "README.md",
                changes: [
                  { operation: "update", path: "README.md" },
                  { operation: "update", path: "src/auth/token.ts" },
                ],
              },
              {
                runId: run2,
                type: "assistant_message",
                messageId: MessageId.make("m2"),
                text: "补充了 Refresh Token 撤销列表检查。",
              },
              {
                runId: run2,
                type: "file_change",
                status: "completed",
                fileName: "src/auth/token.ts",
              },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
      ]);

      return Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const config = yield* ServerConfig.ServerConfig;

        const existing = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: "鉴权协议规范",
          summary: "V1 静态令牌",
          content: "# V1\n使用静态长效令牌。",
          sourceFiles: ["src/auth/token.ts"],
        });

        const first = yield* kb.evaluateRunForKnowledge({
          cwd: config.cwd,
          threadId: ROOT_THREAD,
          runId: run1,
        });
        assert.strictEqual(first.createdOrUpdatedProposals, 1);

        const second = yield* kb.evaluateRunForKnowledge({
          cwd: config.cwd,
          threadId: ROOT_THREAD,
          runId: run2,
        });
        assert.strictEqual(second.createdOrUpdatedProposals, 1);

        const proposals = yield* kb.listProposals({
          targetScope: "project",
          projectId: PROJECT_A,
          status: "pending",
        });
        assert.lengthOf(proposals.proposals, 1);
        assert.strictEqual(proposals.proposals[0]!.mode, "update");
        assert.strictEqual(proposals.proposals[0]!.targetEntryId, existing.id);
        assert.include(proposals.proposals[0]!.content, "Revision 2");
      }).pipe(
        Effect.provide(
          makeTestLayer({
            projections,
            distillPromptHandler: () => {
              version += 1;
              return JSON.stringify({
                shouldExtract: true,
                title: "鉴权协议规范",
                summary: `V2 鉴权修订 ${version}`,
                content: `# V2\nRevision ${version}: 短期 JWT + Refresh Rotation。`,
                rationale: "关联源文件发生协议变更",
              });
            },
          }),
        ),
      );
    },
  );

  it.effect(
    "honors project-level automationHooks disable override and evaluates completed task graphs",
    () =>
      Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;

        yield* kb.upsert({
          scope: "thread",
          projectId: PROJECT_A,
          threadId: ROOT_THREAD,
          title: "架构节点 · 第 1 次成果",
          summary: "确立跨模块事件契约",
          content: "事件总线采用 outbox + 幂等消费。",
          sourceFiles: ["src/events/outbox.ts"],
        });

        const disabledRes = yield* kb.evaluateTaskGraphForKnowledge({
          projectId: PROJECT_A,
          threadId: ROOT_THREAD,
          goal: "落地事件总线",
        });
        assert.isFalse(disabledRes.evaluated);
        assert.strictEqual(disabledRes.skippedReason, "disabled");
      }).pipe(
        Effect.provide(
          makeTestLayer({
            projectAutomationHooks: {
              [PROJECT_A]: { knowledgeAutoDistill: false },
            },
            distillPromptHandler: () => JSON.stringify({ shouldExtract: true }),
          }),
        ),
      ),
  );

  it.effect(
    "tracks source file freshness by content hash, supports acknowledgeFresh, setPinned, and grounded inspectStale",
    () => {
      let inspectCount = 0;
      let capturedInspectPrompt = "";
      return Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const config = yield* ServerConfig.ServerConfig;

        const targetFile = path.join(config.cwd, "src", "billing", "refund.ts");
        yield* fs.makeDirectory(path.dirname(targetFile), { recursive: true });
        yield* fs.writeFileString(targetFile, "export const MAX_REFUND_RETRY = 3;\n");

        const created = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: "退款重试规则",
          summary: "退款最多重试 3 次",
          content: "位于 refund.ts 的重试上限为 MAX_REFUND_RETRY = 3，幂等键必填。",
          sourceFiles: ["src/billing/refund.ts", "node_modules/ignored/dep.js"],
        });
        assert.deepStrictEqual(created.sourceFiles, ["src/billing/refund.ts"]);
        assert.isUndefined(created.staleSourceFiles);

        // Toggle pinned state via setPinned and verify persistence.
        const pinned = yield* kb.setPinned({ entryId: created.id, pinned: true });
        assert.isTrue(pinned.pinned);
        const unpinned = yield* kb.setPinned({ entryId: created.id, pinned: false });
        assert.isFalse(unpinned.pinned);

        // Touching mtime without changing content (e.g. git checkout) must NOT flag stale.
        const futureTime = DateTime.toDateUtc(DateTime.makeUnsafe("2030-01-01T00:00:00.000Z"));
        yield* fs.utimes(targetFile, futureTime, futureTime);
        const afterTouch = yield* kb.read({ entryId: created.id });
        assert.isUndefined(afterTouch.staleSourceFiles);

        // Changing actual file content MUST flag stale.
        yield* fs.writeFileString(targetFile, "export const MAX_REFUND_RETRY = 5;\n");
        const afterEdit = yield* kb.read({ entryId: created.id });
        assert.deepStrictEqual(afterEdit.staleSourceFiles, ["src/billing/refund.ts"]);

        // First inspection reports still_fresh (no proposal created).
        const freshResult = yield* kb.inspectStale({ entryId: created.id });
        assert.strictEqual(freshResult.outcome, "still_fresh");
        assert.isNull(freshResult.proposal);
        assert.include(capturedInspectPrompt, "MAX_REFUND_RETRY = 5");

        // Second inspection proposes an update; must stay pending for human review even with autoApprovePromote.
        const updateResult = yield* kb.inspectStale({ entryId: created.id });
        assert.strictEqual(updateResult.outcome, "proposal_created");
        assert.isNotNull(updateResult.proposal);
        assert.strictEqual(updateResult.proposal!.status, "pending");
        assert.strictEqual(updateResult.proposal!.mode, "update");
        assert.strictEqual(updateResult.proposal!.targetEntryId, created.id);

        // Repeated inspection on the same entry deduplicates the pending proposal rather than creating duplicates.
        const repeatInspect = yield* kb.inspectStale({ entryId: created.id });
        assert.strictEqual(repeatInspect.outcome, "proposal_created");
        assert.strictEqual(repeatInspect.proposal?.id, updateResult.proposal?.id);
        const pendingAfterRepeat = yield* kb.listProposals({
          targetScope: "project",
          projectId: PROJECT_A,
          status: "pending",
        });
        assert.strictEqual(
          pendingAfterRepeat.proposals.filter((proposal) => proposal.targetEntryId === created.id)
            .length,
          1,
        );

        // Operator acknowledging fresh resets fingerprints and prunes deleted source files so stale clears.
        const deletedFileEntry = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: "含已删文件的规则",
          summary: "测试死路径清理",
          content: "正文",
          sourceFiles: ["src/billing/refund.ts", "src/billing/deleted.ts"],
        });
        assert.deepStrictEqual(deletedFileEntry.staleSourceFiles, ["src/billing/deleted.ts"]);
        const prunedAck = yield* kb.acknowledgeFresh({ entryId: deletedFileEntry.id });
        assert.deepStrictEqual(prunedAck.sourceFiles, ["src/billing/refund.ts"]);
        assert.isUndefined(prunedAck.staleSourceFiles);

        const acknowledged = yield* kb.acknowledgeFresh({ entryId: created.id });
        assert.isUndefined(acknowledged.staleSourceFiles);

        // Symlink escape outside workspace root is rejected by the unified realPath resolver.
        const fakeFs = FileSystem.makeNoop({
          realPath: (target) =>
            Effect.succeed(
              target.includes("escaped-link.ts") ? path.resolve("/outside/secret.env") : target,
            ),
        });
        const escapedExit = yield* Effect.exit(
          resolveWorkspaceFileWithinRoot(fakeFs, path, config.cwd, "src/escaped-link.ts", {
            operation: "inspectStale",
            preResolvedRealRoot: path.resolve(config.cwd),
          }),
        );
        assert.isTrue(Exit.isFailure(escapedExit));
      }).pipe(
        Effect.provide(
          makeTestLayer({
            autoApprovePromote: true,
            distillPromptHandler: (prompt) => {
              capturedInspectPrompt = prompt;
              inspectCount += 1;
              if (inspectCount === 1) {
                return JSON.stringify({
                  shouldExtract: false,
                  skipReason: "仅调整内部常量注释",
                });
              }
              return JSON.stringify({
                shouldExtract: true,
                title: "退款重试规则",
                summary: "退款最多重试 5 次",
                content: "重试上限已更新为 MAX_REFUND_RETRY = 5。",
                rationale: "检测到 MAX_REFUND_RETRY 由 3 变更为 5",
              });
            },
          }),
        ),
      );
    },
  );

  it.effect(
    "searches full body content, live mounted files, and workspace paths via unified retrieval",
    () =>
      Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const config = yield* ServerConfig.ServerConfig;

        yield* fs.makeDirectory(path.join(config.cwd, "docs"), { recursive: true });
        yield* fs.writeFileString(
          path.join(config.cwd, "docs", "runbook.md"),
          "# 排障手册\n遇到错误码 ERR_QUOTA_BURST 时先降级异步队列。\n",
        );
        yield* kb.mountProjectFile({
          projectId: PROJECT_A,
          relativePath: "docs/runbook.md",
          summary: "运维排障指引",
        });

        const bodyEntry = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: "仓储层设计",
          summary: "基础存储约定",
          content: "所有跨表写操作必须包裹在 SqlClient.withTransaction 事务内，避免产生孤儿记录。",
          sourceFiles: ["apps/server/src/persistence/repo.ts"],
        });

        // Body-only query not present in title or summary
        const bodyHits = yield* kb.list({
          scope: "project",
          projectId: PROJECT_A,
          query: "withTransaction 孤儿",
        });
        assert.strictEqual(bodyHits.entries[0]?.id, bodyEntry.id);
        assert.isDefined(bodyHits.entries[0]?.matchSnippet);

        // Mounted workspace file body search
        const mountedHits = yield* kb.list({
          scope: "project",
          projectId: PROJECT_A,
          query: "ERR_QUOTA_BURST",
        });
        assert.strictEqual(mountedHits.entries[0]?.mountedRelativePath, "docs/runbook.md");

        // Directory proximity search without keyword query
        const pathHits = yield* kb.list({
          scope: "project",
          projectId: PROJECT_A,
          paths: ["apps/server/src/persistence/migrations.ts"],
        });
        assert.strictEqual(pathHits.entries[0]?.id, bodyEntry.id);
      }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect(
    "finds older project entries beyond the latest 40 during post-run stale refresh and dedup",
    () => {
      const capturedPrompts: string[] = [];
      const runId = RunId.make("run_old_45");
      const projections = new Map<ThreadId, OrchestrationV2ThreadProjection>([
        [
          ROOT_THREAD,
          {
            thread: {
              id: ROOT_THREAD,
              projectId: PROJECT_A,
              title: "修改账本对账逻辑",
              branch: "feat/ledger",
              modelSelection: {
                instanceId: ProviderInstanceId.make("codex"),
                model: "gpt-5.4-mini",
              },
              lineage: {
                parentThreadId: null,
                relationshipToParent: null,
                rootThreadId: ROOT_THREAD,
              },
            },
            runs: [{ id: runId, status: "completed" }],
            messages: [
              { id: MessageId.make("msg_u45"), text: "更新 src/payments/ledger.ts 的对账规则" },
              {
                id: MessageId.make("msg_a45"),
                text: "已修改 src/payments/ledger.ts，对账改为按 UTC 日切分并保留差错快照。",
              },
            ],
            turnItems: [
              {
                runId,
                type: "user_message",
                messageId: MessageId.make("msg_u45"),
                text: "更新 src/payments/ledger.ts 的对账规则",
              },
              {
                runId,
                type: "assistant_message",
                messageId: MessageId.make("msg_a45"),
                text: "已修改 src/payments/ledger.ts，对账改为按 UTC 日切分并保留差错快照。",
              },
              {
                runId,
                type: "file_change",
                status: "completed",
                fileName: "src/payments/ledger.ts",
              },
            ],
          } as unknown as OrchestrationV2ThreadProjection,
        ],
      ]);

      return Effect.gen(function* () {
        yield* runMigrations();
        const kb = yield* KnowledgeService.KnowledgeService;
        const config = yield* ServerConfig.ServerConfig;

        const oldEntry = yield* kb.upsert({
          scope: "project",
          projectId: PROJECT_A,
          title: "支付账本对账规范",
          summary: "按自然日切分账本",
          content: "旧规则：按本地时区自然日切分。",
          sourceFiles: ["src/payments/ledger.ts"],
        });

        for (let i = 0; i < 45; i++) {
          yield* kb.upsert({
            scope: "project",
            projectId: PROJECT_A,
            title: `其他模块杂项_${i}`,
            summary: `杂项记录 ${i}`,
            content: `无关正文 ${i}`,
          });
        }

        const evalRes = yield* kb.evaluateRunForKnowledge({
          cwd: config.cwd,
          threadId: ROOT_THREAD,
          runId,
        });
        assert.isTrue(evalRes.evaluated);
        assert.strictEqual(evalRes.createdOrUpdatedProposals, 1);
        assert.isTrue(capturedPrompts.some((prompt) => prompt.includes(oldEntry.id)));

        const proposals = yield* kb.listProposals({
          targetScope: "project",
          projectId: PROJECT_A,
          status: "pending",
        });
        assert.strictEqual(proposals.proposals[0]?.mode, "update");
        assert.strictEqual(proposals.proposals[0]?.targetEntryId, oldEntry.id);
      }).pipe(
        Effect.provide(
          makeTestLayer({
            projections,
            distillPromptHandler: (prompt) => {
              capturedPrompts.push(prompt);
              return JSON.stringify({
                shouldExtract: true,
                title: "支付账本对账规范",
                summary: "改为 UTC 日切分",
                content: "新规则：按 UTC 日切分并保留差错快照。",
                rationale: "账本切分策略更新",
              });
            },
          }),
        ),
      );
    },
  );
});
