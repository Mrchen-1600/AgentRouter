import {
  DEFAULT_SERVER_SETTINGS,
  type ModelSelection,
  type RoutingTier,
} from "@agentrouter/contracts";

import { useDomainI18n } from "../../i18n";
import { settingsMessages } from "../../i18n/domains/settings";
import { useEnvironmentProviders, useEnvironments } from "../../state/environments";
import { EMPTY_SERVER_PROVIDERS } from "../../state/server";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Switch } from "../ui/switch";
import { SettingsRow, SettingsSection } from "./settingsLayout";
import { useSettingsScope } from "./SettingsScopeContext";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";

const UNSET_VALUE = "__unset__";

function selectionKey(selection: ModelSelection | null | undefined): string {
  return selection ? JSON.stringify([selection.instanceId, selection.model]) : UNSET_VALUE;
}

export function ModelRoutingSettingsSection() {
  const { t } = useDomainI18n(settingsMessages);
  const { target } = useSettingsScope();
  const settings = useScopedSettings();
  const updateSettings = useUpdateScopedSettings();
  const { environments } = useEnvironments();
  const providersByEnvironment = useEnvironmentProviders();

  const representative = target
    ? environments.find((environment) => environment.environmentId === target.environmentId)
    : environments[0];
  const providers =
    (representative?.serverConfig
      ? providersByEnvironment.get(representative.environmentId)
      : undefined) ?? EMPTY_SERVER_PROVIDERS;

  const routing = settings.modelRouting ?? DEFAULT_SERVER_SETTINGS.modelRouting;

  const modelChoices: Array<{
    readonly value: string;
    readonly label: string;
    readonly selection: ModelSelection | null;
  }> = [
    { value: UNSET_VALUE, label: t("modelRouting.tier.unset"), selection: null },
    ...providers
      .filter((provider) => provider.enabled && provider.installed)
      .flatMap((provider) =>
        provider.models.map((model) => {
          const selection: ModelSelection = {
            instanceId: provider.instanceId,
            model: model.slug,
          };
          return {
            value: selectionKey(selection),
            label: `${provider.displayName ?? provider.instanceId} · ${model.name}`,
            selection,
          };
        }),
      ),
  ];

  const choiceByValue = new Map(modelChoices.map((choice) => [choice.value, choice]));
  const itemsForTier = (current: ModelSelection | null) => {
    const key = selectionKey(current);
    if (key === UNSET_VALUE || choiceByValue.has(key)) {
      return modelChoices.map(({ value, label }) => ({ value, label }));
    }
    return [
      ...modelChoices.map(({ value, label }) => ({ value, label })),
      { value: key, label: `${current!.instanceId} · ${current!.model}` },
    ];
  };

  const updateTier = (tier: RoutingTier, rawValue: string | null) => {
    if (rawValue === null) return;
    const matched = choiceByValue.get(rawValue);
    if (!matched) return;
    updateSettings({
      modelRouting: {
        tiers: {
          ...routing.tiers,
          [tier]: matched.selection,
        },
      },
    });
  };

  return (
    <SettingsSection id="model-routing" title={t("modelRouting.sectionTitle")}>
      <SettingsRow
        title={t("modelRouting.enabled.title")}
        description={t("modelRouting.enabled.description")}
        control={
          <Switch
            checked={routing.enabled}
            onCheckedChange={(enabled) => updateSettings({ modelRouting: { enabled } })}
            aria-label={t("modelRouting.enabled.title")}
          />
        }
      />
      <SettingsRow
        title={t("modelRouting.crossFamilyReview.title")}
        description={t("modelRouting.crossFamilyReview.description")}
        control={
          <Switch
            checked={routing.crossFamilyReview}
            disabled={!routing.enabled}
            onCheckedChange={(crossFamilyReview) =>
              updateSettings({ modelRouting: { crossFamilyReview } })
            }
            aria-label={t("modelRouting.crossFamilyReview.title")}
          />
        }
      />
      <SettingsRow
        title={t("modelRouting.healthyPool.title")}
        description={t("modelRouting.healthyPool.description")}
        control={
          <Switch
            checked={routing.healthyPoolRouting}
            disabled={!routing.enabled}
            onCheckedChange={(healthyPoolRouting) =>
              updateSettings({ modelRouting: { healthyPoolRouting } })
            }
            aria-label={t("modelRouting.healthyPool.title")}
          />
        }
      />
      {(
        [
          ["fast", "modelRouting.tier.fast.title", "modelRouting.tier.fast.description"],
          [
            "balanced",
            "modelRouting.tier.balanced.title",
            "modelRouting.tier.balanced.description",
          ],
          ["strong", "modelRouting.tier.strong.title", "modelRouting.tier.strong.description"],
        ] as const
      ).map(([tier, titleKey, descKey]) => {
        const current = routing.tiers[tier];
        const items = itemsForTier(current);
        return (
          <SettingsRow
            key={tier}
            title={t(titleKey)}
            description={t(descKey)}
            control={
              <div className="w-full sm:w-64">
                <Select
                  items={items}
                  value={selectionKey(current)}
                  disabled={!routing.enabled}
                  onValueChange={(value) => updateTier(tier, value)}
                >
                  <SelectTrigger size="sm" aria-label={t(titleKey)}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectPopup align="end" alignItemWithTrigger={false}>
                    {items.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
              </div>
            }
          />
        );
      })}
    </SettingsSection>
  );
}
