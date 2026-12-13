import { useRelativeTimeState } from "../hooks/useRelativeTimeState";
import { useDomainI18n } from "../i18n";
import { sidebarMessages } from "../i18n/domains/sidebar";

// Use a live clock because the compiler caches inline formatting on the timestamp.
export function RelativeTime(props: { timestamp: string }) {
  const { t } = useDomainI18n(sidebarMessages);
  const relative = useRelativeTimeState(props.timestamp);
  if (relative.status !== "relative") return null;
  if (relative.value === "just now" && relative.suffix === null) {
    return t("relativeTime.justNow");
  }
  if (relative.suffix === "ago") {
    const match = /^(\d+)([mhd])$/.exec(relative.value);
    if (match) {
      const count = match[1]!;
      const unit = match[2];
      if (unit === "m") return t("relativeTime.minutesAgo", { count });
      if (unit === "h") return t("relativeTime.hoursAgo", { count });
      if (unit === "d") return t("relativeTime.daysAgo", { count });
    }
  }
  return relative.suffix ? `${relative.value} ${relative.suffix}` : relative.value;
}
