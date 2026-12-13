import { Alert, AlertDescription } from "../ui/alert";
import type { AuthSessionState } from "@agentrouter/contracts";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import React, { startTransition, useEffect, useEffectEvent, useRef, useState } from "react";

import { connectPairing } from "../../connection/onboarding";
import {
  peekPairingTokenFromUrl,
  stripPairingTokenFromUrl,
  submitServerAuthCredential,
} from "../../environments/primary";
import { readHostedPairingRequest } from "../../hostedPairing";
import { translateServerText, useDomainI18n } from "../../i18n";
import { onboardingMessages } from "../../i18n/domains/onboarding";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { StandalonePage, StandalonePageHeader } from "../ui/standalone-page";
import { useAtomCommand } from "../../state/use-atom-command";

export function PairingPendingSurface() {
  const { t } = useDomainI18n(onboardingMessages);

  return (
    <StandalonePage>
      <StandalonePageHeader
        title={t("pairing.pendingTitle")}
        description={t("pairing.pendingDescription")}
      />
    </StandalonePage>
  );
}

type PairingErrorState =
  | { readonly kind: "raw"; readonly text: string }
  | { readonly kind: "authFailed" }
  | null;

export function PairingRouteSurface({
  auth,
  initialErrorMessage,
  onAuthenticated,
}: {
  auth: AuthSessionState["auth"];
  initialErrorMessage?: string;
  onAuthenticated: () => void;
}) {
  const { locale, t } = useDomainI18n(onboardingMessages);
  const [autoPairToken] = useState(peekPairingTokenFromUrl);
  const [credential, setCredential] = useState(autoPairToken ?? "");
  const [errorState, setErrorState] = useState<PairingErrorState>(
    initialErrorMessage ? { kind: "raw", text: initialErrorMessage } : null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const autoSubmitAttemptedRef = useRef(false);

  const errorMessage =
    errorState === null
      ? ""
      : errorState.kind === "authFailed"
        ? t("pairing.authFailed")
        : translateServerText(errorState.text, locale);

  const submitCredential = async (nextCredential: string) => {
    setIsSubmitting(true);
    setErrorState(null);

    const submitError = await submitServerAuthCredential(nextCredential).then(
      () => null,
      (error): PairingErrorState => {
        const raw = extractErrorMessage(error);
        return raw ? { kind: "raw", text: raw } : { kind: "authFailed" };
      },
    );

    setIsSubmitting(false);

    if (submitError) {
      setErrorState(submitError);
      return;
    }

    startTransition(() => {
      onAuthenticated();
    });
  };

  const handleSubmit = async (event?: React.SubmitEvent<HTMLFormElement>) => {
    event?.preventDefault();
    await submitCredential(credential);
  };

  const autoSubmit = useEffectEvent((token: string) => {
    void submitCredential(token);
  });

  // oxlint-disable-next-line agentrouter/no-unreasoned-state-sync -- strips the pairing token from the URL and submits it once when the route carries one
  useEffect(() => {
    if (!autoPairToken || autoSubmitAttemptedRef.current) {
      return;
    }

    autoSubmitAttemptedRef.current = true;
    stripPairingTokenFromUrl();
    autoSubmit(autoPairToken);
  }, [autoPairToken]);

  return (
    <StandalonePage>
      <StandalonePageHeader
        title={t("pairing.title")}
        description={t(describeAuthGateKey(auth.bootstrapMethods))}
      />

      <form className="mt-6 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="pairing-token">
            {t("pairing.tokenLabel")}
          </label>
          <Input
            id="pairing-token"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            disabled={isSubmitting}
            nativeInput
            onChange={(event) => setCredential(event.currentTarget.value)}
            placeholder={t("pairing.tokenPlaceholder")}
            spellCheck={false}
            value={credential}
          />
        </div>

        {errorMessage ? (
          <Alert variant="error">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button disabled={isSubmitting} size="sm" type="submit">
            {isSubmitting ? t("pairing.submitting") : t("action.continue")}
          </Button>
          <Button
            disabled={isSubmitting}
            onClick={() => window.location.reload()}
            size="sm"
            variant="outline"
          >
            {t("action.reloadApp")}
          </Button>
        </div>
      </form>

      <div className="mt-6 rounded-lg border border-border/70 bg-background/55 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
        {t(describeSupportedMethodsKey(auth.bootstrapMethods))}
      </div>
    </StandalonePage>
  );
}

type HostedPairingMessage =
  | { readonly kind: "connecting" }
  | { readonly kind: "missing" }
  | { readonly kind: "alreadySubmitted" }
  | { readonly kind: "saved"; readonly label: string | undefined }
  | { readonly kind: "error"; readonly error: string | null };

export function HostedPairingRouteSurface() {
  const { locale, t } = useDomainI18n(onboardingMessages);
  const connectPairingEnvironment = useAtomCommand(connectPairing, {
    reportFailure: false,
  });
  const [request] = useState(readHostedPairingRequest);
  const [status, setStatus] = useState<"pairing" | "paired" | "error">(
    request ? "pairing" : "error",
  );
  const [hostedMessage, setHostedMessage] = useState<HostedPairingMessage>(
    request ? { kind: "connecting" } : { kind: "missing" },
  );
  const [canRetry, setCanRetry] = useState(false);
  const submitAttemptedRef = useRef(false);
  const tokenSubmittedRef = useRef(false);

  const message =
    hostedMessage.kind === "connecting"
      ? t("pairing.hostedConnecting")
      : hostedMessage.kind === "missing"
        ? t("pairing.hostedMissing")
        : hostedMessage.kind === "alreadySubmitted"
          ? t("pairing.hostedAlreadySubmitted")
          : hostedMessage.kind === "saved"
            ? t("pairing.hostedSaved", {
                label: hostedMessage.label || t("pairing.hostedDefaultEnv"),
              })
            : t("pairing.hostedRetryHint", {
                error: hostedMessage.error
                  ? translateServerText(hostedMessage.error, locale)
                  : t("pairing.authFailed"),
              });

  const submitHostedPairingRequest = async () => {
    if (!request) {
      setStatus("error");
      setHostedMessage({ kind: "missing" });
      setCanRetry(false);
      return;
    }

    if (tokenSubmittedRef.current) {
      setStatus("error");
      setHostedMessage({ kind: "alreadySubmitted" });
      setCanRetry(false);
      return;
    }

    setStatus("pairing");
    setHostedMessage({ kind: "connecting" });
    setCanRetry(false);
    tokenSubmittedRef.current = true;

    const result = await connectPairingEnvironment({
      host: request.host,
      pairingCode: request.token,
    });
    if (result._tag === "Success") {
      setStatus("paired");
      setHostedMessage({ kind: "saved", label: request.label });
      return;
    }

    tokenSubmittedRef.current = false;
    setStatus("error");
    setCanRetry(true);
    setHostedMessage({
      kind: "error",
      error: extractErrorMessage(squashAtomCommandFailure(result)),
    });
  };

  const submitOnMount = useEffectEvent(() => {
    void submitHostedPairingRequest();
  });

  // oxlint-disable-next-line agentrouter/no-unreasoned-state-sync -- strips the pairing token from the URL and submits the hosted pairing request once on mount
  useEffect(() => {
    if (submitAttemptedRef.current) {
      return;
    }
    submitAttemptedRef.current = true;

    stripPairingTokenFromUrl();
    submitOnMount();
  }, []);

  return (
    <StandalonePage>
      <StandalonePageHeader
        title={
          status === "paired"
            ? t("pairing.hostedTitlePaired")
            : status === "error"
              ? t("pairing.hostedTitleFailed")
              : t("pairing.hostedTitlePairing")
        }
        description={message}
      />

      {request ? (
        <div className="mt-5 rounded-lg border border-border/70 bg-background/55 px-3 py-3 text-xs leading-relaxed text-muted-foreground">
          {t("pairing.hostedHostPrefix")}
          <span className="font-mono text-foreground/80">{request.host}</span>
        </div>
      ) : null}

      {status === "error" ? (
        <Alert variant="error" className="mt-5">
          <AlertDescription>{t("pairing.hostedErrorHelp")}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        {status === "pairing" ? (
          <Button disabled size="sm">
            {t("pairing.submitting")}
          </Button>
        ) : canRetry ? (
          <Button size="sm" onClick={() => void submitHostedPairingRequest()}>
            {t("action.tryAgain")}
          </Button>
        ) : null}
        {status === "paired" ? (
          <Button size="sm" variant="outline" onClick={() => (window.location.href = "/")}>
            {t("pairing.openApp")}
          </Button>
        ) : null}
      </div>
    </StandalonePage>
  );
}

function extractErrorMessage(error: unknown): string | null {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }

  return null;
}

function describeAuthGateKey(bootstrapMethods: ReadonlyArray<string>) {
  if (bootstrapMethods.includes("desktop-bootstrap")) {
    return "pairing.gateDesktop" as const;
  }

  return "pairing.gateToken" as const;
}

function describeSupportedMethodsKey(bootstrapMethods: ReadonlyArray<string>) {
  if (
    bootstrapMethods.includes("desktop-bootstrap") &&
    bootstrapMethods.includes("one-time-token")
  ) {
    return "pairing.methodsBoth" as const;
  }

  if (bootstrapMethods.includes("desktop-bootstrap")) {
    return "pairing.methodsDesktop" as const;
  }

  return "pairing.methodsToken" as const;
}
