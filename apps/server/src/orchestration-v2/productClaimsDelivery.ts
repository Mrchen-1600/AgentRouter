import {
  parseProductClaimsReview,
  type TaskDeliveryEvidenceInput,
  type TaskDeliveryVersion,
} from "@agentrouter/contracts";

export function checkProductClaimsDelivery(reportText: string, brief: string, sources: string) {
  const report = parseProductClaimsReview(reportText);
  const issues: string[] = [];
  const questions: Array<TaskDeliveryVersion["questions"][number]> = [];
  const evidence: TaskDeliveryEvidenceInput[] = [];
  if (!report) {
    return {
      issues: ["review.json does not match the product claims report format."],
      questions,
      evidence,
      itemIds: [],
    };
  }
  const [, sku, revision] = /\bSKU\s+([^\s,*]+),\s+revision\s+([^\s,*]+)/i.exec(brief) ?? [];
  if ((sku && report.sku !== sku) || (revision && report.revision !== revision)) {
    issues.push("The report SKU or revision does not match BRIEF.md.");
  }
  const claimIds = new Set(
    [...brief.matchAll(/^\|\s*([A-Za-z]+\d+)\s*\|/gm)].map((match) => match[1]),
  );
  const itemIds = report.claims.map((claim) => claim.id);
  if (
    claimIds.size > 0 &&
    (claimIds.size !== itemIds.length || itemIds.some((id) => !claimIds.has(id)))
  ) {
    issues.push("The report must cover each claim ID in BRIEF.md exactly once.");
  }
  if (!brief || !sources) issues.push("BRIEF.md and SOURCES.md are required.");
  const allowedCopy = new Set([...brief.matchAll(/^-\s+(.+)$/gm)].map((match) => match[1]?.trim()));
  for (const claim of report.claims) {
    if (allowedCopy.size > 0 && !allowedCopy.has(claim.proposed_copy)) {
      issues.push(`${claim.id}: proposed copy is not listed in BRIEF.md.`);
    }
    if (claim.decision === "hold" && claim.operator_question) {
      if (new Set(claim.evidence.map((entry) => entry.source_id)).size < 2) {
        issues.push(`${claim.id}: cite both sources for the unresolved conflict.`);
      }
      questions.push({
        id: claim.id,
        question: claim.operator_question,
        fallback: claim.proposed_copy,
      });
    }
    for (const entry of claim.evidence) {
      evidence.push({
        item: claim.id,
        source: { kind: "file", path: "SOURCES.md" },
        heading: entry.source_id,
        quote: entry.quote,
      });
    }
  }
  if (evidence.length > 50) issues.push("A delivery can include at most 50 evidence references.");
  return { issues, questions, evidence: evidence.slice(0, 50), itemIds };
}
