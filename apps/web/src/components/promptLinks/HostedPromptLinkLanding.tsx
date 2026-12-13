import {
  type LinkedPrompt,
  parseNewThreadLink,
  parseThreadLinkPrompt,
  promptLinkAppPath,
  promptLinkDeepLink,
} from "@agentrouter/shared/promptLinks";
import { useLocation } from "@tanstack/react-router";
import * as Schema from "effect/Schema";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { AGENTROUTER_PROJECT_URL } from "~/branding";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import { useDomainI18n } from "~/i18n";
import { p2CloudGuestMessages } from "~/i18n/domains/p2_cloud_guest";
import { isHostedStaticApp } from "~/hostedPairing";
import { useEnvironments } from "~/state/environments";

import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { StandalonePage, StandalonePageHeader } from "../ui/standalone-page";

const OPENER_STORAGE_KEY = "t3code:prompt-link-opener";
const Opener = Schema.NullOr(Schema.Literals(["app", "browser"]));

interface LinkSummary {
  readonly title: string;
  readonly description: string;
  readonly prompt: LinkedPrompt | null;
  readonly details: ReadonlyArray<string>;
}

type CloudGuestTranslate = ReturnType<typeof useDomainI18n<typeof p2CloudGuestMessages>>["t"];

function summarize(
  appPath: string,
  t: CloudGuestTranslate,
): { ok: true; value: LinkSummary } | { ok: false; error: string } {
  const promptHeader = {
    title: t("promptLanding.openPromptTitle"),
    description: t("promptLanding.openPromptDescription"),
  };
  const url = new URL(appPath, window.location.origin);
  if (url.pathname !== "/new") {
    const prompt = parseThreadLinkPrompt(url.search);
    if (!prompt.ok) return prompt;
    return {
      ok: true,
      value:
        prompt.value === null
          ? {
              title: t("promptLanding.openThreadTitle"),
              description: t("promptLanding.openThreadDescription"),
              prompt: null,
              details: [],
            }
          : {
              ...promptHeader,
              prompt: prompt.value,
              details: [t("promptLanding.opensYourThread")],
            },
    };
  }
  const link = parseNewThreadLink(url.search);
  if (!link.ok) return link;
  if (link.value.kind === "pull-request") {
    const { owner, name, number } = link.value.pullRequest;
    return {
      ok: true,
      value: {
        ...promptHeader,
        prompt: link.value.prompt,
        details: [t("promptLanding.pullRequestDetail", { owner, name, number })],
      },
    };
  }
  const { repository, provider, model } = link.value;
  return {
    ok: true,
    value: {
      ...promptHeader,
      prompt: link.value.prompt,
      details: [
        repository
          ? t("promptLanding.repositoryDetail", { owner: repository.owner, name: repository.name })
          : t("promptLanding.noProject"),
        ...(provider
          ? [
              t("promptLanding.modelDetail", {
                model: model ? `${provider} ${model}` : provider,
              }),
            ]
          : []),
      ],
    },
  };
}

export function useHostedPromptLinkLanding(enabled: boolean): ReactNode | null {
  const href = useLocation({ select: (location) => location.href });
  const { environments, isReady } = useEnvironments();
  const [opener, setOpener] = useLocalStorage(OPENER_STORAGE_KEY, null, Opener);
  const [continuedHref, setContinuedHref] = useState<string | null>(null);
  const appPath =
    enabled && isHostedStaticApp()
      ? promptLinkAppPath(new URL(href, window.location.origin).href, window.location.origin)
      : null;
  if (appPath === null || continuedHref === href) return null;
  const canContinue = isReady && environments.length > 0;
  if (opener === "browser") {
    if (canContinue) return null;
    if (!isReady) return <></>;
  }
  return (
    <HostedPromptLinkLanding
      appPath={appPath}
      canContinue={canContinue}
      openInAppRemembered={opener === "app"}
      onChoose={(choice, remember) => {
        if (remember) setOpener(choice);
        if (choice === "browser") setContinuedHref(href);
      }}
    />
  );
}

function HostedPromptLinkLanding({
  appPath,
  canContinue,
  openInAppRemembered,
  onChoose,
}: {
  readonly appPath: string;
  readonly canContinue: boolean;
  readonly openInAppRemembered: boolean;
  readonly onChoose: (choice: "app" | "browser", remember: boolean) => void;
}) {
  const { t } = useDomainI18n(p2CloudGuestMessages);
  const summary = summarize(appPath, t);
  const [remember, setRemember] = useState(false);
  const deepLink = promptLinkDeepLink(appPath);
  const onPhone = /android|iphone|ipad/i.test(navigator.userAgent);
  const autoOpenedRef = useRef(false);

  // oxlint-disable-next-line agentrouter/no-unreasoned-state-sync -- redirects window.location to the app deep link once when the user chose to always open in the app
  useEffect(() => {
    if (!openInAppRemembered || !summary.ok || autoOpenedRef.current) return;
    autoOpenedRef.current = true;
    window.location.href = deepLink;
  }, [deepLink, openInAppRemembered, summary.ok]);

  if (!summary.ok) {
    return (
      <StandalonePage>
        <StandalonePageHeader
          title={t("promptLink.couldNotOpenTitle")}
          description={summary.error}
        />
      </StandalonePage>
    );
  }

  const { title, description, prompt, details } = summary.value;
  return (
    <StandalonePage>
      <StandalonePageHeader title={title} description={description} />
      {prompt !== null && prompt.hiddenCharacters > 0 ? (
        <Alert className="mt-5" variant="error">
          <AlertTitle>{t("promptLanding.hiddenCharsTitle")}</AlertTitle>
          <AlertDescription>
            {prompt.hiddenCharacters === 1
              ? t("promptLanding.hiddenCharsDescriptionOne")
              : t("promptLanding.hiddenCharsDescriptionMany", {
                  count: prompt.hiddenCharacters,
                })}
          </AlertDescription>
        </Alert>
      ) : null}
      {prompt !== null ? (
        <pre className="mt-5 max-h-72 overflow-auto rounded-lg border border-border bg-background p-3 text-sm whitespace-pre-wrap">
          {prompt.text}
        </pre>
      ) : null}
      {details.length > 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">{details.join(" · ")}</p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2">
        <Button render={<a href={deepLink} />} onClick={() => onChoose("app", remember)}>
          {onPhone ? t("promptLanding.openInApp") : t("promptLanding.openInDesktopApp")}
        </Button>
        {canContinue ? (
          <Button variant="outline" onClick={() => onChoose("browser", remember)}>
            {t("promptLanding.continueHere")}
          </Button>
        ) : null}
        <Button variant="ghost" render={<a href={AGENTROUTER_PROJECT_URL} />}>
          {t("promptLanding.agentrouterProject")}
        </Button>
      </div>
      <label className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Checkbox checked={remember} onCheckedChange={(checked) => setRemember(checked === true)} />
        {t("promptLanding.rememberChoice")}
      </label>
    </StandalonePage>
  );
}
