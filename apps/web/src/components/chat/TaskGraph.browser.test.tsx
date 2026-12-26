import {
  EnvironmentId,
  KnowledgeEntryId,
  KnowledgeHistoryId,
  ProjectId,
  ProviderDriverKind,
  ProviderInstanceId,
  ThreadId,
  RunId,
  type GraphChange,
  type GraphRecord,
  type ServerProvider,
  type ServerSettingsPatch,
} from "@agentrouter/contracts";
import { expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "../../../test/render";
import {
  TaskGraphButton,
  TaskGraphConversationResults,
  TaskGraphStatusBar,
  TaskGraphWorkbench,
} from "./TaskGraph";
import { knowledgeReadQuery } from "../../state/knowledge";
import "~/index.css";

const calls = vi.hoisted(() => ({
  change: vi.fn<(v: { input: GraphChange }) => Promise<unknown>>(),
  generateDraft: vi.fn<(v: { input: unknown }) => Promise<unknown>>(),
  clearDraft: vi.fn<(v: { input: unknown }) => Promise<unknown>>(),
  settings: vi.fn<(v: { input: { patch: ServerSettingsPatch } }) => Promise<unknown>>(),
  record: vi.fn<() => GraphRecord | null>(),
  result: vi.fn<(atom: unknown) => { content: string } | undefined>(),
  settingsTag: Symbol("settings"),
  generateTag: Symbol("generateDraft"),
  clearTag: Symbol("clearDraft"),
  costSummaryTag: Symbol("costSummary"),
}));
vi.mock(import("../../state/use-atom-command"), () => ({
  useAtomCommand: ((command: { tag?: symbol }) =>
    command.tag === calls.settingsTag
      ? calls.settings
      : command.tag === calls.generateTag
        ? calls.generateDraft
        : command.tag === calls.clearTag
          ? calls.clearDraft
          : calls.change) as never,
}));
vi.mock(import("../../state/query"), async (original) => ({
  ...(await original()),
  useEnvironmentQuery: ((atom: unknown) => ({
    isSuccess: true,
    data:
      atom === null || atom === calls.costSummaryTag
        ? null
        : (calls.result(atom) ?? calls.record()),
    error: null,
  })) as never,
}));
vi.mock(import("../../state/server"), async (original) => {
  const actual = await original();
  const { Atom } = await import("effect/reactivity");
  const config = Atom.make({
    environment: { capabilities: { taskGraphs: true, agentRoleTemplates: true } },
    settings: { projectSettingsOverrides: {} },
  });
  const allowed = Atom.make(true);
  return {
    ...actual,
    serverEnvironment: {
      configValueAtom: () => config,
      updateSettings: { tag: calls.settingsTag, permissionAtom: () => allowed },
    } as never,
  };
});
vi.mock(import("@agentrouter/client-runtime/state/task-graphs"), async (original) => {
  const actual = await original(),
    { Atom } = await import("effect/reactivity");
  const allow = Atom.make(true);
  return {
    ...actual,
    createTaskGraphAtoms: ((...args: Parameters<typeof actual.createTaskGraphAtoms>) => {
      const result = actual.createTaskGraphAtoms(...args);
      return {
        ...result,
        change: { ...result.change, permissionAtom: () => allow },
        apply: { ...result.apply, permissionAtom: () => allow },
        generateDraft: {
          ...result.generateDraft,
          tag: calls.generateTag,
          permissionAtom: () => allow,
        },
        clearDraft: { ...result.clearDraft, tag: calls.clearTag, permissionAtom: () => allow },
        costSummary: (() => calls.costSummaryTag) as never,
      };
    }) as typeof actual.createTaskGraphAtoms,
  };
});
function setup() {
  calls.record.mockReset().mockReturnValue(null);
  calls.result.mockReset();
  calls.change.mockReset().mockResolvedValue({ _tag: "Success", value: { revision: 1 } });
  calls.generateDraft.mockReset().mockResolvedValue({
    _tag: "Success",
    value: {
      goal: "为登录模块增加双因素认证",
      projectContext: "基于现有认证服务与 Web 端构建。",
      model: selectedModel,
      mode: "full-access",
      nodes: [
        {
          id: "backend",
          title: "后端实现",
          task: "实现 TOTP 签发与校验",
          role: "backend",
          after: [],
          workspace: "worktree",
          autoCapture: true,
          model: selectedModel,
        },
        {
          id: "frontend",
          title: "前端实现",
          task: "实现绑定与验证界面",
          role: "frontend",
          after: [],
          workspace: "worktree",
          autoCapture: true,
          model: selectedModel,
        },
        {
          id: "review",
          title: "独立集成审查",
          task: "合并审查前后端改动",
          role: "review",
          after: ["backend", "frontend"],
          workspace: "integrated",
          model: selectedModel,
        },
      ],
    },
  });
  calls.clearDraft.mockReset().mockResolvedValue({ _tag: "Success", value: undefined });
  calls.settings.mockReset().mockImplementation(async ({ input }) => ({
    _tag: "Success",
    value: { projectSettingsOverrides: input.patch.projectSettingsOverrides },
  }));
}

const defaultModel = { instanceId: ProviderInstanceId.make("devReplay"), model: "example" };
const selectedModel = { instanceId: ProviderInstanceId.make("special"), model: "reviewer" };
const providers: readonly ServerProvider[] = [
  {
    instanceId: selectedModel.instanceId,
    driver: ProviderDriverKind.make("acpRegistry"),
    displayName: "Replay",
    enabled: true,
    installed: true,
    status: "ready",
    version: null,
    auth: { status: "authenticated" },
    checkedAt: "2026-12-17T00:00:00Z",
    supportedRuntimeModes: ["approval-required", "full-access"],
    models: [
      { slug: selectedModel.model, name: "Review Model", isCustom: true, capabilities: null },
    ],
    skills: [],
    slashCommands: [],
  },
];

it("keeps both developers parallel and dispatches the selected review prerequisites only on start", async () => {
  setup();
  await page.viewport(1280, 900);
  await using screen = await render(
    <TaskGraphButton
      projectId={ProjectId.make("acme")}
      threadId={ThreadId.make("preflight")}
      environmentId={EnvironmentId.make("dev")}
      model={defaultModel}
      mode="full-access"
      roles={[]}
      providers={providers}
      onOpenThread={() => {}}
    />,
  );
  await screen.getByRole("button", { name: "任务图", exact: true }).click();
  const popup = page.getByRole("dialog"),
    start = popup.getByRole("button", { name: "启动任务图" });
  await expect.element(start).toBeDisabled();
  await popup.getByRole("textbox", { name: "任务目标" }).fill("合并审查示例");
  for (const [i, role] of ["frontend", "backend", "review"].entries()) {
    if (i) await popup.getByRole("button", { name: "添加 Agent" }).click();
    await popup.getByRole("textbox", { name: "节点名称" }).fill(["表单", "接口", "审查"][i]!);
    await popup.getByRole("textbox", { name: "具体任务" }).fill("验证指定行为");
    await popup.getByRole("combobox", { name: "角色" }).selectOptions(role);
  }
  const flow = popup.getByRole("list", { name: "节点与依赖" });
  const review = popup.getByRole("group", { name: "审查的配置", exact: true });
  await review.getByRole("checkbox", { name: "表单" }).click();
  await review.getByRole("checkbox", { name: "接口" }).click();
  const modelPicker = review.getByRole("combobox", { name: "模型" });
  await modelPicker.selectOptions(
    modelPicker.getByRole("option", { name: "Replay · Review Model" }),
  );
  const mode = review.getByRole("combobox", { name: "运行模式" });
  await expect
    .element(mode.getByRole("option", { name: "自动（不可用）", exact: true }))
    .toBeDisabled();
  await mode.selectOptions("approval-required");
  await expect.element(flow.getByRole("button", { name: /审查.*等 表单、接口/ })).toBeVisible();
  await page.viewport(414, 896);
  await flow.getByRole("button", { name: /审查.*等 表单、接口/ }).click();
  await expect.element(popup.getByRole("region", { name: "节点详情", exact: true })).toHaveFocus();
  await popup.getByRole("button", { name: "返回执行关系" }).click();
  await expect.element(popup.getByRole("region", { name: "执行关系", exact: true })).toHaveFocus();
  await page.viewport(1280, 900);
  await flow.getByRole("button", { name: /表单.*可直接开始/ }).click();
  await expect
    .element(flow.getByRole("button", { name: "删除节点：表单", exact: true }))
    .toBeDisabled();
  await popup.getByRole("button", { name: "添加 Agent" }).click();
  await flow.getByRole("button", { name: /表单.*可直接开始/ }).click();
  await flow.getByRole("button", { name: "删除节点：Agent 4", exact: true }).click();
  await expect
    .element(flow.getByRole("button", { name: /Agent 4.*可直接开始/ }))
    .not.toBeInTheDocument();
  await expect.element(popup.getByRole("textbox", { name: "节点名称" })).toHaveValue("表单");
  const reverse = popup
    .getByRole("group", { name: "表单的配置", exact: true })
    .getByRole("checkbox", { name: "审查（会成环）" });
  await expect.element(reverse).toBeDisabled();
  expect(calls.change).not.toHaveBeenCalled();
  await start.click();
  const action = calls.change.mock.calls[0]?.[0].input.action;
  expect(action?.type).toBe("start");
  if (action?.type !== "start") throw new Error("No graph start");
  const [a, b, c] = action.plan.nodes;
  expect([a?.role, b?.role, c?.role]).toEqual(["frontend", "backend", "review"]);
  expect([a?.after, b?.after, c?.after]).toEqual([[], [], [a?.id, b?.id]]);
  expect(c).toMatchObject({ model: selectedModel, mode: "approval-required" });
  expect(action.promptDigest).toMatch(/^[0-9a-f]{64}$/);
});

it("edits a project template without discarding the node and previews the values the agent will receive", async () => {
  setup();
  await using screen = await render(
    <TaskGraphButton
      projectId={ProjectId.make("acme")}
      threadId={ThreadId.make("template-preview")}
      environmentId={EnvironmentId.make("dev")}
      model={{ instanceId: ProviderInstanceId.make("devReplay"), model: "example" }}
      mode="approval-required"
      roles={[]}
      providers={[]}
      onOpenThread={() => {}}
    />,
  );
  await screen.getByRole("button", { name: "任务图", exact: true }).click();
  const popup = page.getByRole("dialog");
  await popup.getByRole("textbox", { name: "任务目标" }).fill("上线登录");
  await popup.getByRole("textbox", { name: "项目背景", exact: true }).fill("本次使用 PostgreSQL");
  await popup.getByRole("textbox", { name: "节点名称" }).fill("接口");
  const preview = popup.getByRole("region", { name: "发送正文" });
  await popup.getByRole("combobox", { name: "角色" }).selectOptions("frontend");
  await expect.element(preview).not.toBeInTheDocument();
  await popup.getByText("预览发送内容", { exact: true }).click();
  await expect.element(preview).toBeVisible();
  expect(preview.element().textContent).toContain("你是一名资深前端开发工程师。");
  await popup.getByRole("combobox", { name: "角色" }).selectOptions("backend");
  expect(preview.element().textContent).toContain("你是一名资深后端开发工程师。");
  expect(preview.element().textContent).toContain("待填写：具体任务");
  await popup.getByRole("textbox", { name: "具体任务" }).fill("实现登录接口");
  await popup.getByRole("button", { name: "编辑项目模板" }).click();
  await popup
    .getByRole("textbox", { name: "角色提示词模板" })
    .fill("你是一名后端工程师。\n{{project_context}}\n{{task}}\n{{checks}}");
  await popup
    .getByRole("textbox", { name: "项目背景", exact: true })
    .last()
    .fill("Acme 使用 SQLite");
  await popup.getByRole("button", { name: "添加节点变量" }).click();
  await popup.getByRole("textbox", { name: "变量名" }).fill("checks");
  await popup.getByRole("textbox", { name: "显示名称" }).fill("验收项");
  await popup.getByRole("checkbox", { name: "必填" }).click();
  await popup.getByRole("button", { name: "保存项目模板" }).click();
  await expect
    .element(popup.getByRole("textbox", { name: "具体任务" }))
    .toHaveValue("实现登录接口");
  await expect.element(popup.getByRole("button", { name: "启动任务图" })).toBeDisabled();
  await popup.getByRole("textbox", { name: "验收项（必填）" }).fill("未登录应返回 401");
  await popup.getByText("预览发送内容", { exact: true }).click();
  await expect.element(preview).toBeVisible();
  expect(preview.element().textContent).toBe(
    "你是一名后端工程师。\n本次使用 PostgreSQL\n实现登录接口\n未登录应返回 401",
  );
  expect(
    calls.settings.mock.calls[0]?.[0].input.patch.projectSettingsOverrides?.[ProjectId.make("acme")]
      ?.agentRoleInputs?.context,
  ).toBe("Acme 使用 SQLite");
  expect(calls.change).not.toHaveBeenCalled();
  const start = popup.getByRole("button", { name: "启动任务图" });
  await start.click();
  expect(calls.change.mock.calls[0]?.[0].input.action).toMatchObject({
    type: "start",
    plan: {
      projectContext: "本次使用 PostgreSQL",
      nodes: [{ task: "实现登录接口", roleValues: { checks: "未登录应返回 401" } }],
    },
    promptDigest: expect.stringMatching(/^[0-9a-f]{64}$/),
  });
});

it("shows a waiting agent and its blocked dependent on the same graph without navigating on selection", async () => {
  setup();
  const projectId = ProjectId.make("acme");
  const threadId = ThreadId.make("active-graph");
  const child = ThreadId.make("backend");
  const openThread = vi.fn();
  const record: GraphRecord = {
    projectId,
    threadId,
    revision: 2,
    generation: 1,
    phase: "active",
    plan: {
      goal: "交付并审查登录",
      model: defaultModel,
      mode: "full-access",
      nodes: [
        {
          id: "backend",
          role: "backend",
          title: "实现登录",
          task: "实现登录",
          after: [],
          workspace: "shared",
        },
        {
          id: "review",
          role: "review",
          title: "审查登录",
          task: "审查登录",
          after: ["backend"],
          workspace: "shared",
        },
      ],
    },
    attempts: [
      {
        id: "backend",
        attempt: 1,
        state: "waiting",
        model: selectedModel,
        mode: "approval-required",
        roleLabel: "后端开发",
        rolePrompt: "实现登录",
        child,
        dispatched: true,
      },
      {
        id: "review",
        attempt: 1,
        state: "pending",
        model: defaultModel,
        mode: "full-access",
        roleLabel: "代码审查",
        rolePrompt: "审查登录",
      },
    ],
  };
  calls.record.mockReturnValue(record);
  await using screen = await render(
    <TaskGraphButton
      environmentId={EnvironmentId.make("dev")}
      projectId={projectId}
      threadId={threadId}
      model={defaultModel}
      mode="full-access"
      roles={[]}
      providers={providers}
      onOpenThread={openThread}
    />,
  );
  await screen.getByRole("button", { name: "任务图", exact: true }).click();
  const popup = page.getByRole("dialog");
  const flow = popup.getByRole("list", { name: "节点与依赖" });
  const review = flow.getByRole("button", { name: "审查登录，等待前置" });
  await review.click();
  await expect.element(popup.getByText("等待 实现登录 完成", { exact: true })).toBeVisible();
  expect(openThread).not.toHaveBeenCalled();
  await flow.getByRole("button", { name: "实现登录，等待输入或审批" }).click();
  await expect.element(popup.getByText("打开节点线程，查看需要回答或批准的请求。")).toBeVisible();
  await popup.getByRole("button", { name: "打开节点线程" }).click();
  expect(openThread).toHaveBeenCalledWith(child);
  const pending = {
    ...record.attempts[0]!,
    state: "needs_report" as const,
    runId: RunId.make("clarification"),
    stage: "本轮已结束",
    result: "只梳理还是修改代码？",
  };
  calls.record.mockReturnValue({
    ...record,
    completionRule: "explicit",
    attempts: [pending, record.attempts[1]!],
  });
  await screen.rerender(
    <TaskGraphWorkbench
      projectId={projectId}
      threadId={threadId}
      environmentId={EnvironmentId.make("dev")}
      model={defaultModel}
      mode="full-access"
      roles={[]}
      providers={providers}
      renderChild={(id) => <p>执行详情：{id}</p>}
      onOpenThread={openThread}
    />,
  );
  await expect.element(screen.getByText("只梳理还是修改代码？")).toBeVisible();
  await screen.getByRole("textbox", { name: "回复此节点" }).fill("只梳理");
  await screen.getByRole("button", { name: "回复此节点" }).click();
  expect(calls.change.mock.calls.at(-1)?.[0].input).toMatchObject({
    threadId,
    action: { type: "answer", node: pending.id, runId: pending.runId, text: "只梳理" },
  });
  await screen.getByRole("button", { name: "执行详情", exact: true }).click();
  await expect.element(screen.getByText(`执行详情：${child}`)).toBeVisible();

  calls.record.mockReturnValue({
    ...record,
    attempts: [
      { ...pending, state: "awaiting_artifact", result: "工作区路径不可用。" },
      record.attempts[1]!,
    ],
  });
  await screen.rerender(
    <TaskGraphButton
      environmentId={EnvironmentId.make("dev")}
      projectId={projectId}
      threadId={threadId}
      model={defaultModel}
      mode="full-access"
      roles={[]}
      providers={providers}
      onOpenThread={openThread}
    />,
  );
  await screen.getByRole("button", { name: "任务图", exact: true }).click();
  await expect
    .element(popup.getByRole("button", { name: "确认取舍并固定版本" }))
    .not.toBeInTheDocument();
  await popup.getByRole("button", { name: "重新检查工作区" }).click();
  expect(calls.change.mock.calls.at(-1)?.[0].input.action).toEqual({
    type: "capture",
    node: "backend",
  });

  const environmentId = EnvironmentId.make("dev");
  const report = {
    entryId: KnowledgeEntryId.make("review-report"),
    historyId: KnowledgeHistoryId.make("submitted-version"),
  };
  const reportQuery = knowledgeReadQuery({ environmentId, input: report });
  calls.result.mockImplementation((atom) =>
    atom === reportQuery
      ? { content: "## 登录审查结论\n检查全部通过。\n\n- src/auth.ts:12,34" }
      : undefined,
  );
  await screen.rerender(
    <TaskGraphConversationResults
      record={{
        ...record,
        phase: "completed",
        completionRule: "explicit",
        attempts: [
          { ...pending, state: "completed" },
          { ...record.attempts[1]!, state: "completed", handoff: report },
        ],
      }}
      environmentId={environmentId}
    />,
  );
  await expect.element(screen.getByRole("heading", { name: "登录审查结论" })).toBeVisible();
  await expect.element(screen.getByText("src/auth.ts:12,34")).toBeVisible();
  await expect.element(screen.getByText("该节点未固定代码版本。")).toBeVisible();
  await expect
    .element(screen.getByRole("button", { name: "查看 src/auth.ts 第 12 行" }))
    .not.toBeInTheDocument();
  await expect.element(screen.getByText(`执行详情：${child}`)).not.toBeInTheDocument();
  await expect.element(screen.getByRole("button", { name: /任务图成果/ })).not.toBeInTheDocument();
});

it("synthesizes a draft from one sentence, keeps workbench open on save, and defaults awaiting_artifact files checked", async () => {
  setup();
  await page.viewport(1280, 900);
  const openThread = vi.fn();
  const projectId = ProjectId.make("acme");
  const threadId = ThreadId.make("workbench-draft");
  const agyId = ProviderInstanceId.make("antigravity");
  const agyProvider: ServerProvider = {
    instanceId: agyId,
    driver: ProviderDriverKind.make("antigravity"),
    displayName: "Antigravity",
    enabled: true,
    installed: true,
    status: "ready",
    version: null,
    auth: { status: "authenticated" },
    checkedAt: "2026-12-17T00:00:00Z",
    supportedRuntimeModes: ["approval-required", "full-access"],
    models: [
      { slug: "claude-opus-5-5", name: "Claude Opus 5.5", isCustom: false, capabilities: null },
      { slug: "gemini-neon", name: "Gemini Neon", isCustom: false, capabilities: null },
    ],
    usageLimits: {
      checkedAt: "2026-12-17T00:00:00Z",
      windows: [
        {
          id: "3p-weekly",
          kind: "weekly",
          label: "Claude & GPT (shared) · Weekly",
          usedPercent: 100,
        },
        {
          id: "gemini-5h",
          kind: "session",
          label: "Gemini · 5-hour",
          usedPercent: 36,
        },
      ],
    },
    skills: [],
    slashCommands: [],
  };
  await using screen = await render(
    <TaskGraphWorkbench
      projectId={projectId}
      threadId={threadId}
      environmentId={EnvironmentId.make("dev")}
      model={{ instanceId: agyId, model: "claude-opus-5-5" }}
      mode="full-access"
      roles={[]}
      providers={[agyProvider, ...providers]}
      onOpenThread={openThread}
    />,
  );
  const plannerPicker = screen.getByRole("combobox", { name: "生成草稿所用模型" });
  await expect
    .element(
      plannerPicker.getByRole("option", { name: "Antigravity · Claude Opus 5.5（额度已用尽）" }),
    )
    .toBeDisabled();
  await expect
    .element(plannerPicker.getByRole("option", { name: "自动选用可用模型 · Gemini Neon" }))
    .toBeInTheDocument();
  await screen
    .getByRole("textbox", { name: "一句话生成任务图草稿" })
    .fill("给登录模块加双因素认证，前端和后端并行开发");
  await screen.getByRole("button", { name: "生成草稿" }).click();
  expect(calls.generateDraft).toHaveBeenCalledTimes(1);
  expect(calls.generateDraft.mock.calls[0]?.[0].input).toMatchObject({
    model: { instanceId: agyId, model: "gemini-neon" },
  });
  const flow = screen.getByRole("list", { name: "节点与依赖" });
  await expect.element(flow.getByRole("button", { name: /^后端实现，可直接开始$/ })).toBeVisible();
  await expect.element(flow.getByRole("button", { name: /^前端实现，可直接开始$/ })).toBeVisible();
  await expect
    .element(flow.getByRole("button", { name: /^独立集成审查，等 后端实现、前端实现$/ }))
    .toBeVisible();
  await screen.getByRole("button", { name: "保存草稿" }).click();
  expect(calls.change.mock.calls.at(-1)?.[0].input.action.type).toBe("save");
  expect(openThread).not.toHaveBeenCalled();
  await screen.getByRole("button", { name: "清空草稿" }).click();
  await page.getByRole("button", { name: "确认清空" }).click();
  await expect.element(screen.getByRole("textbox", { name: "任务目标" })).toHaveValue("");

  const awaitingRecord: GraphRecord = {
    projectId,
    threadId,
    revision: 4,
    generation: 1,
    phase: "active",
    completionRule: "explicit",
    plan: {
      goal: "固定改动验证",
      model: selectedModel,
      mode: "full-access",
      nodes: [
        {
          id: "impl",
          title: "核心实现",
          task: "修改文件",
          role: "implementation",
          after: [],
          workspace: "worktree",
          autoCapture: false,
        },
      ],
    },
    attempts: [
      {
        id: "impl",
        attempt: 1,
        state: "awaiting_artifact",
        roleLabel: "开发",
        rolePrompt: "修改文件",
        model: selectedModel,
        mode: "full-access",
        child: ThreadId.make("impl-child"),
        dispatched: true,
        files: ["src/a.ts", "src/b.ts"],
      },
    ],
  };
  calls.record.mockReturnValue(awaitingRecord);
  await screen.rerender(
    <TaskGraphWorkbench
      projectId={projectId}
      threadId={threadId}
      environmentId={EnvironmentId.make("dev")}
      model={selectedModel}
      mode="full-access"
      roles={[]}
      providers={providers}
      onOpenThread={openThread}
    />,
  );
  await expect.element(screen.getByRole("checkbox", { name: "src/a.ts" })).toBeChecked();
  await expect.element(screen.getByRole("checkbox", { name: "src/b.ts" })).toBeChecked();
  const confirmButton = screen.getByRole("button", { name: "确认取舍并固定版本" });
  await screen.getByRole("button", { name: "取消全选" }).click();
  await expect.element(confirmButton).toBeDisabled();
  await screen.getByRole("button", { name: "全选" }).click();
  await confirmButton.click();
  expect(calls.change.mock.calls.at(-1)?.[0].input.action).toEqual({
    type: "capture",
    node: "impl",
    include: ["src/a.ts", "src/b.ts"],
  });

  const onOpenGraph = vi.fn();
  await screen.rerender(<TaskGraphStatusBar record={awaitingRecord} onOpenGraph={onOpenGraph} />);
  await screen.getByRole("button", { name: "去处理 (1)" }).click();
  expect(onOpenGraph).toHaveBeenCalledWith("impl");
  await screen.getByRole("button", { name: "收起任务图状态栏" }).click();
  await expect.element(screen.getByRole("button", { name: "去处理 (1)" })).not.toBeInTheDocument();
  await screen.getByRole("button", { name: "展开任务图状态栏" }).click();
  await expect.element(screen.getByRole("button", { name: "去处理 (1)" })).toBeVisible();
});
