import type { EnvironmentId } from "@agentrouter/contracts";
import type { threadAttention } from "@agentrouter/client-runtime/state/thread-inbox";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useDomainI18n } from "~/i18n";
import { sidebarMessages } from "~/i18n/domains/sidebar";
import { Button } from "../ui/button";

export function EnvironmentThreadAttention({
  environmentId,
  attention,
}: {
  environmentId: EnvironmentId;
  attention: ReturnType<typeof threadAttention>;
}) {
  const { t } = useDomainI18n(sidebarMessages);
  const navigate = useNavigate();
  const [category, setCategory] = useState<"all" | "answer" | "failed" | "task_graph">("all");
  if (!attention.length) return null;
  return (
    <details className="space-y-1 border-b px-2 py-2">
      <summary className="cursor-pointer px-1 text-xs text-muted-foreground">
        {t("attention.needsAttention")} · {attention.length}
      </summary>
      <select
        aria-label={t("attention.category")}
        className="rounded-md border bg-background px-2 py-1 text-xs"
        value={category}
        onChange={(event) => {
          const value = event.target.value;
          if (
            value === "all" ||
            value === "answer" ||
            value === "failed" ||
            value === "task_graph"
          ) {
            setCategory(value);
          }
        }}
      >
        {(["all", "answer", "failed", "task_graph"] as const).map((kind) => (
          <option key={kind} value={kind}>
            {t(
              kind === "all"
                ? "attention.all"
                : kind === "answer"
                  ? "attention.answer"
                  : kind === "task_graph"
                    ? "attention.taskGraph"
                    : "attention.failedRun",
            )}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap gap-1">
        {attention
          .filter((item) => category === "all" || category === item.kind)
          .map((item) => (
            <Button
              key={item.key}
              variant="outline"
              size="xs"
              onClick={() =>
                void navigate({
                  to: "/$environmentId/$threadId",
                  params: { environmentId, threadId: item.threadId },
                })
              }
            >
              {item.title} ·{" "}
              {t(
                item.kind === "failed"
                  ? "attention.failedRun"
                  : item.kind === "task_graph"
                    ? "attention.taskGraph"
                    : "attention.answer",
              )}
              {item.count && item.count > 1 ? ` (${item.count})` : ""}
            </Button>
          ))}
      </div>
    </details>
  );
}
