import { expect, it } from "vite-plus/test";
import {
  projectAgentRole,
  renderAgentRole,
  restoreRoleTemplate,
  roleTemplateIssue,
  roleVariableFields,
} from "./agentRoles.ts";

it("uses project and node inputs once and reports missing referenced values", () => {
  const role = {
    ...projectAgentRole("backend")!,
    prompt: "后端角色\n{{api_contract}}\n{{task}}\n{{checks}}",
    nodeVariables: [{ name: "checks", label: "验收项", required: true }],
  };
  const project = {
    variables: [{ name: "api_contract", label: "接口契约", required: true, value: "v2\n{{task}}" }],
  };
  expect(renderAgentRole(role, { project, task: "实现接口" })).toMatchObject({
    issue: expect.stringContaining("验收项"),
  });
  expect(
    renderAgentRole(role, { project, task: "实现接口", values: { checks: "返回 401" } }),
  ).toEqual({
    text: "后端角色\nv2\n{{task}}\n实现接口\n返回 401",
  });
  expect(renderAgentRole({ ...role, prompt: "旧指令" }, { task: "实现接口" })).toEqual({
    text: "旧指令\n\n本次任务：\n实现接口",
  });
  expect(roleTemplateIssue({ ...role, prompt: "{{task}}\n{{missing}}" }, project)).toContain(
    "未定义变量",
  );
  expect(roleTemplateIssue({ ...role, prompt: "{{task}} {{task}}" }, project)).toContain(
    "只能包含一个",
  );
  expect(roleVariableFields({ ...role, prompt: "{{task}}" }, project).node).toEqual([]);
  expect(
    restoreRoleTemplate({ ...role, maxRuntimeMode: "approval-required", readOnly: true }),
  ).toEqual({
    ...projectAgentRole("backend"),
    maxRuntimeMode: "approval-required",
    readOnly: true,
  });
  expect(projectAgentRole("debugger")?.label).toBe("问题排查与修复");
  expect(projectAgentRole("review")?.prompt).toContain("NO_ISSUES");
  expect(projectAgentRole("review")?.prompt).toContain("REVIEW_BLOCKED");
  expect(projectAgentRole("review")?.prompt).toContain("path/to/file.ts:42");
});
