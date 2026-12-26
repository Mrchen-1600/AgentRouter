import {
  DEFAULT_READ_ONLY_TASK_GRAPH_ROLES,
  DEFAULT_SERVER_SETTINGS,
  type CustomAutomationAction,
  type CustomAutomationTrigger,
} from "@agentrouter/contracts";
import { PencilIcon, PlusIcon, TerminalIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { useDomainI18n } from "../../i18n";
import { settingsMessages } from "../../i18n/domains/settings";
import { randomUUID } from "../../lib/utils";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { Textarea } from "../ui/textarea";
import { useSettingsScope } from "./SettingsScopeContext";
import { SettingsRow, SettingsSection } from "./settingsLayout";
import { searchableSetting } from "./settingsSearch";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";

const READ_ONLY_ROLE_CHOICES = [
  { id: "review", labelKey: "automationHooks.readOnlyRole.review" as const },
  { id: "research", labelKey: "automationHooks.readOnlyRole.research" as const },
  { id: "design", labelKey: "automationHooks.readOnlyRole.design" as const },
] as const;

const CUSTOM_TRIGGER_CHOICES: ReadonlyArray<{
  readonly value: CustomAutomationTrigger;
  readonly labelKey: keyof typeof settingsMessages;
}> = [
  {
    value: "turn.completed_with_edits",
    labelKey: "automationHooks.custom.trigger.turnWithEdits",
  },
  { value: "turn.completed", labelKey: "automationHooks.custom.trigger.turnCompleted" },
  { value: "task_graph.completed", labelKey: "automationHooks.custom.trigger.taskGraphCompleted" },
];

const NUDGE_COUNT_OPTIONS = ["1", "2", "3"] as const;
const MAX_ACTION_NAME_LENGTH = 80;
const MAX_ACTION_COMMAND_LENGTH = 2_000;
const MAX_ACTION_FILE_PATTERNS_LENGTH = 300;
const MAX_DISTILL_INSTRUCTIONS_LENGTH = 2_000;

interface ActionDraft {
  readonly editingId: string | null;
  readonly name: string;
  readonly trigger: CustomAutomationTrigger;
  readonly command: string;
  readonly filePatterns: string;
  readonly timeoutSeconds: string;
}

const emptyDraft = (): ActionDraft => ({
  editingId: null,
  name: "",
  trigger: "turn.completed_with_edits",
  command: "",
  filePatterns: "",
  timeoutSeconds: "60",
});

function isCustomTrigger(value: string | null): value is CustomAutomationTrigger {
  return (
    value === "turn.completed" ||
    value === "turn.completed_with_edits" ||
    value === "task_graph.completed"
  );
}

export function PostRunAutomationsSection() {
  const { targets } = useSettingsScope();
  const scopeKey = targets.map((target) => `${target.environmentId}:${target.projectId}`).join(",");
  return <PostRunAutomationsSectionContent key={scopeKey} />;
}

function PostRunAutomationsSectionContent() {
  const { t } = useDomainI18n(settingsMessages);
  const { targets } = useSettingsScope();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const hooks = settings.automationHooks ?? DEFAULT_SERVER_SETTINGS.automationHooks;

  const isHookToggleMixed = (
    field:
      | "knowledgeAutoDistill"
      | "knowledgeAutoRefreshStale"
      | "taskGraphAutoNudgeNeedsReport"
      | "taskGraphCheckReadOnlyRoles",
  ): boolean => {
    const first = targets[0];
    if (!first || targets.length <= 1) return false;
    const firstValue = (first.settings.automationHooks ?? DEFAULT_SERVER_SETTINGS.automationHooks)[
      field
    ];
    return targets.some(
      (target) =>
        (target.settings.automationHooks ?? DEFAULT_SERVER_SETTINGS.automationHooks)[field] !==
        firstValue,
    );
  };
  const distillMixed = isHookToggleMixed("knowledgeAutoDistill");
  const refreshStaleMixed = isHookToggleMixed("knowledgeAutoRefreshStale");
  const autoNudgeMixed = isHookToggleMixed("taskGraphAutoNudgeNeedsReport");
  const readOnlyMixed = isHookToggleMixed("taskGraphCheckReadOnlyRoles");

  const [debounceDraft, setDebounceDraft] = useState<string | null>(null);
  const [instructionsDraft, setInstructionsDraft] = useState<string | null>(null);
  const [actionDraft, setActionDraft] = useState<ActionDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const displayedDebounce = debounceDraft ?? String(hooks.knowledgeAutoDistillDebounceSeconds);
  const displayedInstructions = instructionsDraft ?? hooks.knowledgeAutoDistillInstructions;
  const instructionsDirty =
    instructionsDraft !== null &&
    instructionsDraft.trim() !== hooks.knowledgeAutoDistillInstructions.trim();

  const commitDebounce = () => {
    const raw = (debounceDraft ?? "").trim();
    setDebounceDraft(null);
    if (!raw) return;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(300, Math.max(5, parsed));
    if (clamped !== hooks.knowledgeAutoDistillDebounceSeconds) {
      updateSettings({ automationHooks: { knowledgeAutoDistillDebounceSeconds: clamped } });
    }
  };

  const commitInstructions = () => {
    if (instructionsDraft === null) return;
    const trimmed = instructionsDraft.trim().slice(0, MAX_DISTILL_INSTRUCTIONS_LENGTH);
    setInstructionsDraft(null);
    if (trimmed !== hooks.knowledgeAutoDistillInstructions) {
      updateSettings({ automationHooks: { knowledgeAutoDistillInstructions: trimmed } });
    }
  };

  const toggleReadOnlyRole = (roleId: string) => {
    const current = hooks.taskGraphReadOnlyRoles ?? [...DEFAULT_READ_ONLY_TASK_GRAPH_ROLES];
    const next = current.includes(roleId)
      ? current.filter((item) => item !== roleId)
      : [...current, roleId];
    updateSettings({ automationHooks: { taskGraphReadOnlyRoles: next } });
  };

  const triggerLabel = (trigger: CustomAutomationTrigger): string => {
    const found = CUSTOM_TRIGGER_CHOICES.find((choice) => choice.value === trigger);
    return found ? t(found.labelKey) : trigger;
  };

  const startEditingAction = (action: CustomAutomationAction) => {
    setFormError(null);
    setActionDraft({
      editingId: action.id,
      name: action.name,
      trigger: action.trigger,
      command: action.command,
      filePatterns: action.filePatterns,
      timeoutSeconds: String(action.timeoutSeconds),
    });
  };

  const saveActionDraft = () => {
    if (!actionDraft) return;
    const name = actionDraft.name.trim();
    const command = actionDraft.command.trim();
    const filePatterns =
      actionDraft.trigger === "task_graph.completed" ? "" : actionDraft.filePatterns.trim();
    if (!name) {
      setFormError(t("automationHooks.custom.error.nameRequired"));
      return;
    }
    if (name.length > MAX_ACTION_NAME_LENGTH) {
      setFormError(t("automationHooks.custom.error.tooLong", { max: MAX_ACTION_NAME_LENGTH }));
      return;
    }
    if (!command) {
      setFormError(t("automationHooks.custom.error.commandRequired"));
      return;
    }
    if (command.length > MAX_ACTION_COMMAND_LENGTH) {
      setFormError(t("automationHooks.custom.error.tooLong", { max: MAX_ACTION_COMMAND_LENGTH }));
      return;
    }
    if (filePatterns.length > MAX_ACTION_FILE_PATTERNS_LENGTH) {
      setFormError(
        t("automationHooks.custom.error.tooLong", { max: MAX_ACTION_FILE_PATTERNS_LENGTH }),
      );
      return;
    }
    const parsedTimeout = Number.parseInt(actionDraft.timeoutSeconds.trim(), 10);
    const timeoutSeconds = Number.isFinite(parsedTimeout)
      ? Math.min(300, Math.max(5, parsedTimeout))
      : 60;
    const existing = hooks.customActions.find((item) => item.id === actionDraft.editingId);
    const nextAction: CustomAutomationAction = {
      id: actionDraft.editingId ?? `action_${randomUUID().replace(/-/g, "").slice(0, 12)}`,
      name,
      enabled: existing?.enabled ?? true,
      trigger: actionDraft.trigger,
      command,
      filePatterns,
      timeoutSeconds,
    };
    const nextList = actionDraft.editingId
      ? hooks.customActions.map((item) => (item.id === actionDraft.editingId ? nextAction : item))
      : [...hooks.customActions, nextAction];
    updateSettings({ automationHooks: { customActions: nextList } });
    setFormError(null);
    setActionDraft(null);
  };

  const toggleCustomAction = (actionId: string, enabled: boolean) => {
    const nextList = hooks.customActions.map((item) =>
      item.id === actionId ? { ...item, enabled } : item,
    );
    updateSettings({ automationHooks: { customActions: nextList } });
  };

  const deleteCustomAction = (actionId: string) => {
    const nextList = hooks.customActions.filter((item) => item.id !== actionId);
    if (actionDraft?.editingId === actionId) {
      setActionDraft(null);
    }
    updateSettings({ automationHooks: { customActions: nextList } });
  };

  return (
    <SettingsSection id="automation-hooks" title={t("automationHooks.sectionTitle")}>
      <SettingsRow
        {...searchableSetting("automation-hook-knowledge-auto-distill")}
        description={t("automationHooks.knowledgeAutoDistill.description")}
        control={
          <Switch
            mixed={distillMixed}
            checked={distillMixed ? false : hooks.knowledgeAutoDistill}
            onCheckedChange={(checked) =>
              updateSettings({
                automationHooks: { knowledgeAutoDistill: Boolean(checked) },
              })
            }
            aria-label={t("automationHooks.knowledgeAutoDistill.ariaLabel")}
          />
        }
      >
        {hooks.knowledgeAutoDistill ? (
          <div className="mt-3 mb-3.5 space-y-3 rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-foreground">
                  {t("automationHooks.knowledgeAutoDistill.debounceLabel")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("automationHooks.knowledgeAutoDistill.debounceHint")}
                </p>
              </div>
              <div className="w-24">
                <Input
                  size="sm"
                  type="number"
                  min={5}
                  max={300}
                  value={displayedDebounce}
                  aria-label={t("automationHooks.knowledgeAutoDistill.debounceLabel")}
                  onChange={(event) => setDebounceDraft(event.target.value)}
                  onBlur={commitDebounce}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.currentTarget.blur();
                    }
                  }}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-foreground">
                  {t("automationHooks.knowledgeAutoDistill.instructionsLabel")}
                </p>
                {instructionsDirty ? (
                  <Button size="xs" variant="secondary" onClick={commitInstructions}>
                    {t("automationHooks.custom.save")}
                  </Button>
                ) : null}
              </div>
              <Textarea
                rows={2}
                maxLength={MAX_DISTILL_INSTRUCTIONS_LENGTH}
                value={displayedInstructions}
                aria-label={t("automationHooks.knowledgeAutoDistill.instructionsLabel")}
                placeholder={t("automationHooks.knowledgeAutoDistill.instructionsPlaceholder")}
                onChange={(event) => setInstructionsDraft(event.target.value)}
                onBlur={commitInstructions}
              />
            </div>
          </div>
        ) : null}
      </SettingsRow>

      <SettingsRow
        {...searchableSetting("automation-hook-knowledge-refresh-stale")}
        description={t("automationHooks.knowledgeAutoRefreshStale.description")}
        control={
          <Switch
            mixed={refreshStaleMixed}
            checked={refreshStaleMixed ? false : hooks.knowledgeAutoRefreshStale}
            onCheckedChange={(checked) =>
              updateSettings({
                automationHooks: { knowledgeAutoRefreshStale: Boolean(checked) },
              })
            }
            aria-label={t("automationHooks.knowledgeAutoRefreshStale.ariaLabel")}
          />
        }
      />

      <SettingsRow
        {...searchableSetting("automation-hook-task-graph-nudge")}
        description={t("automationHooks.taskGraphAutoNudgeNeedsReport.description")}
        control={
          <Switch
            mixed={autoNudgeMixed}
            checked={autoNudgeMixed ? false : hooks.taskGraphAutoNudgeNeedsReport}
            onCheckedChange={(checked) =>
              updateSettings({
                automationHooks: { taskGraphAutoNudgeNeedsReport: Boolean(checked) },
              })
            }
            aria-label={t("automationHooks.taskGraphAutoNudgeNeedsReport.ariaLabel")}
          />
        }
      >
        {hooks.taskGraphAutoNudgeNeedsReport ? (
          <div className="mt-2 mb-3.5 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {t("automationHooks.taskGraphAutoNudgeNeedsReport.maxNudgesLabel")}
            </span>
            {NUDGE_COUNT_OPTIONS.map((count) => {
              const numericCount = Number.parseInt(count, 10);
              const active = hooks.taskGraphMaxNudges === numericCount;
              return (
                <Button
                  key={count}
                  size="xs"
                  variant={active ? "secondary" : "outline"}
                  aria-pressed={active}
                  onClick={() =>
                    updateSettings({ automationHooks: { taskGraphMaxNudges: numericCount } })
                  }
                >
                  {t("automationHooks.taskGraphAutoNudgeNeedsReport.maxNudgesValue", { count })}
                </Button>
              );
            })}
          </div>
        ) : null}
      </SettingsRow>

      <SettingsRow
        {...searchableSetting("automation-hook-task-graph-readonly")}
        description={t("automationHooks.taskGraphCheckReadOnlyRoles.description")}
        control={
          <Switch
            mixed={readOnlyMixed}
            checked={readOnlyMixed ? false : hooks.taskGraphCheckReadOnlyRoles}
            onCheckedChange={(checked) =>
              updateSettings({
                automationHooks: { taskGraphCheckReadOnlyRoles: Boolean(checked) },
              })
            }
            aria-label={t("automationHooks.taskGraphCheckReadOnlyRoles.ariaLabel")}
          />
        }
      >
        {hooks.taskGraphCheckReadOnlyRoles ? (
          <div className="mt-2 mb-3.5 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {t("automationHooks.taskGraphCheckReadOnlyRoles.rolesLabel")}
            </span>
            {READ_ONLY_ROLE_CHOICES.map((role) => {
              const active = hooks.taskGraphReadOnlyRoles.includes(role.id);
              return (
                <Button
                  key={role.id}
                  size="xs"
                  variant={active ? "secondary" : "outline"}
                  aria-pressed={active}
                  onClick={() => toggleReadOnlyRole(role.id)}
                >
                  {t(role.labelKey)}
                </Button>
              );
            })}
          </div>
        ) : null}
      </SettingsRow>

      <SettingsRow
        {...searchableSetting("automation-hook-custom-actions")}
        description={t("automationHooks.custom.description")}
        control={
          <Button
            size="sm"
            variant="outline"
            disabled={hooks.customActions.length >= 20 && actionDraft === null}
            onClick={() => {
              setFormError(null);
              setActionDraft(emptyDraft());
            }}
          >
            <PlusIcon className="size-3.5" />
            {t("automationHooks.custom.addButton")}
          </Button>
        }
      >
        <div className="mt-3 mb-3.5 space-y-2.5">
          {hooks.customActions.length === 0 && actionDraft === null ? (
            <p className="rounded-lg border border-dashed border-border/70 px-3 py-2.5 text-xs text-muted-foreground">
              {t("automationHooks.custom.empty")}
            </p>
          ) : null}

          {hooks.customActions.map((action) => (
            <div
              key={action.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border/70 bg-muted/15 px-3 py-2.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <TerminalIcon className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-xs font-medium text-foreground">{action.name}</span>
                  <Badge size="sm" variant="secondary">
                    {triggerLabel(action.trigger)}
                  </Badge>
                  {action.filePatterns ? (
                    <Badge size="sm" variant="outline">
                      {action.filePatterns}
                    </Badge>
                  ) : null}
                  <Badge size="sm" variant="outline">
                    {action.timeoutSeconds}s
                  </Badge>
                </div>
                <p className="truncate font-mono text-xs text-muted-foreground">{action.command}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Switch
                  checked={action.enabled}
                  aria-label={action.name}
                  onCheckedChange={(checked) => toggleCustomAction(action.id, Boolean(checked))}
                />
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={t("automationHooks.custom.edit")}
                  onClick={() => startEditingAction(action)}
                >
                  <PencilIcon className="size-3.5" />
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  aria-label={t("automationHooks.custom.delete")}
                  onClick={() => deleteCustomAction(action.id)}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}

          {actionDraft ? (
            <div className="space-y-3 rounded-lg border border-border bg-card/80 p-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    {t("automationHooks.custom.field.name")}
                  </label>
                  <Input
                    size="sm"
                    maxLength={MAX_ACTION_NAME_LENGTH}
                    value={actionDraft.name}
                    placeholder={t("automationHooks.custom.field.namePlaceholder")}
                    onChange={(event) =>
                      setActionDraft({ ...actionDraft, name: event.target.value })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    {t("automationHooks.custom.field.trigger")}
                  </label>
                  <Select
                    value={actionDraft.trigger}
                    onValueChange={(value) => {
                      if (isCustomTrigger(value)) {
                        setActionDraft({ ...actionDraft, trigger: value });
                      }
                    }}
                  >
                    <SelectTrigger size="sm" aria-label={t("automationHooks.custom.field.trigger")}>
                      <SelectValue>{triggerLabel(actionDraft.trigger)}</SelectValue>
                    </SelectTrigger>
                    <SelectPopup align="start" alignItemWithTrigger={false}>
                      {CUSTOM_TRIGGER_CHOICES.map((choice) => (
                        <SelectItem hideIndicator key={choice.value} value={choice.value}>
                          {t(choice.labelKey)}
                        </SelectItem>
                      ))}
                    </SelectPopup>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground">
                  {t("automationHooks.custom.field.command")}
                </label>
                <Input
                  size="sm"
                  maxLength={MAX_ACTION_COMMAND_LENGTH}
                  value={actionDraft.command}
                  placeholder={t("automationHooks.custom.field.commandPlaceholder")}
                  onChange={(event) =>
                    setActionDraft({ ...actionDraft, command: event.target.value })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  {t("automationHooks.custom.field.envHint")}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {actionDraft.trigger !== "task_graph.completed" ? (
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-foreground">
                      {t("automationHooks.custom.field.filePatterns")}
                    </label>
                    <Input
                      size="sm"
                      maxLength={MAX_ACTION_FILE_PATTERNS_LENGTH}
                      value={actionDraft.filePatterns}
                      placeholder={t("automationHooks.custom.field.filePatternsPlaceholder")}
                      onChange={(event) =>
                        setActionDraft({ ...actionDraft, filePatterns: event.target.value })
                      }
                    />
                  </div>
                ) : null}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-foreground">
                    {t("automationHooks.custom.field.timeout")}
                  </label>
                  <Input
                    size="sm"
                    type="number"
                    min={5}
                    max={300}
                    value={actionDraft.timeoutSeconds}
                    onChange={(event) =>
                      setActionDraft({ ...actionDraft, timeoutSeconds: event.target.value })
                    }
                  />
                </div>
              </div>

              {formError ? <p className="text-xs text-destructive">{formError}</p> : null}

              <div className="flex items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setFormError(null);
                    setActionDraft(null);
                  }}
                >
                  {t("automationHooks.custom.cancel")}
                </Button>
                <Button size="sm" onClick={saveActionDraft}>
                  {t("automationHooks.custom.save")}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </SettingsRow>
    </SettingsSection>
  );
}
