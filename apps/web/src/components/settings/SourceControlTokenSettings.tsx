import { type EnvironmentId, type SettingsSecretValue } from "@agentrouter/contracts";
import { ExternalLinkIcon } from "lucide-react";
import { useState } from "react";

import { useEnvironmentSettings } from "../../hooks/useSettings";
import { useDomainI18n } from "../../i18n";
import { p2Settings4Messages } from "../../i18n/domains/p2_settings_4";
import {
  readHostCredentialSettings,
  type SourceControlDefinition,
  type SourceControlHostCredentials,
} from "@agentrouter/client-runtime/source-control-clients";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { Button, InlineButton } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { SecretInput } from "./SecretInput";

const hasToken = (token: SettingsSecretValue | undefined) =>
  token !== undefined && token.length > 0;

export function SourceControlTokenSettings({
  environmentId,
  definition,
  credentials,
  onSaved,
}: {
  readonly environmentId: EnvironmentId;
  readonly definition: SourceControlDefinition;
  readonly credentials: SourceControlHostCredentials;
  readonly onSaved: () => void;
}) {
  const { t } = useDomainI18n(p2Settings4Messages);
  const { tokens } = useEnvironmentSettings(environmentId, (settings) =>
    readHostCredentialSettings(settings, definition.kind),
  );
  const updateSettings = useAtomCommand(serverEnvironment.updateSettings, {
    label: t("scToken.saveCommandLabel", { label: definition.label }),
  });
  const defaultHost = definition.publicHost ?? "";
  const [host, setHost] = useState(defaultHost);
  const [pending, setPending] = useState<{
    readonly key: string;
    readonly draft: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const normalizedHost = host.trim().toLowerCase();
  const savedToken = tokens[normalizedHost];
  const isSaved = hasToken(savedToken);
  const savedHosts = Object.entries(tokens)
    .filter(([, value]) => hasToken(value))
    .map(([saved]) => saved);
  const sourceKey = JSON.stringify([normalizedHost, savedToken ?? ""]);
  const draft = pending?.key === sourceKey ? pending.draft : "";
  const submission = draft.trim();

  const save = async (target: string, token: SettingsSecretValue) => {
    setSaving(true);
    const result = await updateSettings({
      environmentId,
      // Send the whole map; other tokens' redaction markers preserve their values.
      input: {
        patch: {
          sourceControlHosts: { [definition.kind]: { tokens: { ...tokens, [target]: token } } },
        },
      },
    });
    setSaving(false);
    if (result._tag === "Success") {
      setPending(null);
      onSaved();
    }
  };

  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (normalizedHost && submission !== "") void save(normalizedHost, submission);
      }}
    >
      {/* Locked while saving: a successful save clears the draft, which would drop edits made mid-request. */}
      <fieldset disabled={saving} className="contents">
        <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {t("scToken.descriptionBeforeEnvVar")}
          <code className="rounded bg-muted px-1 py-px text-2xs">{credentials.tokenEnvVar}</code>
          {t("scToken.descriptionBetweenEnvAndCli")}
          <code className="rounded bg-muted px-1 py-px text-2xs">{credentials.cliName}</code>
          {t("scToken.descriptionAfterCli", {
            label: definition.label,
            cliLabel: credentials.cliLabel,
            tokenAccess: credentials.tokenAccess,
          })}
          {normalizedHost || defaultHost ? (
            <InlineButton
              render={
                <a
                  href={credentials.newTokenUrl(normalizedHost || defaultHost)}
                  target="_blank"
                  rel="noreferrer noopener"
                />
              }
            >
              {t("scToken.createToken")}
              <ExternalLinkIcon aria-hidden className="size-3" />
            </InlineButton>
          ) : null}
        </p>
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <div className="grid gap-1.5">
            <Label htmlFor={`${definition.kind}-token-host-${environmentId}`}>
              {t("scToken.hostLabel")}
            </Label>
            <Input
              id={`${definition.kind}-token-host-${environmentId}`}
              autoComplete="off"
              size="sm"
              placeholder={defaultHost}
              value={host}
              onChange={(event) => setHost(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${definition.kind}-token-${environmentId}`}>
              {t("scToken.tokenLabel")}
            </Label>
            <SecretInput
              id={`${definition.kind}-token-${environmentId}`}
              size="sm"
              aria-label={t("scToken.tokenAriaLabel", { label: definition.label })}
              configured={isSaved}
              value={draft}
              onChange={(event) => setPending({ key: sourceKey, draft: event.target.value })}
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {savedHosts.length === 0
              ? t("scToken.noTokenSaved", {
                  tokenEnvVar: credentials.tokenEnvVar,
                  cliName: credentials.cliName,
                })
              : t("scToken.savedForHosts", { hosts: savedHosts.join(", ") })}
          </p>
          <div className="flex shrink-0 gap-2">
            {isSaved ? (
              <Button
                size="xs"
                variant="outline"
                disabled={saving}
                onClick={() => void save(normalizedHost, "")}
              >
                {t("common.remove")}
              </Button>
            ) : null}
            <Button
              type="submit"
              size="xs"
              disabled={!normalizedHost || submission === "" || saving}
            >
              {t("common.save")}
            </Button>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
