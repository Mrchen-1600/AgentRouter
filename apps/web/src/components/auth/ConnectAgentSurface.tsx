import {
  type AuthMcpApprovalDecision,
  type AuthMcpApprovalDetails,
  AuthMcpApprovalError,
  AuthMcpClientAccess,
  AuthMcpAuthorizationRequest,
  isRuntimeModeAbove,
  managedRuntimeModeCeilingMessage,
} from "@agentrouter/contracts";
import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { isLoopbackHost } from "@agentrouter/shared/preview";
import { EyeIcon, type LucideIcon } from "lucide-react";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { type ReactNode, useEffect, useState } from "react";

import { PrimaryEnvironmentHttpClient } from "~/environments/primary/httpClient";
import { translateServerText, useDomainI18n } from "~/i18n";
import { onboardingMessages } from "~/i18n/domains/onboarding";
import { runPrimaryHttp } from "~/lib/runtime";
import { cn } from "~/lib/utils";
import { resolveMcpAccess } from "./ConnectAgentSurface.logic";
import { runtimeModeConfig } from "../chat/runtimeModeConfig";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { RadioGroup } from "../ui/radio-group";
import { Spinner } from "../ui/spinner";
import { StandalonePage, StandalonePageHeader } from "../ui/standalone-page";

export const accessConfig: Record<
  AuthMcpClientAccess,
  { readonly label: string; readonly description: string; readonly icon: LucideIcon }
> = {
  "read-only": {
    label: "Read only",
    description: "Read projects and threads. Cannot start, message or change anything.",
    icon: EyeIcon,
  },
  ...runtimeModeConfig,
};

const ACCESS_MESSAGE_KEYS: Record<
  AuthMcpClientAccess,
  {
    readonly label: keyof typeof onboardingMessages;
    readonly description: keyof typeof onboardingMessages;
  }
> = {
  "read-only": {
    label: "connectAgent.access.readOnly.label",
    description: "connectAgent.access.readOnly.description",
  },
  "approval-required": {
    label: "connectAgent.access.approvalRequired.label",
    description: "connectAgent.access.approvalRequired.description",
  },
  "auto-accept-edits": {
    label: "connectAgent.access.autoAcceptEdits.label",
    description: "connectAgent.access.autoAcceptEdits.description",
  },
  auto: {
    label: "connectAgent.access.auto.label",
    description: "connectAgent.access.auto.description",
  },
  "full-access": {
    label: "connectAgent.access.fullAccess.label",
    description: "connectAgent.access.fullAccess.description",
  },
};

function redirectsToThisComputer(redirectHost: string): boolean {
  return isLoopbackHost(new URL(`http://${redirectHost}`).hostname);
}

type Loaded =
  | { readonly status: "loading" }
  | { readonly status: "invalid"; readonly message: string | null }
  | { readonly status: "ready"; readonly details: AuthMcpApprovalDetails };

const isApprovalError = Schema.is(AuthMcpApprovalError);

type Answer<A> =
  | { readonly kind: "ok"; readonly value: A }
  | { readonly kind: "redirect"; readonly url: string }
  | { readonly kind: "error"; readonly message: string | null };

function runApproval<A>(
  call: (
    client: Context.Service.Shape<typeof PrimaryEnvironmentHttpClient>,
  ) => Effect.Effect<A | { readonly redirectTo: string }, unknown>,
): Promise<Answer<A>> {
  return runPrimaryHttp(
    PrimaryEnvironmentHttpClient.pipe(
      Effect.flatMap(call),
      Effect.map((value): Answer<A> =>
        typeof value === "object" && value !== null && "redirectTo" in value
          ? { kind: "redirect", url: value.redirectTo }
          : { kind: "ok", value: value as A },
      ),
      Effect.catch((error) =>
        Effect.succeed<Answer<A>>({
          kind: "error",
          message: isApprovalError(error) ? error.message : null,
        }),
      ),
    ),
  ).catch((): Answer<A> => ({ kind: "error", message: null }));
}

const decodeAuthorizationRequest = Schema.decodeSync(AuthMcpAuthorizationRequest);

function readAuthorizationRequest(): AuthMcpAuthorizationRequest {
  return decodeAuthorizationRequest(Object.fromEntries(new URL(window.location.href).searchParams));
}

/** Sessions can grant only scopes they hold. */
function oneClickApproves(details: AuthMcpApprovalDetails, access: AuthMcpClientAccess) {
  return details.csrfToken !== undefined && (details.oneClickAccess ?? []).includes(access);
}

type SubmitError =
  | { readonly kind: "raw"; readonly message: string }
  | { readonly kind: "unreachable" }
  | { readonly kind: "signInFailed" }
  | null;

export function ConnectAgentSurface() {
  const { locale, t } = useDomainI18n(onboardingMessages);
  const [authorization] = useState(readAuthorizationRequest);
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  const [requestedAccess, setAccess] = useState<AuthMcpClientAccess>("auto");
  const access = resolveMcpAccess(
    requestedAccess,
    loaded.status === "ready" ? loaded.details.runtimeModeCeiling : undefined,
  );
  const [pairingCode, setPairingCode] = useState("");
  const [submitError, setSubmitError] = useState<SubmitError>(null);
  const [pending, setPending] = useState<"approve" | "deny" | null>(null);

  const errorMessage =
    submitError === null
      ? ""
      : submitError.kind === "unreachable"
        ? t("connectAgent.unreachable")
        : submitError.kind === "signInFailed"
          ? t("connectAgent.signInFailed")
          : translateServerText(submitError.message, locale);

  // oxlint-disable-next-line agentrouter/no-unreasoned-state-sync -- fetches the MCP OAuth approval and redirects the window or stores details, ignoring stale answers
  useEffect(() => {
    let cancelled = false;
    void runApproval((client) => client.mcpOAuth.approval({ payload: authorization })).then(
      (answer) => {
        if (cancelled) return;
        if (answer.kind === "redirect") {
          window.location.replace(answer.url);
          return;
        }
        setLoaded(
          answer.kind === "error"
            ? { status: "invalid", message: answer.message }
            : { status: "ready", details: answer.value },
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [authorization]);

  const decide = async (choice: "approve" | "deny") => {
    if (loaded.status !== "ready") return;
    setPending(choice);
    setSubmitError(null);
    const { csrfToken } = loaded.details;
    const decision: AuthMcpApprovalDecision =
      choice === "deny"
        ? { _tag: "deny" }
        : csrfToken !== undefined && oneClickApproves(loaded.details, access)
          ? { _tag: "browser-session", access, csrfToken }
          : { _tag: "pairing-code", access, code: pairingCode.trim() };
    const answer = await runApproval((client) =>
      client.mcpOAuth.decision({ payload: { authorization, decision } }),
    );
    if (answer.kind === "redirect") {
      window.location.replace(answer.url);
      return;
    }
    setPending(null);
    setSubmitError(
      answer.kind === "error"
        ? answer.message !== null
          ? { kind: "raw", message: answer.message }
          : { kind: "unreachable" }
        : { kind: "signInFailed" },
    );
  };

  if (loaded.status === "loading") {
    return (
      <StandalonePage>
        <ConnectAgentHeading
          title={t("connectAgent.checkingTitle")}
          description={t("connectAgent.checkingDescription")}
        />
        <Spinner className="mt-6" size="lg" tone="muted" />
      </StandalonePage>
    );
  }

  if (loaded.status === "invalid") {
    return (
      <StandalonePage>
        <ConnectAgentHeading
          title={t("connectAgent.invalidTitle")}
          description={
            loaded.message !== null
              ? translateServerText(loaded.message, locale)
              : t("connectAgent.unreachable")
          }
        />
        <p className="mt-4 text-sm text-muted-foreground">{t("connectAgent.invalidHint")}</p>
      </StandalonePage>
    );
  }

  const { details } = loaded;
  const oneClick = oneClickApproves(details, access);
  const canApprove = pending === null && (oneClick || pairingCode.trim().length > 0);

  return (
    <StandalonePage>
      <ConnectAgentHeading
        title={t("connectAgent.connectTitle", { clientName: details.clientName })}
        description={
          <>
            {t("connectAgent.descriptionPrefix")}
            <span className="font-medium text-foreground">{details.environmentHost}</span>
            {t("connectAgent.descriptionSuffix")}
          </>
        }
      />
      <p className="mt-2 text-xs text-muted-foreground">
        {redirectsToThisComputer(details.redirectHost) ? (
          t("connectAgent.redirectLocalNotice", { redirectHost: details.redirectHost })
        ) : (
          <>
            {t("connectAgent.redirectRemotePrefix")}
            <span className="font-medium text-foreground">{details.redirectHost}</span>
            {t("connectAgent.redirectRemoteSuffix")}
          </>
        )}
      </p>

      <form
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (canApprove) void decide("approve");
        }}
      >
        <div className="space-y-2">
          <span id="connect-agent-access-label" className="text-sm font-medium">
            {t("connectAgent.accessLabel")}
          </span>
          <RadioGroup
            aria-labelledby="connect-agent-access-label"
            value={access}
            onValueChange={(value) => setAccess(value as AuthMcpClientAccess)}
          >
            {AuthMcpClientAccess.literals.map((option) => (
              <AccessOption
                key={option}
                access={option}
                selected={option === access}
                managedReason={ceilingReason(details, option)}
              />
            ))}
          </RadioGroup>
          <p className="text-xs text-muted-foreground">{t("connectAgent.accessHint")}</p>
        </div>

        {oneClick ? null : (
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="connect-agent-pairing-code">
              {t("connectAgent.pairingCodeLabel")}
            </label>
            <Input
              id="connect-agent-pairing-code"
              autoCapitalize="none"
              autoComplete="one-time-code"
              autoCorrect="off"
              disabled={pending !== null}
              nativeInput
              onChange={(event) => setPairingCode(event.currentTarget.value)}
              placeholder={t("connectAgent.pairingCodePlaceholder")}
              spellCheck={false}
              value={pairingCode}
            />
            <p className="text-xs text-muted-foreground">
              {t("connectAgent.pairingCodeHelpPrefix")}
              <code>t3 auth pairing create</code>
              {t("connectAgent.pairingCodeHelpSuffix")}
            </p>
          </div>
        )}

        {errorMessage ? (
          <Alert variant="error">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button disabled={!canApprove} type="submit">
            {pending === "approve" ? t("connectAgent.approving") : t("connectAgent.approve")}
          </Button>
          <Button
            disabled={pending !== null}
            onClick={() => void decide("deny")}
            type="button"
            variant="outline"
          >
            {pending === "deny" ? t("connectAgent.denying") : t("connectAgent.deny")}
          </Button>
        </div>
      </form>
    </StandalonePage>
  );
}

function ConnectAgentHeading({
  title,
  description,
}: {
  readonly title: string;
  readonly description: ReactNode;
}) {
  const { t } = useDomainI18n(onboardingMessages);
  return (
    <StandalonePageHeader
      context={t("connectAgent.context")}
      title={title}
      description={description}
    />
  );
}

/** Why a managed policy keeps `access` from being granted, or undefined when it may be. */
function ceilingReason(details: AuthMcpApprovalDetails, access: AuthMcpClientAccess) {
  const ceiling = details.runtimeModeCeiling;
  return ceiling === undefined ||
    access === "read-only" ||
    !isRuntimeModeAbove(access, ceiling.maxRuntimeMode)
    ? undefined
    : managedRuntimeModeCeilingMessage(ceiling.organization, ceiling.maxRuntimeMode);
}

function AccessOption({
  access,
  selected,
  managedReason,
}: {
  readonly access: AuthMcpClientAccess;
  readonly selected: boolean;
  readonly managedReason: string | undefined;
}) {
  const { locale, t } = useDomainI18n(onboardingMessages);
  const { icon: Icon } = accessConfig[access];
  const keys = ACCESS_MESSAGE_KEYS[access];
  return (
    <RadioPrimitive.Root
      value={access}
      disabled={managedReason !== undefined}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-left outline-none transition-[background-color,border-color,box-shadow]",
        "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-background ring-2 ring-inset ring-primary/25 dark:border-transparent dark:bg-primary/10 dark:ring-1 dark:ring-primary/30"
          : "border-border bg-background hover:bg-muted/50 dark:border-transparent dark:bg-white/[0.035] dark:hover:bg-accent",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-4 shrink-0",
          selected ? "text-primary" : "text-muted-foreground",
        )}
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{t(keys.label)}</span>
        <span className="block text-xs text-muted-foreground">
          {managedReason !== undefined
            ? translateServerText(managedReason, locale)
            : t(keys.description)}
        </span>
      </span>
    </RadioPrimitive.Root>
  );
}
