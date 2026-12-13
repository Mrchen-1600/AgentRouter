import type {
  ClientSettingsPatch,
  DesktopSnapShotState,
  SnapShotSound,
} from "@agentrouter/contracts";

import { getUiLocale, translateMessage, type UiLocale } from "../../i18n";
import { snapShotMetaMessages } from "../../i18n/domains/snapShotMeta";
import {
  captureSetupBackend,
  captureSetupDesktopName,
  captureSetupAccessReady,
  captureSetupMacPermissionsReady,
} from "./SnapShotSetupDialog.logic";

export function snapShotStatus(
  state: DesktopSnapShotState | null,
  enabled: boolean,
  locale: UiLocale = getUiLocale(),
): string {
  if (!state) return translateMessage(snapShotMetaMessages, "status.checking", undefined, locale);
  if (state.mode === "unavailable") {
    return (
      state.message ??
      translateMessage(snapShotMetaMessages, "status.notSupported", undefined, locale)
    );
  }
  if (!enabled) {
    return translateMessage(snapShotMetaMessages, "status.turnOnToSetup", undefined, locale);
  }
  return snapShotSetupSummary(state, enabled, locale);
}

export function snapShotSetupSummary(
  state: DesktopSnapShotState,
  enabled: boolean,
  locale: UiLocale = getUiLocale(),
): string {
  if (state.message) {
    return translateMessage(snapShotMetaMessages, "summary.needsAttention", undefined, locale);
  }
  if (state.linuxBackend === "hyprland" && state.hyprlandHelper?.status !== "ready")
    return translateMessage(
      snapShotMetaMessages,
      state.hyprlandHelper?.status === "error"
        ? "summary.checkAccessInSetup"
        : "summary.installHelper",
      undefined,
      locale,
    );
  if (captureSetupBackend(state) === "gnome" && state.gnomeExtension?.status !== "enabled")
    return translateMessage(snapShotMetaMessages, "summary.setupActiveWindow", undefined, locale);
  if (captureSetupBackend(state) === "kde" && state.kdeHelper?.status !== "ready")
    return translateMessage(
      snapShotMetaMessages,
      state.kdeHelper?.status === "error" ? "summary.checkAccessInSetup" : "summary.installHelper",
      undefined,
      locale,
    );
  if (captureSetupBackend(state) === "picker")
    return translateMessage(snapShotMetaMessages, "summary.manualCaptureOnly", undefined, locale);
  if (!enabled) {
    return translateMessage(snapShotMetaMessages, "summary.enableToContinue", undefined, locale);
  }
  if (state.shortcutPending)
    return translateMessage(
      snapShotMetaMessages,
      state.linuxBackend === "hyprland"
        ? "summary.connectingShortcut"
        : "summary.waitingPermission",
      undefined,
      locale,
    );
  if (state.shortcutVerified) {
    return translateMessage(snapShotMetaMessages, "summary.ready", undefined, locale);
  }
  if (state.linuxBackend === "niri" && state.shortcutBinding)
    return translateMessage(snapShotMetaMessages, "summary.useFromAnotherApp", undefined, locale);
  if (state.linuxBackend === "hyprland" && state.shortcutActionRegistered)
    return translateMessage(snapShotMetaMessages, "summary.useFromAnotherApp", undefined, locale);
  if (state.shortcutRegistered) {
    return translateMessage(
      snapShotMetaMessages,
      state.shortcutLabel ? "summary.ready" : "summary.shortcutSaved",
      undefined,
      locale,
    );
  }
  return translateMessage(snapShotMetaMessages, "summary.finishShortcutSetup", undefined, locale);
}

export function snapShotShortcutStatus(
  state: DesktopSnapShotState | null,
  locale: UiLocale = getUiLocale(),
): string | null {
  if (!state) return null;
  if (state.linuxBackend === "hyprland") return state.shortcutMessage;
  if (state.shortcutPending) {
    return translateMessage(snapShotMetaMessages, "shortcut.approvePrompt", undefined, locale);
  }
  if (state.shortcutRegistered) {
    return state.mode === "portal"
      ? null
      : translateMessage(snapShotMetaMessages, "shortcut.saved", undefined, locale);
  }
  return state.shortcutMessage;
}

export function snapShotSetupButtonLabel(
  state: DesktopSnapShotState | null,
  locale: UiLocale = getUiLocale(),
): string {
  if (!state) {
    return translateMessage(snapShotMetaMessages, "button.continueSetup", undefined, locale);
  }
  if (captureSetupAccessReady(state)) {
    return translateMessage(snapShotMetaMessages, "button.manageCapture", undefined, locale);
  }
  const desktop = captureSetupDesktopName(state);
  return desktop
    ? translateMessage(snapShotMetaMessages, "button.setupDesktopCapture", { desktop }, locale)
    : translateMessage(snapShotMetaMessages, "button.continueSetup", undefined, locale);
}

export function snapShotSetupComplete(
  state: DesktopSnapShotState | null,
  includeAccessibility: boolean,
): boolean {
  if (state?.windows) return true;
  return (
    state?.macPermissions !== undefined &&
    captureSetupAccessReady(state) &&
    captureSetupMacPermissionsReady(state, includeAccessibility) &&
    state.shortcutRegistered
  );
}

export type SnapShotSoundSelection = SnapShotSound | "off";

export function snapShotFeedbackUnavailableMessage(
  state: DesktopSnapShotState | null,
  locale: UiLocale = getUiLocale(),
): string | undefined {
  if (state?.mode !== "portal" || state.linuxFeedbackAvailable) return undefined;
  if (state.linuxBackend === "hyprland")
    return translateMessage(
      snapShotMetaMessages,
      state.hyprlandHelper?.status === "ready" ? "feedback.unavailable" : "feedback.installHelper",
      undefined,
      locale,
    );
  if (state.linuxBackend === "niri") {
    return translateMessage(snapShotMetaMessages, "feedback.unavailableNiri", undefined, locale);
  }
  if (state.linuxBackend === "kde")
    return translateMessage(
      snapShotMetaMessages,
      state.kdeHelper?.status === "ready" ? "feedback.unavailable" : "feedback.installHelper",
      undefined,
      locale,
    );
  return translateMessage(
    snapShotMetaMessages,
    state.linuxBackend === "gnome-extension"
      ? "feedback.updateGnome"
      : captureSetupBackend(state) === "gnome"
        ? "feedback.finishGnome"
        : "feedback.unavailable",
    undefined,
    locale,
  );
}

export function snapShotDescription(
  state: DesktopSnapShotState | null,
  locale: UiLocale = getUiLocale(),
): string {
  return translateMessage(
    snapShotMetaMessages,
    state?.mode === "portal" && captureSetupBackend(state) === "picker"
      ? "description.manualPicker"
      : "description.default",
    undefined,
    locale,
  );
}

export function snapShotAccessibilityUnavailableMessage(
  state: DesktopSnapShotState | null,
  locale: UiLocale = getUiLocale(),
): string | undefined {
  if (state?.mode !== "portal") return undefined;
  if (state.linuxBackend === "picker" || state.linuxBackend === "screenshot-portal")
    return translateMessage(
      snapShotMetaMessages,
      "accessibility.screenshotOnly",
      undefined,
      locale,
    );
  return undefined;
}

export function snapShotUnavailableMessage(
  hasBridge: boolean,
  locale: UiLocale = getUiLocale(),
): string | undefined {
  if (hasBridge) return undefined;
  return translateMessage(
    snapShotMetaMessages,
    typeof window !== "undefined" && window.desktopBridge
      ? "unavailable.updateDesktop"
      : "unavailable.desktopOnly",
    undefined,
    locale,
  );
}

export function snapShotSoundPatch(sound: SnapShotSoundSelection): ClientSettingsPatch {
  return sound === "off"
    ? { snapShotPlaySound: false }
    : { snapShotPlaySound: true, snapShotSound: sound };
}

export function createRecordingRequestTracker() {
  let currentRequest: symbol | null = null;

  return {
    tryBegin() {
      if (currentRequest) return null;
      currentRequest = Symbol();
      return currentRequest;
    },
    clear() {
      currentRequest = null;
    },
    owns(request: symbol) {
      return currentRequest === request;
    },
  };
}
