import { Link } from "@tanstack/react-router";
import { type ReactNode } from "react";

import { APP_DISPLAY_NAME, AGENTROUTER_PROJECT_URL } from "~/branding";
import { isElectron } from "../env";
import { useDomainI18n } from "../i18n";
import { onboardingMessages } from "../i18n/domains/onboarding";
import { isLocalEnvironmentDisabled } from "../localEnvironment";
import { InstallAgentRouterCommands } from "./InstallAgentRouterCommands";
import { Button } from "./ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "./ui/empty";
import { SidebarInset } from "./ui/sidebar";
import { WorkspacePageHeader } from "./WorkspacePageHeader";

/** Home screen for the hosted app before any computer is added. */
export function HostedEmptyState() {
  const { t } = useDomainI18n(onboardingMessages);
  const localEnvironmentOff = isLocalEnvironmentDisabled();

  return (
    <SidebarInset className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background">
        <WorkspacePageHeader electron={isElectron} className="border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground md:text-muted-foreground/60">
              {APP_DISPLAY_NAME}
            </span>
          </div>
        </WorkspacePageHeader>

        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyTitle>
              {localEnvironmentOff
                ? t("hostedEmpty.localOffTitle")
                : t("hostedEmpty.noComputerTitle")}
            </EmptyTitle>
            <EmptyDescription>
              {localEnvironmentOff
                ? t("hostedEmpty.localOffDescription")
                : t("hostedEmpty.pairingDescription")}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {localEnvironmentOff ? (
              <Button render={<Link to="/settings/connections" />} size="sm">
                {t("hostedEmpty.openEnvironments")}
              </Button>
            ) : (
              <ol className="w-full space-y-4 text-left">
                <PairingSteps />
              </ol>
            )}
          </EmptyContent>
        </Empty>
      </div>
    </SidebarInset>
  );
}

function PairingSteps() {
  const { t } = useDomainI18n(onboardingMessages);
  return (
    <>
      <SetupStep number={1}>
        <RunOnComputer command="agentrouter pair" />
      </SetupStep>
      <SetupStep number={2}>
        <Button render={<Link to="/settings/connections" />} size="sm">
          {t("hostedEmpty.addPairingLink")}
        </Button>
      </SetupStep>
    </>
  );
}

function SetupStep({
  number,
  children,
}: {
  readonly number: number;
  readonly children: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span className="w-2 shrink-0 pt-1 text-muted-foreground">{number}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

function RunOnComputer({ command }: { readonly command: string }) {
  const { t } = useDomainI18n(onboardingMessages);
  return (
    <>
      <p>{t("hostedEmpty.runOnComputer")}</p>
      <InstallAgentRouterCommands command={command} className="mt-2" />
      <a
        className="mt-2 inline-block text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
        href={AGENTROUTER_PROJECT_URL}
        target="_blank"
        rel="noreferrer noopener"
      >
        {t("hostedEmpty.githubLink")}
      </a>
    </>
  );
}
