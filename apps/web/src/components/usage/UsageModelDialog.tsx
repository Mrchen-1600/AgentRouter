import { formatPercent, formatTokens, formatUsd } from "@agentrouter/shared/usageFormat";
import { isModelCostUnknown, type ModelTotals } from "@agentrouter/shared/usageMerge";

import { useDomainI18n } from "../../i18n";
import { p2UsageMessages } from "../../i18n/domains/p2_usage";
import { mergeAnsweredUsage, type EnvironmentUsageStatus } from "../../state/usage";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { UsageProviderChart, type UsageChartMetric } from "./UsageProviderChart";
import { UsageShareBar, type ShareSegment } from "./UsageShareBar";
import {
  cacheHitRate,
  costPerMillionTokens,
  costTypeSegments,
  speedCostSegments,
  tokenTypeSegments,
} from "./usageBreakdown";
import { PROVIDER_PRESENTATION } from "./usageProviders";

const SEGMENT_LABEL_KEYS: Readonly<Record<string, keyof typeof p2UsageMessages>> = {
  Input: "breakdown.input",
  "Cache read": "breakdown.cacheRead",
  "Cache write": "breakdown.cacheWrite",
  Output: "breakdown.output",
  Other: "breakdown.other",
  Standard: "breakdown.standard",
  Fast: "breakdown.fast",
  Ultrafast: "breakdown.ultrafast",
};

export interface UsageChartWindow {
  readonly days: readonly string[];
  readonly hours: readonly string[];
  readonly resolution: "day" | "hour";
  readonly timeZone: string;
  readonly referenceTime: string | undefined;
  readonly hour12: boolean;
}

export function UsageModelDialog({
  model,
  environments,
  metric,
  chartWindow,
  onSetPrice,
  onClose,
}: {
  readonly model: ModelTotals;
  readonly environments: readonly EnvironmentUsageStatus[];
  readonly metric: UsageChartMetric;
  readonly chartWindow: UsageChartWindow;
  readonly onSetPrice: () => void;
  readonly onClose: () => void;
}) {
  const { t } = useDomainI18n(p2UsageMessages);
  const localizeSegments = (segments: readonly ShareSegment[]) =>
    segments.map((segment) => {
      const key = SEGMENT_LABEL_KEYS[segment.label];
      return key ? { ...segment, label: t(key) } : segment;
    });
  const usage = mergeAnsweredUsage(
    environments,
    (bucket) => bucket.provider === model.provider && bucket.model === model.model,
  );
  const providers = [model.provider];
  const presentation = PROVIDER_PRESENTATION[model.provider];
  const costUnknown = isModelCostUnknown(model);
  const hitRate = cacheHitRate(model);
  const perMillion = costPerMillionTokens(model);
  const stats = [
    {
      label: t("common.cost"),
      value: costUnknown ? t("common.unpriced") : formatUsd(model.costUsd),
    },
    { label: t("common.tokens"), value: formatTokens(model.totalTokens) },
    perMillion === null
      ? null
      : { label: t("modelDialog.perMillionTokens"), value: formatUsd(perMillion) },
    hitRate === null ? null : { label: t("modelDialog.cacheHit"), value: formatPercent(hitRate) },
  ].filter((stat) => stat !== null);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPopup className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <ProviderInstanceIcon
              driverKind={presentation.driverKind}
              displayName={presentation.label}
              iconClassName="size-5"
            />
            <DialogTitle>{model.model}</DialogTitle>
          </div>
          <DialogDescription>
            {presentation.label}
            {costUnknown
              ? ""
              : t("modelDialog.shareOfCost", { share: formatPercent(model.costShare) })}
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex flex-col gap-8">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">{stat.label}</span>
                  <span className="text-2xl font-semibold text-foreground">{stat.value}</span>
                </div>
              ))}
            </div>

            {/* Unpriced cost is unknown, not zero, so its trend shows tokens. */}
            <UsageProviderChart
              providers={providers}
              days={chartWindow.days}
              daily={usage.daily}
              hours={chartWindow.hours}
              hourly={usage.hourly}
              metric={costUnknown ? "tokens" : metric}
              referenceTime={chartWindow.referenceTime}
              resolution={chartWindow.resolution}
              timeZone={chartWindow.timeZone}
              hour12={chartWindow.hour12}
            />

            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {costUnknown ? null : (
                <UsageShareBar
                  label={t("breakdown.costByType")}
                  segments={localizeSegments(costTypeSegments(usage.categoryCost))}
                  format={formatUsd}
                />
              )}
              <UsageShareBar
                label={t("breakdown.tokensByType")}
                segments={localizeSegments(tokenTypeSegments(model.tokens))}
                format={formatTokens}
              />
              {usage.speedCost.fast + usage.speedCost.ultrafast > 0 ? (
                <UsageShareBar
                  label={t("breakdown.costBySpeed")}
                  segments={localizeSegments(speedCostSegments(usage.speedCost))}
                  format={formatUsd}
                  aside={<SpeedPremium premiumUsd={usage.speedCost.premium} />}
                />
              ) : null}
            </div>
          </div>
        </DialogPanel>
        {model.unpricedTokens > 0 ? (
          <DialogFooter variant="bare" className="items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {t("modelDialog.unpricedTokensNotice", { count: formatTokens(model.unpricedTokens) })}
            </span>
            <Button onClick={onSetPrice}>{t("modelDialog.setPrice")}</Button>
          </DialogFooter>
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}

export function SpeedPremium({ premiumUsd }: { readonly premiumUsd: number }) {
  const { t } = useDomainI18n(p2UsageMessages);
  return (
    <span className="text-xs text-muted-foreground">
      {t("modelDialog.premium")}{" "}
      <span className="text-foreground tabular-nums">{formatUsd(premiumUsd)}</span>
    </span>
  );
}
