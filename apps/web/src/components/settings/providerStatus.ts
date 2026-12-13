import type {
  ServerProvider,
  ServerProviderVersionAdvisory,
  ServerProviderCompatibilityAdvisory,
} from "@agentrouter/contracts";

import { getUiLocale, translateMessage, type UiLocale } from "../../i18n";
import { providerMetaMessages, translateProviderMetaText } from "../../i18n/domains/providerMeta";

export const PROVIDER_STATUS_STYLES = {
  disabled: {
    dot: "bg-muted-foreground/50",
  },
  error: {
    dot: "bg-destructive",
  },
  neutral: {
    dot: "bg-muted-foreground",
  },
  ready: {
    dot: "bg-success",
  },
  warning: {
    dot: "bg-warning",
  },
} as const;

export type ProviderStatusKey = keyof typeof PROVIDER_STATUS_STYLES;

// Antigravity's local health check verifies installation, not Google sign-in.
// API-key and Agent Platform warnings still need attention.
function isAntigravitySignInUnchecked(provider: ServerProvider): boolean {
  return (
    provider.driver === "antigravity" &&
    provider.installed &&
    provider.status === "warning" &&
    provider.auth.status === "unknown" &&
    (provider.auth.type === undefined ||
      provider.auth.type === "oauth-personal" ||
      provider.auth.type === "oauth-business")
  );
}

export function getProviderStatusKey(provider: ServerProvider | undefined): ProviderStatusKey {
  if (provider && !provider.enabled) return "disabled";
  if (provider && isAntigravitySignInUnchecked(provider)) return "neutral";
  return provider?.status ?? "warning";
}

export function getProviderSummary(
  provider: ServerProvider | undefined,
  locale: UiLocale = getUiLocale(),
) {
  const translateDetail = (detail: string | null | undefined) =>
    detail ? translateProviderMetaText(detail, locale) : null;

  if (!provider) {
    return {
      headline: translateMessage(
        providerMetaMessages,
        "status.checkingHeadline",
        undefined,
        locale,
      ),
      detail: translateMessage(providerMetaMessages, "status.checkingDetail", undefined, locale),
    };
  }
  if (!provider.enabled || provider.status === "disabled") {
    return {
      headline: translateMessage(
        providerMetaMessages,
        "status.disabledHeadline",
        undefined,
        locale,
      ),
      detail:
        translateDetail(provider.message) ??
        translateMessage(providerMetaMessages, "status.disabledDetail", undefined, locale),
    };
  }
  if (!provider.installed) {
    return {
      headline: translateMessage(
        providerMetaMessages,
        "status.notFoundHeadline",
        undefined,
        locale,
      ),
      detail:
        translateDetail(provider.message) ??
        translateMessage(providerMetaMessages, "status.notFoundDetail", undefined, locale),
    };
  }
  if (provider.auth.status === "unauthenticated") {
    const rawAuthLabel = provider.auth.label ?? provider.auth.type;
    const authLabel = rawAuthLabel ? translateProviderMetaText(rawAuthLabel, locale) : null;
    return {
      headline: authLabel
        ? translateMessage(
            providerMetaMessages,
            "status.notAuthenticatedWithLabel",
            { label: authLabel },
            locale,
          )
        : translateMessage(providerMetaMessages, "status.notAuthenticated", undefined, locale),
      detail: translateDetail(provider.message),
    };
  }
  if (isAntigravitySignInUnchecked(provider)) {
    return {
      headline: translateMessage(
        providerMetaMessages,
        "status.installedSignInUnchecked",
        undefined,
        locale,
      ),
      detail: translateDetail(provider.message),
    };
  }
  if (provider.status === "warning") {
    return {
      headline: translateMessage(
        providerMetaMessages,
        "status.needsAttentionHeadline",
        undefined,
        locale,
      ),
      detail:
        translateDetail(provider.message) ??
        translateMessage(providerMetaMessages, "status.needsAttentionDetail", undefined, locale),
    };
  }
  if (provider.status === "error") {
    return {
      headline: translateMessage(
        providerMetaMessages,
        "status.unavailableHeadline",
        undefined,
        locale,
      ),
      detail:
        translateDetail(provider.message) ??
        translateMessage(providerMetaMessages, "status.unavailableDetail", undefined, locale),
    };
  }
  if (provider.auth.status === "authenticated") {
    const rawAuthLabel = provider.auth.label ?? provider.auth.type;
    const authLabel = rawAuthLabel ? translateProviderMetaText(rawAuthLabel, locale) : null;
    return {
      headline: authLabel
        ? translateMessage(
            providerMetaMessages,
            "status.authenticatedWithLabel",
            { label: authLabel },
            locale,
          )
        : translateMessage(providerMetaMessages, "status.authenticated", undefined, locale),
      detail: translateDetail(provider.message),
    };
  }
  return {
    headline: translateMessage(providerMetaMessages, "status.available", undefined, locale),
    detail: translateDetail(provider.message),
  };
}

export function getProviderVersionLabel(version: string | null | undefined) {
  if (!version) return null;
  const antigravity = /^agy_acp_server_(\d{4})(\d{2})(\d{2})_\d+(?:_(\w+))?$/.exec(version);
  if (antigravity) {
    const [, year, month, day, candidate] = antigravity;
    return `${year}-${month}-${day}${candidate ? ` ${candidate}` : ""}`;
  }
  return /^\d/.test(version) ? `v${version}` : version;
}

const COMPATIBILITY_TITLE_KEYS = {
  graceful: "compat.graceful",
  unsupported: "compat.unsupported",
  broken: "compat.broken",
} as const;

export function getProviderVersionAdvisoryPresentation(
  advisory: ServerProviderVersionAdvisory | undefined,
  compatibility?: ServerProviderCompatibilityAdvisory | undefined,
  showCompatibility = true,
  locale: UiLocale = getUiLocale(),
): {
  readonly title: string;
  readonly detail: string;
  readonly updateCommand: string | null;
  readonly emphasis: "normal" | "strong";
  readonly targetVersion: string | null;
} | null {
  const latestIsIncompatible =
    compatibility?.latestVersionStatus === "broken" ||
    compatibility?.latestVersionStatus === "unsupported";
  if (
    showCompatibility &&
    compatibility &&
    (compatibility.status === "graceful" ||
      compatibility.status === "unsupported" ||
      compatibility.status === "broken")
  ) {
    const targetVersion = compatibility.recommendedVersion;
    const recommendation = getProviderVersionLabel(targetVersion) ?? compatibility.recommendedRange;
    // Latest package versions cannot be updated into recommendations requiring another package.
    const isAlreadyLatest = advisory?.status === "current";
    return {
      title: translateMessage(
        providerMetaMessages,
        COMPATIBILITY_TITLE_KEYS[compatibility.status],
        undefined,
        locale,
      ),
      detail:
        compatibility.message ??
        (recommendation
          ? translateMessage(
              providerMetaMessages,
              "compat.useRecommendation",
              { recommendation },
              locale,
            )
          : translateMessage(
              providerMetaMessages,
              "compat.updateForFullSupport",
              undefined,
              locale,
            )),
      updateCommand:
        targetVersion || latestIsIncompatible || isAlreadyLatest
          ? null
          : (advisory?.updateCommand ?? null),
      emphasis: compatibility.status === "graceful" ? "normal" : "strong",
      targetVersion,
    };
  }
  if (
    !advisory ||
    advisory.status === "current" ||
    advisory.status === "unknown" ||
    latestIsIncompatible
  ) {
    return null;
  }

  const label = translateMessage(
    providerMetaMessages,
    "advisory.updateAvailable",
    undefined,
    locale,
  );
  const version = advisory.latestVersion;
  const versionLabel = getProviderVersionLabel(version);

  return {
    title: label,
    detail:
      advisory.message ??
      (versionLabel
        ? translateMessage(
            providerMetaMessages,
            "advisory.installVersion",
            { version: versionLabel },
            locale,
          )
        : translateMessage(providerMetaMessages, "advisory.installLatest", undefined, locale)),
    updateCommand: advisory.updateCommand,
    emphasis: "normal" as const,
    targetVersion: null,
  };
}
