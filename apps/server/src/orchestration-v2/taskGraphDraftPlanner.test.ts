import { ProviderInstanceId, graphPlanIssue } from "@agentrouter/contracts";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import {
  availableGraphRoles,
  buildTaskGraphDraftPrompt,
  collectProjectSnapshot,
  normalizeGeneratedTaskGraphPlan,
  type AvailablePlannerModel,
} from "./taskGraphDraftPlanner.ts";

const codexId = ProviderInstanceId.make("codex");
const agyId = ProviderInstanceId.make("antigravity");

const models: readonly AvailablePlannerModel[] = [
  { instanceId: codexId, providerName: "Codex", slug: "gpt-6-luna", name: "GPT-6-Luna" },
  { instanceId: agyId, providerName: "Antigravity", slug: "gemini-3", name: "Gemini 3" },
];

it.effect(
  "normalizes LLM task graph output, preserves valid per-node models, and fixes invalid edges",
  () =>
    Effect.gen(function* () {
      const roles = availableGraphRoles([]);
      const plan = yield* normalizeGeneratedTaskGraphPlan(
        {
          goal: "为登录模块增加 2FA 并审查",
          projectContext: "Monorepo 项目，包含 apps/web 与 apps/server。",
          nodes: [
            {
              id: "design plan",
              title: "方案设计",
              task: "梳理现有 auth 流程并给出 2FA 方案",
              role: "design",
              after: ["review"],
              workspace: "shared",
              modelInstanceId: agyId,
              modelSlug: "gemini-3",
            },
            {
              id: "impl",
              title: "前后端实现",
              task: "实现 TOTP 签发与校验界面",
              role: "unknown-role",
              after: ["design plan"],
              workspace: "worktree",
              modelInstanceId: codexId,
              modelSlug: "gpt-6-luna",
            },
            {
              id: "review",
              title: "集成审查",
              task: "审查全部合并改动",
              role: "review",
              after: ["impl", "design plan"],
              workspace: "integrated",
              modelInstanceId: "missing-provider",
              modelSlug: "nope",
            },
          ],
        },
        {
          userPrompt: "加 2FA",
          defaultModel: { instanceId: codexId, model: "gpt-6-luna" },
          mode: "full-access",
          roles,
          models,
          isScratchProject: false,
        },
      );

      assert.isUndefined(graphPlanIssue(plan));
      assert.equal(plan.projectContext, "Monorepo 项目，包含 apps/web 与 apps/server。");
      assert.deepEqual(
        plan.nodes.map((n) => n.id),
        ["design_plan", "impl", "review"],
      );
      assert.deepEqual(plan.nodes[0]?.model, { instanceId: agyId, model: "gemini-3" });
      assert.equal(plan.nodes[1]?.role, "implementation");
      assert.equal(plan.nodes[1]?.autoCapture, true);
      assert.deepEqual(plan.nodes[1]?.model, { instanceId: codexId, model: "gpt-6-luna" });
      assert.isUndefined(plan.nodes[2]?.model);
      assert.equal(plan.nodes[2]?.workspace, "integrated");

      const rolesWithExhaustedDefault = availableGraphRoles([
        {
          id: "review",
          label: "代码审查",
          prompt: "审查代码",
          defaultModel: { instanceId: agyId, model: "claude-opus-5-5" },
        },
      ]);
      const pinnedPlan = yield* normalizeGeneratedTaskGraphPlan(
        {
          goal: "仅使用可用模型",
          projectContext: "",
          nodes: [
            {
              id: "audit",
              title: "安全审查",
              task: "检查鉴权逻辑",
              role: "review",
              after: [],
              workspace: "shared",
              modelInstanceId: agyId,
              modelSlug: "claude-opus-5-5",
            },
          ],
        },
        {
          userPrompt: "检查鉴权",
          defaultModel: { instanceId: agyId, model: "gemini-3" },
          mode: "full-access",
          roles: rolesWithExhaustedDefault,
          models,
          isScratchProject: false,
        },
      );
      assert.deepEqual(pinnedPlan.nodes[0]?.model, { instanceId: agyId, model: "gemini-3" });
    }),
);

it.live("collects real workspace directory and manifest context for the planner prompt", () =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const cwd = yield* fs.makeTempDirectoryScoped({ prefix: "planner-snapshot-" });
    yield* fs.makeDirectory(`${cwd}/src`, { recursive: true });
    yield* fs.writeFileString(`${cwd}/package.json`, '{"name":"demo-app"}');
    yield* fs.writeFileString(`${cwd}/src/index.ts`, "export const ok = true;");
    const snapshot = yield* collectProjectSnapshot(cwd);
    const prompt = buildTaskGraphDraftPrompt({
      userPrompt: "新增导出接口",
      projectTitle: "demo-app",
      projectSnapshot: snapshot,
      roles: availableGraphRoles([]),
      models,
      defaultModel: { instanceId: codexId, model: "gpt-6-luna" },
      isScratchProject: false,
    });
    assert.include(snapshot, "package.json");
    assert.include(snapshot, "index.ts");
    assert.include(prompt, "demo-app");
    assert.include(prompt, "gpt-6-luna");
    assert.include(prompt, "gemini-3");
  }).pipe(Effect.provide(NodeServices.layer)),
);
