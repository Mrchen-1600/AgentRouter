import { useDomainI18n } from "../../i18n";
import { providerMetaMessages } from "../../i18n/domains/providerMeta";
import { WizardSteps } from "../ui/wizard";
import {
  ADD_PROVIDER_WIZARD_STEPS,
  resolveWizardNavigation,
  type WizardNavigation,
} from "./AddProviderInstanceDialog.logic";

const STEP_KEYS: Readonly<Record<string, keyof typeof providerMetaMessages>> = {
  Provider: "wizard.step.provider",
  Identity: "wizard.step.identity",
  Config: "wizard.step.config",
  "Sign in": "wizard.step.signIn",
};

interface AddProviderInstanceWizardStepsProps {
  readonly currentStep: number;
  readonly summaries: readonly (string | null)[];
  readonly instanceIdError: string | null;
  readonly steps?: readonly string[];
  readonly identityStep?: number;
  readonly prerequisite?: {
    readonly step: number;
    readonly error: string | null;
  };
  readonly onNavigation: (navigation: WizardNavigation) => void;
  readonly disabled?: boolean;
}

export function AddProviderInstanceWizardSteps({
  currentStep,
  summaries,
  instanceIdError,
  steps = ADD_PROVIDER_WIZARD_STEPS,
  identityStep,
  prerequisite,
  onNavigation,
  disabled = false,
}: AddProviderInstanceWizardStepsProps) {
  const { t } = useDomainI18n(providerMetaMessages);
  const localizedSteps = steps.map((step) => {
    const key = STEP_KEYS[step];
    return key ? t(key) : step;
  });

  return (
    <WizardSteps
      steps={localizedSteps}
      currentStep={currentStep}
      summaries={summaries}
      isStepDisabled={() => disabled}
      onStepChange={(requestedStep) =>
        onNavigation(
          resolveWizardNavigation(currentStep, requestedStep, steps.length, {
            instanceIdError,
            ...(identityStep === undefined ? {} : { identityStep }),
            ...(prerequisite === undefined ? {} : { prerequisite }),
          }),
        )
      }
    />
  );
}
