import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useAtomValue } from "@effect/atom-react";
import {
  projectAgentRole,
  restoreRoleTemplate,
  rolePresetVariables,
  roleTemplateIssue,
  roleTemplateText,
  projectRoleTemplatesIssue,
  type AgentRoleProjectInputs,
  type AgentRoleVariable,
  type EnvironmentId,
  type ProjectAgentRole,
  type ProjectId,
  type ProjectSettingsOverrides,
} from "@agentrouter/contracts";
import { roleTemplateUpdate } from "@agentrouter/client-runtime/state/task-graphs";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import { useAtomCommand } from "../../state/use-atom-command";
import { serverEnvironment } from "../../state/server";

function TemplateAction({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled ?? false }}
      disabled={disabled ?? false}
      onPress={onPress}
      className="min-h-10 justify-center self-start rounded-lg border border-border px-3 disabled:opacity-40"
    >
      <Text className="text-sm text-foreground">{label}</Text>
    </Pressable>
  );
}
const input = "rounded-lg border border-border p-2 text-foreground";

export function MobileRoleTemplateEditor({
  role,
  entry,
  environmentId,
  projectId,
  onSaved,
  onClose,
}: {
  role: ProjectAgentRole;
  entry: ProjectSettingsOverrides | undefined;
  environmentId: EnvironmentId;
  projectId: ProjectId;
  onSaved: (entry: ProjectSettingsOverrides | undefined) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState({ ...role, prompt: roleTemplateText(role.prompt) });
  const [project, setProject] = useState(entry?.agentRoleInputs ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = useAtomCommand(serverEnvironment.updateSettings, { reportFailure: false });
  const writable = useAtomValue(serverEnvironment.updateSettings.permissionAtom(environmentId));
  const disabled = !writable || busy;
  const save = async (next: ProjectAgentRole, inputs: AgentRoleProjectInputs) => {
    const merged = roleTemplateUpdate(entry, next, inputs);
    const issue =
      roleTemplateIssue(next, inputs, true) ??
      projectRoleTemplatesIssue(merged.agentRoles ?? [], inputs);
    if (issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    try {
      const result = await update({
        environmentId,
        input: { patch: { projectSettingsOverrides: { [projectId]: merged } } },
      });
      if (result._tag === "Failure") setError(String(squashAtomCommandFailure(result)));
      else onSaved(result.value.projectSettingsOverrides[projectId]);
    } finally {
      setBusy(false);
    }
  };
  const projectVars = project.variables ?? [],
    nodeVars = draft.nodeVariables ?? [];
  return (
    <View className="gap-3">
      <Text className="font-agentrouter-medium text-foreground">编辑项目模板 · {role.label}</Text>
      <TemplateAction label="返回节点" onPress={onClose} />
      <Text className="text-sm text-muted-foreground">只影响当前项目后续启动的任务。</Text>
      <Text className="text-sm text-foreground">角色提示词模板</Text>
      <TextInput
        accessibilityLabel="角色提示词模板"
        multiline
        editable={!disabled}
        maxLength={8000}
        className={input}
        value={draft.prompt}
        onChangeText={(prompt) => setDraft({ ...draft, prompt })}
      />
      <View className="flex-row flex-wrap gap-1">
        {Object.entries(rolePresetVariables).map(([name, label]) => (
          <TemplateAction
            key={name}
            label={`插入${label}`}
            disabled={disabled}
            onPress={() => setDraft({ ...draft, prompt: `${draft.prompt}\n{{${name}}}` })}
          />
        ))}
      </View>
      <Text className="text-sm text-foreground">项目背景</Text>
      <TextInput
        accessibilityLabel="项目背景"
        multiline
        editable={!disabled}
        maxLength={8000}
        className={input}
        value={project.context ?? ""}
        onChangeText={(context) => setProject({ ...project, context })}
      />
      {(["project", "node"] as const).map((scope) => {
        const list = scope === "project" ? projectVars : nodeVars;
        const label = scope === "project" ? "项目变量" : "节点变量";
        const updateRow = (
          index: number,
          changes: Partial<AgentRoleVariable> & { value?: string },
        ) => {
          if (scope === "project")
            setProject({
              ...project,
              variables: projectVars.map((v, i) => (index === i ? { ...v, ...changes } : v)),
            });
          else
            setDraft({
              ...draft,
              nodeVariables: nodeVars.map((v, i) => (index === i ? { ...v, ...changes } : v)),
            });
        };
        return (
          <View key={scope} className="gap-2 rounded-lg border border-border p-3">
            <Text className="font-agentrouter-medium text-sm text-foreground">{label}</Text>
            {list.map((v, i) => (
              // Identifiers are editable; keep the same input mounted while typing.
              // oxlint-disable-next-line react/no-array-index-key
              <View key={i} className="gap-2 border-b border-border pb-2">
                <TextInput
                  accessibilityLabel={`${label} ${i + 1} 的变量名`}
                  placeholder="变量名，例如 api_contract"
                  editable={!disabled}
                  maxLength={48}
                  className={input}
                  value={v.name}
                  onChangeText={(name) => updateRow(i, { name })}
                />
                <TextInput
                  accessibilityLabel={`${label} ${i + 1} 的显示名称`}
                  placeholder="显示名称"
                  editable={!disabled}
                  maxLength={80}
                  className={input}
                  value={v.label}
                  onChangeText={(label) => updateRow(i, { label })}
                />
                {scope === "project" && (
                  <TextInput
                    accessibilityLabel={`项目变量 ${i + 1} 的值`}
                    placeholder="项目共享的值"
                    multiline
                    editable={!disabled}
                    maxLength={8000}
                    className={input}
                    value={projectVars[i]?.value ?? ""}
                    onChangeText={(value) => updateRow(i, { value })}
                  />
                )}
                <View className="flex-row flex-wrap gap-2">
                  <TemplateAction
                    label={v.required ? "必填" : "选填"}
                    disabled={disabled}
                    onPress={() => updateRow(i, { required: !v.required })}
                  />
                  {v.name && (
                    <TemplateAction
                      label="插入占位符"
                      disabled={disabled}
                      onPress={() =>
                        setDraft({ ...draft, prompt: `${draft.prompt}\n{{${v.name}}}` })
                      }
                    />
                  )}
                  <TemplateAction
                    label="移除"
                    disabled={disabled}
                    onPress={() => {
                      if (scope === "project")
                        setProject({
                          ...project,
                          variables: projectVars.filter((_, j) => j !== i),
                        });
                      else
                        setDraft({ ...draft, nodeVariables: nodeVars.filter((_, j) => j !== i) });
                    }}
                  />
                </View>
              </View>
            ))}
            <TemplateAction
              label={`添加${label}`}
              disabled={disabled || list.length >= (scope === "project" ? 32 : 16)}
              onPress={() => {
                const row = { name: "", label: "", required: false };
                if (scope === "project")
                  setProject({ ...project, variables: [...projectVars, { ...row, value: "" }] });
                else setDraft({ ...draft, nodeVariables: [...nodeVars, row] });
              }}
            />
          </View>
        );
      })}
      {error && (
        <Text accessibilityRole="alert" className="text-foreground">
          {error}
        </Text>
      )}
      <View className="flex-row flex-wrap gap-2">
        <TemplateAction
          label="保存项目模板"
          disabled={disabled}
          onPress={() => void save(draft, project)}
        />
        {projectAgentRole(role.id) && (
          <TemplateAction
            label="恢复内置模板"
            disabled={disabled}
            onPress={() => void save(restoreRoleTemplate(role), entry?.agentRoleInputs ?? {})}
          />
        )}
      </View>
    </View>
  );
}
