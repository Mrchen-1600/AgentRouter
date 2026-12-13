import {
  managedRuntimeModeDenial,
  type ManagedPolicySummary,
  type RuntimeMode,
} from "@agentrouter/contracts";
import { type LucideIcon, LockIcon, PenLineIcon, ShieldOffIcon, SparklesIcon } from "lucide-react";

import { translateMessage, type UiLocale } from "../../i18n";
import { chatMessages } from "../../i18n/domains/chat";

export const runtimeModeConfig: Record<
  RuntimeMode,
  { label: string; description: string; icon: LucideIcon }
> = {
  "approval-required": {
    label: "Supervised",
    description: "Ask before commands and file changes.",
    icon: LockIcon,
  },
  "auto-accept-edits": {
    label: "Auto-accept edits",
    description: "Auto-approve edits, ask before other actions.",
    icon: PenLineIcon,
  },
  auto: {
    label: "Auto",
    description: "Supported providers approve routine actions; others still ask.",
    icon: SparklesIcon,
  },
  "full-access": {
    label: "Full access",
    description: "Allow commands and edits without prompts.",
    // An open lock reads like a closed one at small sizes; a crossed shield does not.
    icon: ShieldOffIcon,
  },
};

const runtimeModeMessageKeys: Record<
  RuntimeMode,
  {
    readonly label:
      | "runtimeMode.approvalRequired.label"
      | "runtimeMode.autoAcceptEdits.label"
      | "runtimeMode.auto.label"
      | "runtimeMode.fullAccess.label";
    readonly description:
      | "runtimeMode.approvalRequired.description"
      | "runtimeMode.autoAcceptEdits.description"
      | "runtimeMode.auto.description"
      | "runtimeMode.fullAccess.description";
  }
> = {
  "approval-required": {
    label: "runtimeMode.approvalRequired.label",
    description: "runtimeMode.approvalRequired.description",
  },
  "auto-accept-edits": {
    label: "runtimeMode.autoAcceptEdits.label",
    description: "runtimeMode.autoAcceptEdits.description",
  },
  auto: {
    label: "runtimeMode.auto.label",
    description: "runtimeMode.auto.description",
  },
  "full-access": {
    label: "runtimeMode.fullAccess.label",
    description: "runtimeMode.fullAccess.description",
  },
};

export function getRuntimeModeConfig(
  mode: RuntimeMode,
  locale?: UiLocale,
): { label: string; description: string; icon: LucideIcon } {
  const keys = runtimeModeMessageKeys[mode];
  return {
    icon: runtimeModeConfig[mode].icon,
    label: translateMessage(chatMessages, keys.label, undefined, locale),
    description: translateMessage(chatMessages, keys.description, undefined, locale),
  };
}

export const runtimeModeOptions = Object.keys(runtimeModeConfig) as RuntimeMode[];

/** The modes a provider supports (all when it reports none) and the mode a thread really runs in. */
export function resolveCompatibleRuntimeMode(
  runtimeMode: RuntimeMode,
  supportedRuntimeModes: ReadonlyArray<RuntimeMode> | undefined,
) {
  const modes =
    supportedRuntimeModes && supportedRuntimeModes.length > 0
      ? runtimeModeOptions.filter((mode) => supportedRuntimeModes.includes(mode))
      : runtimeModeOptions;
  return { modes, mode: modes.includes(runtimeMode) ? runtimeMode : (modes[0] ?? runtimeMode) };
}

export function resolveRuntimeModeOptions(
  modes: ReadonlyArray<RuntimeMode>,
  managedPolicy: ManagedPolicySummary | undefined,
  locale?: UiLocale,
) {
  return modes.map((mode) => {
    const option = { mode, ...getRuntimeModeConfig(mode, locale) };
    const disabledReason = managedRuntimeModeDenial(managedPolicy, mode);
    return disabledReason === undefined ? option : { ...option, disabledReason };
  });
}
