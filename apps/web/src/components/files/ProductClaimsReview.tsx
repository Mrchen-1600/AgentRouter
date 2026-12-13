import { resolvePathLinkTarget } from "@agentrouter/shared/fileLinks";
import { workspaceRelativeFilePath } from "@agentrouter/shared/path";
import { parseProductClaimsReview, type ProductClaimsReviewReport } from "@agentrouter/contracts";
import { Badge } from "~/components/ui/badge";
import { useDomainI18n } from "~/i18n";
import { workspaceMessages } from "~/i18n/domains/workspace";

export function readProductClaimsReview(
  path: string | null,
  cwd: string,
  file: { readonly contents: string; readonly truncated: boolean } | null,
): typeof ProductClaimsReviewReport.Type | null {
  if (!path || !/(?:^|[/\\])review\.json$/.test(path) || !file || file.truncated) return null;
  if (workspaceRelativeFilePath(resolvePathLinkTarget(path, cwd), cwd) === null) return null;
  return parseProductClaimsReview(file.contents);
}

const decisions = {
  approve: { labelKey: "claims.decision.approve", variant: "success" },
  revise: { labelKey: "claims.decision.revise", variant: "info" },
  hold: { labelKey: "claims.decision.hold", variant: "warning" },
} as const;

export function ProductClaimsReview({ review }: { review: typeof ProductClaimsReviewReport.Type }) {
  const { t } = useDomainI18n(workspaceMessages);
  return (
    <section
      aria-label={t("claims.title")}
      className="min-h-0 flex-1 overflow-auto px-4 py-4 text-foreground"
    >
      <header className="mb-3">
        <h2 className="text-base font-semibold">{t("claims.title")}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          SKU <span className="font-mono">{review.sku}</span> ·{" "}
          {t("claims.revision", { revision: review.revision })}
        </p>
      </header>
      <div className="divide-y border-y">
        {review.claims.map((claim) => (
          <article
            key={claim.id}
            aria-label={t("claims.claimHeading", { id: claim.id })}
            className="space-y-2 py-3 wrap-anywhere"
          >
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold">
                {t("claims.claimHeading", { id: claim.id })}
              </h3>
              <Badge variant={decisions[claim.decision].variant}>
                {t(decisions[claim.decision].labelKey)}
              </Badge>
            </div>
            <div>
              <h4 className="text-2xs text-muted-foreground">
                {claim.decision === "hold" ? t("claims.fallbackCopy") : t("claims.proposedCopy")}
              </h4>
              <p className="text-sm font-medium whitespace-pre-wrap">{claim.proposed_copy}</p>
            </div>
            <div>
              <h4 className="text-2xs text-muted-foreground">{t("claims.citedEvidence")}</h4>
              <ul className="mt-1 space-y-1">
                {claim.evidence.map((entry, index) => (
                  // oxlint-disable-next-line react/no-array-index-key -- read-only source rows may repeat an identical citation and have no individual IDs.
                  <li key={index} className="border-l-2 border-border pl-2 text-xs leading-relaxed">
                    <code className="mr-2 text-2xs text-muted-foreground">{entry.source_id}</code>
                    <span className="whitespace-pre-wrap">{entry.quote}</span>
                  </li>
                ))}
              </ul>
            </div>
            {claim.operator_question && (
              <div className="rounded-md border border-warning/25 bg-warning-surface px-2.5 py-2">
                <h4 className="text-2xs font-medium text-warning-foreground">
                  {t("claims.operatorQuestion")}
                </h4>
                <p className="mt-0.5 text-xs leading-relaxed whitespace-pre-wrap">
                  {claim.operator_question}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
