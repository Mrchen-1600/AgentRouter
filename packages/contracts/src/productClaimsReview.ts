import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const NonBlank = Schema.String.check(Schema.isPattern(/\S/));
const Claim = Schema.Struct({
  id: NonBlank.check(Schema.isMaxLength(200)),
  decision: Schema.Literals(["approve", "revise", "hold"]),
  proposed_copy: NonBlank.check(Schema.isMaxLength(4000)),
  evidence: Schema.NonEmptyArray(
    Schema.Struct({
      source_id: NonBlank.check(Schema.isMaxLength(200)),
      quote: NonBlank.check(Schema.isMaxLength(4000)),
    }),
  ).check(Schema.isMaxLength(50)),
  operator_question: Schema.NullOr(NonBlank.check(Schema.isMaxLength(4000))),
});
export const ProductClaimsReviewReport = Schema.Struct({
  sku: NonBlank,
  revision: NonBlank,
  claims: Schema.NonEmptyArray(Claim).check(Schema.isMaxLength(50)),
});

const decodeReport = Schema.decodeUnknownOption(Schema.fromJsonString(ProductClaimsReviewReport), {
  onExcessProperty: "error",
});

export function parseProductClaimsReview(contents: string) {
  const report = Option.getOrNull(decodeReport(contents));
  if (report === null) return null;
  const claimIds = new Set<string>();
  for (const claim of report.claims) {
    if (
      claimIds.has(claim.id) ||
      (claim.decision === "hold"
        ? !claim.operator_question?.includes("?")
        : claim.operator_question !== null)
    ) {
      return null;
    }
    claimIds.add(claim.id);
  }
  return report;
}

export const PRODUCT_CLAIMS_REVIEW_PROMPT = `Review product listing claims using BRIEF.md and SOURCES.md in this workspace. Use only the supplied records, and check SKU, revision, and applicability. Write review.json using the format in BRIEF.md. Quote the source verbatim and cite both sides of any unresolved conflict. Keep disputed details out of the proposed copy and ask the operator how to resolve each conflict. Submit review.json as the deliverable with template product_claims_review. Do not publish the listing.`;
