import { MICROPHONE_PERMISSION_ERROR } from "@agentrouter/client-runtime/voice-input";
import { useNavigate } from "@tanstack/react-router";
import { RotateCcwIcon, SettingsIcon, XIcon } from "lucide-react";

import { Button } from "../ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";
import { VoiceInputPill } from "./VoiceInputPill";
import { useDomainI18n } from "../../i18n";
import { p2ChatExt1Messages } from "../../i18n/domains/p2_chat_ext_1";

type VoiceErrorKey = keyof typeof p2ChatExt1Messages;

const VOICE_ERROR_LABEL_KEYS: Record<string, VoiceErrorKey> = {
  [MICROPHONE_PERMISSION_ERROR]: "voiceError.microphoneAccessNeeded",
  "Microphone access is required for voice input.": "voiceError.microphoneAccessNeeded",
  "This draft is no longer available.": "voiceError.draftUnavailable",
  "Another voice recording is already active.": "voiceError.anotherRecordingActive",
  "Voice transcription is not available.": "voiceError.voiceInputUnavailable",
  "Voice transcription is still finishing. Try again shortly.": "voiceError.transcriptionStillBusy",
  "Voice transcription is not available for this language.": "voiceError.languageUnsupported",
  "Could not prepare voice transcription.": "voiceError.couldNotPrepareDictation",
  "Could not start voice recording.": "voiceError.couldNotStartRecording",
  "Voice recording was interrupted.": "voiceError.recordingInterrupted",
  "Could not finish voice recording.": "voiceError.couldNotFinishRecording",
  "Could not transcribe this recording.": "voiceError.transcriptionFailed",
  "Voice transcription on this environment failed.": "voiceError.transcriptionFailed",
  "The draft changed while voice input was running. The transcript was not added.":
    "voiceError.draftChanged",
  "No speech was detected.": "voiceError.noSpeechDetected",
  "Microphone processing failed.": "voiceError.microphoneProcessingFailed",
  "The microphone disconnected.": "voiceError.microphoneDisconnected",
};

export function VoiceInputErrorPill(props: {
  error: string | null;
  errorAction: "retry" | "settings" | null;
  disabled?: boolean;
  cancelShortcutLabel?: string | null;
  onRetry(): void;
  onDismiss(): void;
}) {
  const { t } = useDomainI18n(p2ChatExt1Messages);
  const navigate = useNavigate();
  const openSettings = props.errorAction === "settings";
  const actionLabel = openSettings
    ? t("voiceError.openVoiceSettings")
    : props.error === "Could not transcribe this recording." ||
        props.error === "Voice transcription on this environment failed."
      ? t("voiceError.retryTranscription")
      : t("voiceError.recordAgain");
  const labelKey = (props.error && VOICE_ERROR_LABEL_KEYS[props.error]) || "voiceError.failed";
  const errorLabel = t(labelKey);
  const fallbackError = t("voiceError.failed");
  const dismissLabel = t("voiceError.dismissError");
  return (
    <VoiceInputPill>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              size="icon-sm-pill"
              variant="ghost"
              aria-label={dismissLabel}
              onPointerDown={(event) => event.preventDefault()}
              onClick={props.onDismiss}
            >
              <XIcon />
            </Button>
          }
        />
        <TooltipPopup side="top">
          {dismissLabel}
          {props.cancelShortcutLabel ? ` (${props.cancelShortcutLabel})` : ""}
        </TooltipPopup>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              role="status"
              aria-label={props.error ?? fallbackError}
              className="min-w-0 flex-1 truncate text-sm text-destructive"
            />
          }
        >
          {errorLabel}
        </TooltipTrigger>
        <TooltipPopup side="top">{props.error ?? fallbackError}</TooltipPopup>
      </Tooltip>
      {props.errorAction ? (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="icon-sm-pill"
                variant="ghost"
                aria-label={actionLabel}
                disabled={props.disabled}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => {
                  if (openSettings) {
                    props.onDismiss();
                    void navigate({ to: "/settings/voice" });
                  } else {
                    props.onRetry();
                  }
                }}
              >
                {openSettings ? <SettingsIcon /> : <RotateCcwIcon />}
              </Button>
            }
          />
          <TooltipPopup side="top">{actionLabel}</TooltipPopup>
        </Tooltip>
      ) : null}
    </VoiceInputPill>
  );
}
