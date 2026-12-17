import { useRef } from "react";
import {
  rolePresetVariables,
  type AgentRoleProjectInputs,
  type AgentRoleVariable,
  type ProjectAgentRole,
} from "@agentrouter/contracts";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

export function RoleTemplateFields({
  role,
  project,
  onRole,
  onProject,
}: {
  role: ProjectAgentRole;
  project: AgentRoleProjectInputs;
  onRole: (role: ProjectAgentRole) => void;
  onProject: (project: AgentRoleProjectInputs) => void;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const insert = (name: string) => {
    const field = editor.current;
    const start = field?.selectionStart ?? role.prompt.length;
    const end = field?.selectionEnd ?? start;
    const token = `{{${name}}}`;
    onRole({ ...role, prompt: `${role.prompt.slice(0, start)}${token}${role.prompt.slice(end)}` });
    field?.focus();
  };
  const projectVariables = project.variables ?? [];
  const nodeVariables = role.nodeVariables ?? [];
  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-2">
        <label className="grid gap-1.5 text-sm font-medium">
          角色提示词模板
          <Textarea
            ref={editor}
            value={role.prompt}
            rows={8}
            maxLength={8000}
            onChange={(event) => onRole({ ...role, prompt: event.target.value })}
          />
        </label>
        <div className="flex flex-wrap gap-1" aria-label="插入变量">
          {Object.entries(rolePresetVariables).map(([name, label]) => (
            <Button key={name} size="xs" variant="outline" onClick={() => insert(name)}>
              {label}
            </Button>
          ))}
          {Array.from(
            new Map(
              [...projectVariables, ...nodeVariables]
                .filter(({ name }) => name.trim())
                .map((variable) => [variable.name, variable]),
            ).values(),
          ).map(({ name, label }) => (
            <Button key={`custom:${name}`} size="xs" variant="outline" onClick={() => insert(name)}>
              {label || name}
            </Button>
          ))}
        </div>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">
        项目背景
        <Textarea
          rows={2}
          maxLength={8000}
          value={project.context ?? ""}
          onChange={(event) => onProject({ ...project, context: event.target.value })}
          placeholder="例如：技术栈、模块边界、代码规范。当前项目共享。"
        />
      </label>
      <VariableList
        title="项目变量"
        rows={projectVariables}
        valueAt={(index) => projectVariables[index]?.value ?? ""}
        max={32}
        update={(index, edit) =>
          onProject({
            ...project,
            variables: projectVariables.map((row, i) => (i === index ? { ...row, ...edit } : row)),
          })
        }
        remove={(index) =>
          onProject({ ...project, variables: projectVariables.filter((_, i) => i !== index) })
        }
        add={() =>
          onProject({
            ...project,
            variables: [...projectVariables, { name: "", label: "", required: false, value: "" }],
          })
        }
      />
      <VariableList
        title="节点变量"
        rows={nodeVariables}
        max={16}
        update={(index, edit) =>
          onRole({
            ...role,
            nodeVariables: nodeVariables.map((row, i) => (i === index ? { ...row, ...edit } : row)),
          })
        }
        remove={(index) =>
          onRole({ ...role, nodeVariables: nodeVariables.filter((_, i) => i !== index) })
        }
        add={() =>
          onRole({
            ...role,
            nodeVariables: [...nodeVariables, { name: "", label: "", required: false }],
          })
        }
      />
    </div>
  );
}

function VariableList({
  title,
  rows,
  valueAt,
  max,
  update,
  remove,
  add,
}: {
  title: string;
  rows: readonly AgentRoleVariable[];
  valueAt?: (index: number) => string;
  max: number;
  update: (index: number, edit: Partial<AgentRoleVariable> & { value?: string }) => void;
  remove: (index: number) => void;
  add: () => void;
}) {
  return (
    <fieldset className="grid min-w-0 gap-2 border-t border-border/70 pt-2">
      <legend className="pe-2 text-sm font-medium">{title}</legend>
      <p className="text-xs text-muted-foreground">
        {valueAt ? "同项目的角色可以共享这些值。" : "每个引用此变量的节点单独填写。"}
      </p>
      {rows.map((row, index) => (
        // The identifier itself is editable; keys must stay put while typing.
        // oxlint-disable-next-line react/no-array-index-key
        <div key={index} className="grid gap-2 rounded-lg border p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-xs">
              变量名
              <Input
                value={row.name}
                maxLength={48}
                placeholder="api_contract"
                onChange={(event) => update(index, { name: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-xs">
              显示名称
              <Input
                value={row.label}
                maxLength={80}
                placeholder="接口契约"
                onChange={(event) => update(index, { label: event.target.value })}
              />
            </label>
          </div>
          {valueAt && (
            <label className="grid gap-1 text-xs">
              变量值
              <Textarea
                rows={2}
                maxLength={8000}
                value={valueAt(index)}
                onChange={(event) => update(index, { value: event.target.value })}
              />
            </label>
          )}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={row.required}
                onCheckedChange={(required) => update(index, { required })}
              />
              必填
            </label>
            <Button size="xs" variant="ghost-destructive" onClick={() => remove(index)}>
              移除
            </Button>
          </div>
        </div>
      ))}
      <div>
        <Button size="sm" variant="outline" disabled={rows.length >= max} onClick={add}>
          添加{title}
        </Button>
      </div>
    </fieldset>
  );
}
