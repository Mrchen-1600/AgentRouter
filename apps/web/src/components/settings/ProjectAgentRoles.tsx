import { useState } from "react";
import {
  AuthSettingsWriteScope,
  RuntimeMode,
  ProjectAgentRole,
  projectAgentRole,
  restoreRoleTemplate,
  roleTemplateIssue,
  projectRoleTemplatesIssue,
  roleTemplateText,
  type AgentRoleProjectInputs,
  type ProjectId,
  type EnvironmentId,
  type ModelSelection,
} from "@agentrouter/contracts";
import { graphRoleOptions } from "@agentrouter/client-runtime/state/task-graphs";
import { useAtomValue } from "@effect/atom-react";
import * as Schema from "effect/Schema";
import { useEnvironmentScope } from "../../state/session";
import { serverEnvironment } from "../../state/server";
import { useEnvironmentSettings, useUpdateEnvironmentSettings } from "../../hooks/useSettings";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { randomUUID } from "../../lib/utils";
import { RoleTemplateFields } from "./RoleTemplateFields";
const validRole = Schema.is(ProjectAgentRole);

export function ProjectAgentRoles({
  environmentId,
  projectId,
  checkout,
}: {
  environmentId: EnvironmentId;
  projectId: ProjectId;
  checkout?: string;
}) {
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const entry = useEnvironmentSettings(environmentId, (s) => s.projectSettingsOverrides[projectId]);
  const persist = useUpdateEnvironmentSettings(environmentId),
    writable = useEnvironmentScope(environmentId, AuthSettingsWriteScope);
  const [draft, setDraft] = useState<ProjectAgentRole | null>(null),
    [error, setError] = useState("");
  const [project, setProject] = useState<AgentRoleProjectInputs>({});
  if (!config?.environment.capabilities.taskGraphs) return null;
  const saved = entry?.agentRoles ?? [],
    roles = graphRoleOptions(saved);
  const models = config.providers.flatMap((p) =>
    p.models.map((m) => ({ instanceId: p.instanceId, model: m.slug })),
  );
  const same = (a: ModelSelection | undefined, b: ModelSelection) =>
    a?.instanceId === b.instanceId && a.model === b.model;
  const templates = config.environment.capabilities.agentRoleTemplates;
  const savedInputs = entry?.agentRoleInputs;
  const save = (next: readonly ProjectAgentRole[], inputs = savedInputs) => {
    persist({
      projectSettingsOverrides: {
        [projectId]: { ...entry, agentRoles: next, ...(inputs ? { agentRoleInputs: inputs } : {}) },
      },
    });
    setDraft(null);
    setError("");
  };
  return (
    <section className="space-y-3">
      <h3>{checkout ? `项目 Agent 角色 · ${checkout}` : "项目 Agent 角色"}</h3>
      <p className="text-sm text-muted-foreground">
        为本项目设置角色指令、可用模型和运行权限。已有任务保留启动时的角色指令。
      </p>
      <div className="flex flex-wrap gap-2">
        {roles.map((r) => (
          <Button
            key={r.id}
            size="xs"
            variant="outline"
            onClick={() => {
              setDraft(templates ? { ...r, prompt: roleTemplateText(r.prompt) } : r);
              setProject(savedInputs ?? {});
              setError("");
            }}
          >
            {r.label}
          </Button>
        ))}
        {writable && (
          <Button
            size="xs"
            variant="outline"
            onClick={() => {
              setDraft({
                id: `project:r-${randomUUID()}`,
                label: "",
                prompt: templates ? "本次任务：\n{{task}}" : "",
              });
              setProject(savedInputs ?? {});
              setError("");
            }}
          >
            添加角色
          </Button>
        )}
      </div>
      {draft && (
        <fieldset className="grid gap-2" disabled={!writable}>
          <label>
            名称
            <Input
              value={draft.label}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
            />
          </label>
          {templates ? (
            <RoleTemplateFields
              role={draft}
              project={project}
              onRole={setDraft}
              onProject={setProject}
            />
          ) : (
            <label>
              角色指令
              <Textarea
                value={draft.prompt}
                onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
              />
            </label>
          )}
          <label>
            默认模型{" "}
            <select
              value={models.findIndex((m) => same(draft.defaultModel, m))}
              onChange={(e) => {
                const { defaultModel: _, ...rest } = draft;
                const m = models[Number(e.target.value)];
                setDraft(m ? { ...rest, defaultModel: m } : rest);
              }}
            >
              <option value={-1}>继承</option>
              {models.map((m, i) => (
                <option key={`${m.instanceId}:${m.model}`} value={i}>
                  {m.instanceId} · {m.model}
                </option>
              ))}
            </select>
          </label>
          <label>
            最高权限{" "}
            <select
              value={draft.maxRuntimeMode ?? ""}
              onChange={(e) => {
                const { maxRuntimeMode: _, ...rest } = draft;
                const m = RuntimeMode.literals.find((x) => x === e.target.value);
                setDraft(m ? { ...rest, maxRuntimeMode: m } : rest);
              }}
            >
              <option value="">沿用父会话上限</option>
              {RuntimeMode.literals.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <details>
            <summary>允许的模型（默认不限制）</summary>
            {models.map((m) => (
              <label key={`${m.instanceId}:${m.model}`} className="block">
                <input
                  type="checkbox"
                  checked={!draft.allowedModels || draft.allowedModels.some((x) => same(x, m))}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      allowedModels: e.target.checked
                        ? [...(draft.allowedModels ?? []), m]
                        : (draft.allowedModels ?? models).filter((x) => !same(x, m)),
                    })
                  }
                />
                {m.instanceId} · {m.model}
              </label>
            ))}
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                const { allowedModels: _, ...rest } = draft;
                setDraft(rest);
              }}
            >
              恢复不限制
            </Button>
          </details>
          {draft.readOnly ? (
            <label>
              <input
                type="checkbox"
                checked
                onChange={(e) => setDraft({ ...draft, readOnly: e.target.checked })}
              />{" "}
              要求强制只读（当前环境暂不支持强制只读，取消勾选后才可派发）
            </label>
          ) : null}
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                if (
                  !validRole(draft) ||
                  (draft.defaultModel &&
                    draft.allowedModels &&
                    !draft.allowedModels.some((m) => same(draft.defaultModel, m)))
                ) {
                  setError("请填写名称和指令，并确保默认模型在允许范围内。");
                  return;
                }
                const next = [...saved.filter((r) => r.id !== draft.id), draft];
                const issue =
                  templates &&
                  (roleTemplateIssue(draft, project, true) ??
                    projectRoleTemplatesIssue(next, project));
                if (issue) {
                  setError(issue);
                  return;
                }
                save(next, templates ? project : undefined);
              }}
            >
              保存角色
            </Button>
            {saved.some((r) => r.id === draft.id) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const original = saved.find((role) => role.id === draft.id);
                  if (templates && original && projectAgentRole(draft.id)) {
                    save(
                      saved.map((role) =>
                        role.id === draft.id ? restoreRoleTemplate(original) : role,
                      ),
                    );
                  } else save(saved.filter((r) => r.id !== draft.id));
                }}
              >
                {projectAgentRole(draft.id)
                  ? templates
                    ? "恢复内置模板"
                    : "恢复内置设置"
                  : "移除项目角色"}
              </Button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
        </fieldset>
      )}
    </section>
  );
}
