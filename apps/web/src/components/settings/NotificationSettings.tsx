import { settlePromise } from "@agentrouter/client-runtime/state/runtime";
import { useState } from "react";

import { useDomainI18n } from "../../i18n";
import { settingsMessages } from "../../i18n/domains/settings";
import {
  hasDesktopNotifications,
  hasNotificationSound,
  NOTIFICATION_MODE_LABELS,
  unlockNotificationAudio,
} from "../../threadNotifications";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { SettingsRow } from "./settingsLayout";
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
