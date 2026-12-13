import { PermissionChecklist, PermissionContinueButton } from "../permissions/PermissionChecklist";
import { usePermissionStatus } from "../permissions/usePermissionStatus";
import {
  isModifierPairShortcut,
  type DesktopSnapShotSetupAction,
  type DesktopSnapShotState,
} from "@agentrouter/contracts";
import { useState, type ReactNode } from "react";
import { useDomainI18n } from "../../i18n";
import { p2Settings7Messages } from "../../i18n/domains/p2_settings_7";
import { MacAccessibilityIcon, MacScreenRecordingIcon } from "../Icons";
import { CaptureShortcutConfig } from "./CaptureShortcutConfig";
import { Button } from "../ui/button";
import { Dialog, DialogDescription } from "../ui/dialog";
import { WizardSteps, WizardPopup, WizardHeader, WizardPanel, WizardFooter } from "../ui/wizard";
import {
  captureSetupAccessReady,
  captureSetupBackend,
  captureSetupCheckMessage,
  captureSetupDesktopName,
  captureSetupInitialStep,
  captureSetupShortcutReady,
  type CaptureSetupStep,
} from "./SnapShotSetupDialog.logic";

const SETUP_STEPS = [
  { id: "access", labelKey: "snapshotSetup.stepAccess" },
  { id: "shortcut", labelKey: "snapshotSetup.stepShortcut" },
] as const;

const GNOME_ACCESS_COPY_KEYS = {
  "not-installed": {
    title: "snapshotSetup.gnomeNotInstalledTitle",
    description: "snapshotSetup.gnomeNotInstalledDescription",
  },
  "restart-required": {
    title: "snapshotSetup.gnomeRestartRequiredTitle",
    description: "snapshotSetup.gnomeRestartRequiredDescription",
  },
  "update-required": {
    title: "snapshotSetup.gnomeUpdateRequiredTitle",
    description: "snapshotSetup.gnomeUpdateRequiredDescription",
  },
  "extensions-disabled": {
    title: "snapshotSetup.gnomeExtensionsDisabledTitle",
    description: "snapshotSetup.gnomeExtensionsDisabledDescription",
  },
  disabled: {
    title: "snapshotSetup.gnomeDisabledTitle",
    description: "snapshotSetup.gnomeDisabledDescription",
  },
  enabled: {
    title: "snapshotSetup.captureReadyTitle",
    description: "snapshotSetup.captureReadyDescription",
  },
  unsupported: {
    title: "snapshotSetup.gnomeUnsupportedTitle",
    description: "snapshotSetup.gnomeUnsupportedDescription",
  },
  error: {
    title: "snapshotSetup.gnomeErrorTitle",
    description: "snapshotSetup.gnomeErrorDescription",
  },
} as const;

export function SnapShotSetupDialog({
  state,
  initialStep,
  wasEnabled,
  includeAccessibility,
  busy: actionBusy,
  error,
  shortcutInput,
  shortcutStatus,
  shortcutChanged,
  canSaveShortcut,
  onSaveShortcut,
  onEnable,
  onAction,
  onRefresh,
  onClose,
  onLeaveStep,
}: {
  state: DesktopSnapShotState;
  initialStep: CaptureSetupStep;
  wasEnabled: boolean;
  includeAccessibility: boolean;
  busy: boolean;
  error: string | null;
  shortcutInput: ReactNode;
  shortcutStatus: string | null | undefined;
  shortcutChanged: boolean;
  canSaveShortcut: boolean;
  onSaveShortcut: () => Promise<boolean>;
  onEnable: () => Promise<boolean>;
  onAction: (action: DesktopSnapShotSetupAction) => Promise<void>;
  onRefresh: () => Promise<DesktopSnapShotState | undefined>;
  onClose: (completed: boolean) => Promise<void>;
  onLeaveStep: () => void;
}) {
  const { locale, t } = useDomainI18n(p2Settings7Messages);
  const [step, setStep] = useState(() => captureSetupInitialStep(state, initialStep));
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [configBusy, setConfigBusy] = useState(false);
  const busy = actionBusy || checking || configBusy;
  const backend = captureSetupBackend(state);
  const configShortcut = backend === "niri" || backend === "hyprland";
  const desktop = captureSetupDesktopName(state);
  const extension = state.gnomeExtension;
  const helper = backend === "hyprland" ? state.hyprlandHelper : state.kdeHelper;
  const helperBackend = backend === "kde" || backend === "hyprland";
  const installHelper = backend === "hyprland" ? "install-hyprland-helper" : "install-kde-helper";
  const removeHelper = backend === "hyprland" ? "remove-hyprland-helper" : "remove-kde-helper";
  const accessReady = captureSetupAccessReady(state);
  const permissionStatus = usePermissionStatus(
    async () => {
      const refreshed = await onRefresh();
      if (!refreshed?.macPermissions)
        throw new Error(t("snapshotSetup.permissionStatusUnavailable"));
      return refreshed.macPermissions;
    },
    state.macPermissions ?? { screenRecording: false, accessibility: false },
    Boolean(state.macPermissions) && step === "access" && !busy,
  );
  const macPermissions = state.macPermissions ? permissionStatus.status : undefined;
  const macPermissionsReady =
    !macPermissions ||
    permissionStatus.isReady(
      includeAccessibility ? ["screenRecording", "accessibility"] : ["screenRecording"],
    );
  const shortcutReady = captureSetupShortcutReady(state, shortcutChanged);
  const install = extension?.status === "not-installed" || extension?.status === "update-required";
  const enable = extension?.status === "disabled";
  const changeStep = (next: CaptureSetupStep) => {
    onLeaveStep();
    setChecked(false);
    setStep(next);
  };
  const checkAgain = async () => {
    if (busy) return;
    setChecking(true);
    setChecked(false);
    const refreshed = await onRefresh().finally(() => setChecking(false));
    setChecked(refreshed !== undefined);
  };
  const accessCopy =
    state.message && !macPermissions
      ? {
          title: t("snapshotSetup.retryAccessTitle"),
          description: t("snapshotSetup.retryAccessDescription"),
        }
      : backend === "gnome" && extension
        ? extension.status === "enabled" && !accessReady
          ? {
              title: t("snapshotSetup.checkAccessTitle"),
              description: t("snapshotSetup.checkAccessDescription"),
            }
          : {
              title: t(GNOME_ACCESS_COPY_KEYS[extension.status].title),
              description: t(GNOME_ACCESS_COPY_KEYS[extension.status].description),
            }
        : helperBackend
          ? helper?.status === "ready"
            ? {
                title: t("snapshotSetup.captureReadyTitle"),
                description: t("snapshotSetup.captureReadyDescription"),
              }
            : helper?.status === "error"
              ? {
                  title: t("snapshotSetup.fixAccessTitle"),
                  description: t("snapshotSetup.fixAccessDescription"),
                }
              : {
                  title:
                    helper?.status === "update-required"
                      ? t("snapshotSetup.updateHelperTitle")
                      : t("snapshotSetup.allowSnapshotsTitle"),
                  description: t("snapshotSetup.helperDescription"),
                }
          : backend === "niri"
            ? {
                title: t("snapshotSetup.captureReadyTitle"),
                description: t("snapshotSetup.captureReadyDescription"),
              }
            : backend === "picker"
              ? {
                  title: t("snapshotSetup.pickerTitle"),
                  description: t("snapshotSetup.pickerDescription"),
                }
              : {
                  title: t("snapshotSetup.allowSnapshotsTitle"),
                  description:
                    backend === "portal"
                      ? t("snapshotSetup.portalDescription")
                      : macPermissions
                        ? macPermissionsReady
                          ? t("snapshotSetup.macReadyDescription")
                          : t("snapshotSetup.macPendingDescription")
                        : t("snapshotSetup.directDescription"),
                };
  const title = step === "access" ? accessCopy.title : t("snapshotSetup.shortcutTitle");
  const description =
    step === "access"
      ? accessCopy.description
      : configShortcut
        ? t("snapshotSetup.shortcutConfigDescription")
        : state.mode === "portal"
          ? t("snapshotSetup.shortcutPortalDescription")
          : t("snapshotSetup.shortcutDefaultDescription");
  const stepIndex = SETUP_STEPS.findIndex(({ id }) => id === step);
  const details = [
    ...new Set(
      [
        error,
        ...(step === "access"
          ? [
              state.message,
              backend === "gnome" &&
              (extension?.status === "error" || extension?.status === "unsupported")
                ? extension.message
                : null,
              helperBackend && helper?.status === "error" ? helper.message : null,
            ]
          : []),
      ].filter((detail) => detail !== null),
    ),
  ];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) void onClose(false);
      }}
    >
      <WizardPopup showCloseButton={!busy}>
        <WizardHeader
          title={
            desktop
              ? t("snapshotSetup.headerTitleWithDesktop", { desktop })
              : t("snapshotSetup.headerTitle")
          }
        >
          <WizardSteps
            steps={SETUP_STEPS.map((item) => t(item.labelKey))}
            currentStep={stepIndex}
            isStepDisabled={(index) => busy || index > stepIndex}
            onStepChange={(index) => {
              const next = SETUP_STEPS[index];
              if (next && next.id !== step) changeStep(next.id);
            }}
          />
        </WizardHeader>
        <WizardPanel>
          <div className="space-y-4 text-sm">
            <div className="space-y-2" aria-live="polite">
              <h3 className="flex items-center gap-2 font-medium">{title}</h3>
              <DialogDescription>{description}</DialogDescription>
            </div>
            {step === "access" ? (
              <>
                <p
                  role="status"
                  aria-atomic="true"
                  className={
                    checked && !busy && !error ? "text-xs text-muted-foreground" : "sr-only"
                  }
                >
                  {checked && !busy && !error ? captureSetupCheckMessage(state, locale) : null}
                </p>
                {macPermissions ? (
                  <PermissionChecklist
                    busy={busy}
                    permissions={[
                      {
                        id: "screenRecording",
                        icon: <MacScreenRecordingIcon className="size-8 shrink-0 drop-shadow-sm" />,
                        title: t("snapshotSetup.screenRecordingTitle"),
                        description: t("snapshotSetup.screenRecordingDescription"),
                        granted: macPermissions.screenRecording,
                        onAllow: () => void onAction("allow-screen-recording"),
                      },
                      {
                        id: "accessibility",
                        icon: <MacAccessibilityIcon className="size-8 shrink-0 drop-shadow-sm" />,
                        title: t("snapshotSetup.accessibilityTitle"),
                        description: includeAccessibility
                          ? t("snapshotSetup.accessibilityRequiredDescription")
                          : t("snapshotSetup.accessibilityOptionalDescription"),
                        granted: macPermissions.accessibility,
                        onAllow: () => void onAction("allow-accessibility"),
                      },
                    ]}
                  />
                ) : null}
                {permissionStatus.error && macPermissions ? (
                  <p role="status" className="text-xs text-muted-foreground">
                    {permissionStatus.error}
                  </p>
                ) : null}
                {helperBackend && helper?.status === "error" ? (
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void onAction(installHelper)}
                  >
                    {t("snapshotSetup.reinstallHelper")}
                  </Button>
                ) : null}
              </>
            ) : configShortcut ? (
              <CaptureShortcutConfig
                state={state}
                disabled={actionBusy || checking || !accessReady}
                onBusyChange={setConfigBusy}
                onSaved={onRefresh}
                onComplete={() => onClose(true)}
              />
            ) : (
              <div className="space-y-3">
                {shortcutInput}
                {shortcutStatus ? (
                  <p className="text-xs text-muted-foreground" role="status">
                    {shortcutStatus}
                  </p>
                ) : null}
                {!shortcutChanged &&
                !state.shortcutRegistered &&
                !state.shortcutPending &&
                state.shortcutCanRetry !== false &&
                !isModifierPairShortcut(state.shortcut) ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void onAction("retry-shortcut")}
                  >
                    {state.mode === "portal"
                      ? t("snapshotSetup.shortcutPermissions")
                      : t("snapshotSetup.tryAgain")}
                  </Button>
                ) : null}
              </div>
            )}
            {step === "shortcut" && !accessReady ? (
              <p role="alert" className="text-destructive">
                {t("snapshotSetup.captureNeedsAttention")}
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-destructive">
                {t("snapshotSetup.stepError")}
              </p>
            ) : null}
            {details.length > 0 || (step === "access" && (backend === "gnome" || helperBackend)) ? (
              <details className="text-xs text-muted-foreground">
                <summary className="cursor-pointer">{t("common.advanced")}</summary>
                <div className="mt-3 space-y-3">
                  {details.map((detail) => (
                    <p key={detail} className="break-words">
                      {detail}
                    </p>
                  ))}
                  {step === "access" && (backend === "gnome" || helperBackend) ? (
                    <p>{t("snapshotSetup.includedWithAgentRouter")}</p>
                  ) : null}
                  {step === "access" && backend === "gnome" && extension?.status === "enabled" ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void onAction("disable-extension")}
                    >
                      {t("snapshotSetup.disableExtension")}
                    </Button>
                  ) : null}
                  {step === "access" && helperBackend && helper?.status !== "not-installed" ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void onAction(removeHelper)}
                    >
                      {t("snapshotSetup.removeCaptureHelper")}
                    </Button>
                  ) : null}
                </div>
              </details>
            ) : null}
          </div>
        </WizardPanel>
        <WizardFooter>
          {step !== "access" ? (
            <Button variant="ghost" disabled={busy} onClick={() => changeStep("access")}>
              {t("snapshotSetup.back")}
            </Button>
          ) : null}
          <Button variant="ghost" disabled={busy} onClick={() => void onClose(false)}>
            {wasEnabled ? t("snapshotSetup.close") : t("snapshotSetup.finishLater")}
          </Button>
          {step === "access" ? (
            helperBackend && !accessReady && helper?.status !== "ready" ? (
              <Button
                disabled={busy}
                aria-busy={busy}
                onClick={() =>
                  void (helper?.status === "error" ? checkAgain() : onAction(installHelper))
                }
              >
                {checking
                  ? t("common.checking")
                  : busy
                    ? t("snapshotSetup.installing")
                    : helper?.status === "error"
                      ? t("snapshotSetup.checkAgain")
                      : helper?.status === "update-required"
                        ? t("snapshotSetup.updateHelper")
                        : t("snapshotSetup.installHelper")}
              </Button>
            ) : backend === "gnome" && !accessReady && extension?.status !== "enabled" ? (
              <Button
                disabled={busy}
                aria-busy={checking}
                onClick={() =>
                  void (install
                    ? onAction("install-extension")
                    : enable
                      ? onAction("enable-extension")
                      : checkAgain())
                }
              >
                {checking
                  ? t("common.checking")
                  : busy
                    ? install
                      ? t("snapshotSetup.installing")
                      : enable
                        ? t("snapshotSetup.enabling")
                        : t("snapshotSetup.working")
                    : install
                      ? extension?.status === "update-required"
                        ? t("snapshotSetup.updateExtension")
                        : t("snapshotSetup.installExtension")
                      : enable
                        ? t("snapshotSetup.enableExtension")
                        : t("snapshotSetup.checkAgain")}
              </Button>
            ) : (
              <PermissionContinueButton
                ready={macPermissionsReady}
                busy={busy}
                onClick={async () => {
                  if (await onEnable()) changeStep("shortcut");
                }}
              >
                {busy
                  ? t("snapshotSetup.working")
                  : macPermissions
                    ? t("snapshotSetup.testCaptureAndContinue")
                    : backend === "direct"
                      ? t("snapshotSetup.allowCapture")
                      : !accessReady && !macPermissions
                        ? t("snapshotSetup.tryAgain")
                        : t("snapshotSetup.continue")}
              </PermissionContinueButton>
            )
          ) : !configShortcut ? (
            <Button
              disabled={
                busy || !accessReady || (shortcutChanged ? !canSaveShortcut : !shortcutReady)
              }
              onClick={async () => {
                if (!shortcutChanged || (await onSaveShortcut())) await onClose(true);
              }}
            >
              {busy
                ? t("snapshotSetup.saving")
                : shortcutChanged
                  ? t("snapshotSetup.saveAndFinish")
                  : t("snapshotSetup.done")}
            </Button>
          ) : null}
        </WizardFooter>
      </WizardPopup>
    </Dialog>
  );
}
