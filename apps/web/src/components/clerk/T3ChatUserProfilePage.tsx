import { T3CHAT_PLAN_TUNNEL_LIMITS, type RelayT3ChatLink } from "@agentrouter/contracts/relay";
import { MessageSquareIcon } from "lucide-react";

import { useDomainI18n } from "~/i18n";
import { p2CloudGuestMessages } from "~/i18n/domains/p2_cloud_guest";
import { useManagedTunnelUsage } from "../../cloud/managedRelayState";
import { T3CHAT_SUBSCRIPTION_URL, TunnelUsageMeter } from "../cloud/TunnelUsage";
import { Button } from "../ui/button";
import {
  ClerkUserProfilePage,
  ClerkUserProfileRefreshButton,
  ClerkUserProfileRow,
} from "./ClerkUserProfilePage";
import { useT3ChatLink } from "./useT3ChatLink";

function PlanLabel({ link }: { readonly link: RelayT3ChatLink }) {
  const { t } = useDomainI18n(p2CloudGuestMessages);
  const upgradeLink = (
    <a
      className="underline"
      href={T3CHAT_SUBSCRIPTION_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t("t3Chat.upgradeLink")}
    </a>
  );
  switch (link.plan) {
    case "premier":
      return t("t3Chat.planPremier", { limit: T3CHAT_PLAN_TUNNEL_LIMITS.premier });
    case "pro":
      return (
        <>
          {t("t3Chat.planProPrefix", { limit: T3CHAT_PLAN_TUNNEL_LIMITS.pro })}
          {upgradeLink}
          {t("t3Chat.planProSuffix", { premierLimit: T3CHAT_PLAN_TUNNEL_LIMITS.premier })}
        </>
      );
    case "free":
      return (
        <>
          {upgradeLink}
          {t("t3Chat.planFreeSuffix")}
        </>
      );
  }
}

/** Links a T3 Chat account so paid subscribers get more tunnels. */
export function T3ChatUserProfilePage() {
  const { t } = useDomainI18n(p2CloudGuestMessages);
  const { linkState, pending, linkUrl, link: handleLink, unlink: handleUnlink } = useT3ChatLink();
  const usage = useManagedTunnelUsage();

  const data = linkState.data;
  const link = data?.link ?? null;

  return (
    <ClerkUserProfilePage
      title="T3 Chat"
      description={t("t3Chat.description", {
        pro: T3CHAT_PLAN_TUNNEL_LIMITS.pro,
        premier: T3CHAT_PLAN_TUNNEL_LIMITS.premier,
      })}
      action={
        <ClerkUserProfileRefreshButton
          disabled={pending !== null}
          isPending={linkState.isPending}
          onClick={usage.refresh}
        />
      }
    >
      {linkState.error ? (
        <div className="border-t py-3 text-xs" role="alert">
          <p className="font-medium text-destructive-foreground">{t("t3Chat.loadErrorTitle")}</p>
          <p className="mt-0.5 text-muted-foreground">{linkState.error}</p>
        </div>
      ) : data === null ? null : !data.available ? (
        <p className="border-t py-4 text-xs text-muted-foreground">{t("t3Chat.unsupported")}</p>
      ) : (
        <ul className="border-t">
          <ClerkUserProfileRow icon={<MessageSquareIcon className="size-4" />}>
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm leading-4.5 font-medium text-foreground">
                  {link ? link.email : t("t3Chat.notLinked")}
                </h3>
                <p className="mt-1 text-xs leading-4.5 text-muted-foreground">
                  {link ? (
                    <PlanLabel link={link} />
                  ) : linkUrl ? (
                    <>
                      {t("t3Chat.confirmOnPrefix")}
                      <a
                        className="underline"
                        href={linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        t3.chat
                      </a>
                      {t("t3Chat.confirmOnSuffix")}
                    </>
                  ) : (
                    t("t3Chat.confirmHint")
                  )}
                </p>
              </div>
              {link ? (
                <Button
                  size="sm"
                  variant="destructive-outline"
                  disabled={pending !== null}
                  onClick={() => void handleUnlink()}
                >
                  {pending === "unlink" ? t("t3Chat.unlinking") : t("t3Chat.unlink")}
                </Button>
              ) : (
                <Button size="sm" disabled={pending !== null} onClick={() => void handleLink()}>
                  {pending === "link" ? t("t3Chat.opening") : t("t3Chat.linkAction")}
                </Button>
              )}
            </div>
          </ClerkUserProfileRow>
          {usage.used !== null && usage.limit !== null ? (
            <li className="border-t py-4">
              <TunnelUsageMeter used={usage.used} limit={usage.limit} />
            </li>
          ) : null}
        </ul>
      )}
    </ClerkUserProfilePage>
  );
}
