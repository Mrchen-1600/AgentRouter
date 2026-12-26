import {
  DEFAULT_OUTBOUND_NOTIFICATION_EVENTS,
  type EnvironmentId,
  OutboundNotificationEvent,
  type OutboundNotificationEvent as OutboundNotificationEventValue,
} from "@agentrouter/contracts";
import { settlePromise, squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import { useState } from "react";

import { useDomainI18n } from "../../i18n";
import { settingsMessages } from "../../i18n/domains/settings";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import {
  hasDesktopNotifications,
  hasNotificationSound,
  NOTIFICATION_MODE_LABELS,
  unlockNotificationAudio,
} from "../../threadNotifications";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { SettingsRow } from "./settingsLayout";
import { useSettingsScope } from "./SettingsScopeContext";
import { searchableSetting } from "./settingsSearch";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";

type NotificationModeKey = keyof typeof NOTIFICATION_MODE_LABELS;

const NOTIFICATION_MODE_KEYS: Readonly<Record<NotificationModeKey, keyof typeof settingsMessages>> =
  {
    off: "notifications.mode.off",
    notifications: "notifications.mode.notifications",
    sound: "notifications.mode.sound",
    "notifications-and-sound": "notifications.mode.notificationsAndSound",
  };

export function NotificationSettings() {
  const { t } = useDomainI18n(settingsMessages);
  const mode = useScopedSettings((settings) => settings.notificationMode);
  const updateSettings = useUpdateScopedSettings();
  const [permissionErrorKey, setPermissionErrorKey] = useState<
    | "notifications.error.httpsRequired"
    | "notifications.error.unavailable"
    | "notifications.error.denied"
    | null
  >(null);
  const [requesting, setRequesting] = useState(false);

  return (
    <SettingsRow
      {...searchableSetting("thread-notifications")}
      description={permissionErrorKey ? t(permissionErrorKey) : t("notifications.description")}
      control={
        <Select
          value={mode}
          disabled={requesting}
          onValueChange={async (value) => {
            if (
              value !== "off" &&
              value !== "notifications" &&
              value !== "sound" &&
              value !== "notifications-and-sound"
            )
              return;
            setPermissionErrorKey(null);
            if (hasNotificationSound(value)) unlockNotificationAudio();
            if (hasDesktopNotifications(value)) {
              if (typeof Notification === "undefined" || !window.isSecureContext) {
                setPermissionErrorKey("notifications.error.httpsRequired");
                return;
              }
              setRequesting(true);
              const permission = await settlePromise(() => Notification.requestPermission());
              setRequesting(false);
              if (permission._tag === "Failure") {
                setPermissionErrorKey("notifications.error.unavailable");
                return;
              }
              if (permission.value !== "granted") {
                setPermissionErrorKey("notifications.error.denied");
                return;
              }
            }
            updateSettings({ notificationMode: value });
          }}
        >
          <SelectTrigger
            size="sm"
            className="w-full sm:w-56"
            aria-label={t("notifications.ariaLabel")}
          >
            <SelectValue>{t(NOTIFICATION_MODE_KEYS[mode])}</SelectValue>
          </SelectTrigger>
          <SelectPopup align="end" alignItemWithTrigger={false}>
            {(Object.keys(NOTIFICATION_MODE_LABELS) as NotificationModeKey[]).map((value) => (
              <SelectItem key={value} hideIndicator value={value}>
                {t(NOTIFICATION_MODE_KEYS[value])}
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      }
    />
  );
}

const OUTBOUND_EVENT_MESSAGE_KEYS: Readonly<
  Record<OutboundNotificationEventValue, keyof typeof settingsMessages>
> = {
  "approval.requested": "notifications.webhook.event.approval.requested",
  "input.requested": "notifications.webhook.event.input.requested",
  "run.failed": "notifications.webhook.event.run.failed",
  "run.usage_limit": "notifications.webhook.event.run.usage_limit",
  "run.guardrail_stopped": "notifications.webhook.event.run.guardrail_stopped",
  "run.completed": "notifications.webhook.event.run.completed",
  "task_graph.blocked": "notifications.webhook.event.task_graph.blocked",
  "task_graph.completed": "notifications.webhook.event.task_graph.completed",
  "budget.warning": "notifications.webhook.event.budget.warning",
  "budget.exceeded": "notifications.webhook.event.budget.exceeded",
};

export function OutboundNotificationWebhookSettings() {
  const { environment, connectedEnvironments, scope } = useSettingsScope();
  const isProjectScope = scope.kind === "project" || scope.kind === "checkout";
  const targetEnvironment = environment ?? connectedEnvironments[0] ?? null;
  if (isProjectScope || !targetEnvironment) {
    return null;
  }
  return (
    <OutboundNotificationWebhookForm
      key={targetEnvironment.environmentId}
      environmentId={targetEnvironment.environmentId}
    />
  );
}

function OutboundNotificationWebhookForm({ environmentId }: { environmentId: EnvironmentId }) {
  const { t } = useDomainI18n(settingsMessages);
  const outbound = useScopedSettings((settings) => settings.outboundNotifications);
  const updateSettings = useUpdateScopedSettings();
  const testWebhook = useAtomCommand(serverEnvironment.testNotificationWebhook, {
    reportFailure: false,
  });

  const savedUrl = outbound?.webhookUrl ?? "";
  const savedSecretRaw = outbound?.signingSecret ?? "";
  const hasSavedSecret = savedSecretRaw.length > 0;
  const selectedEvents = outbound?.events ?? DEFAULT_OUTBOUND_NOTIFICATION_EVENTS;

  const [urlDraft, setUrlDraft] = useState<string | null>(null);
  const [secretDraft, setSecretDraft] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const displayUrl = urlDraft ?? savedUrl;
  const displaySecret = secretDraft ?? "";
  const urlDirty = urlDraft !== null && urlDraft.trim() !== savedUrl;
  const secretDirty = secretDraft !== null && secretDraft.trim().length > 0;
  const hasUnsavedChanges = urlDirty || secretDirty;

  const toggleEvent = (eventName: OutboundNotificationEventValue, checked: boolean) => {
    const next = checked
      ? [...new Set([...selectedEvents, eventName])]
      : selectedEvents.filter((entry) => entry !== eventName);
    updateSettings({ outboundNotifications: { events: next } });
  };

  const handleSave = () => {
    const patch: { webhookUrl?: string; signingSecret?: string } = {};
    if (urlDirty) patch.webhookUrl = displayUrl.trim();
    if (secretDirty) patch.signingSecret = displaySecret.trim();
    if (Object.keys(patch).length === 0) return;
    updateSettings({ outboundNotifications: patch });
    setUrlDraft(null);
    setSecretDraft(null);
    setFeedback({ ok: true, text: t("notifications.webhook.saved") });
  };

  const handleClearSecret = () => {
    updateSettings({ outboundNotifications: { signingSecret: "" } });
    setSecretDraft(null);
    setFeedback({ ok: true, text: t("notifications.webhook.secretCleared") });
  };

  const handleTest = async () => {
    if (!environmentId || testing) return;
    setTesting(true);
    setFeedback(null);
    const result = await testWebhook({
      environmentId,
      input: {
        webhookUrl: displayUrl.trim(),
        ...(secretDirty ? { signingSecret: displaySecret.trim() } : {}),
      },
    });
    setTesting(false);
    if (result._tag === "Failure") {
      setFeedback({
        ok: false,
        text: t("notifications.webhook.testFailed", {
          error: String(squashAtomCommandFailure(result)),
        }),
      });
      return;
    }
    if (result.value.delivered) {
      setFeedback({
        ok: true,
        text: t("notifications.webhook.testOk", {
          status: result.value.statusCode ?? 200,
        }),
      });
    } else {
      setFeedback({
        ok: false,
        text: t("notifications.webhook.testFailed", {
          error: result.value.error ?? "Unknown error",
        }),
      });
    }
  };

  return (
    <>
      <SettingsRow
        title={t("notifications.webhook.title")}
        description={t("notifications.webhook.description")}
        control={
          <Switch
            checked={outbound?.enabled === true}
            onCheckedChange={(checked) =>
              updateSettings({ outboundNotifications: { enabled: checked } })
            }
            aria-label={t("notifications.webhook.title")}
          />
        }
      />
      <div className="space-y-4 bg-muted/15 px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="outbound-webhook-url">{t("notifications.webhook.urlLabel")}</Label>
            <Input
              id="outbound-webhook-url"
              type="url"
              autoCapitalize="none"
              spellCheck={false}
              value={displayUrl}
              placeholder={t("notifications.webhook.urlPlaceholder")}
              onChange={(event) => {
                setUrlDraft(event.target.value);
                setFeedback(null);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="outbound-webhook-secret">
                {t("notifications.webhook.secretLabel")}
              </Label>
              {hasSavedSecret && !secretDirty ? (
                <Button size="xs" variant="ghost" onClick={handleClearSecret}>
                  {t("notifications.webhook.secretClear")}
                </Button>
              ) : null}
            </div>
            <Input
              id="outbound-webhook-secret"
              type="password"
              autoComplete="new-password"
              value={displaySecret}
              placeholder={
                hasSavedSecret
                  ? t("notifications.webhook.secretSavedPlaceholder")
                  : t("notifications.webhook.secretPlaceholder")
              }
              onChange={(event) => {
                setSecretDraft(event.target.value);
                setFeedback(null);
              }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-foreground">
            {t("notifications.webhook.eventsLabel")}
          </p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {OutboundNotificationEvent.literals.map((eventName) => (
              <label
                key={eventName}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-border/60 bg-background px-2.5 py-2 text-xs text-foreground transition-colors hover:bg-muted/30"
              >
                <Checkbox
                  checked={selectedEvents.includes(eventName)}
                  onCheckedChange={(checked) => toggleEvent(eventName, checked === true)}
                />
                <span className="truncate">{t(OUTBOUND_EVENT_MESSAGE_KEYS[eventName])}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
          <div className="min-w-0 flex-1">
            {feedback ? (
              <p
                role="status"
                className={
                  feedback.ok ? "text-xs text-success-foreground" : "text-xs text-destructive"
                }
              >
                {feedback.text}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              disabled={!environmentId || testing || !displayUrl.trim()}
              onClick={() => void handleTest()}
            >
              {testing ? t("notifications.webhook.testing") : t("notifications.webhook.test")}
            </Button>
            <Button size="xs" variant="default" disabled={!hasUnsavedChanges} onClick={handleSave}>
              {t("notifications.webhook.save")}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
