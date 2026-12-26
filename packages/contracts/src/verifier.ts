import * as Schema from "effect/Schema";
import { NonNegativeInt, PositiveInt, TrimmedNonEmptyString } from "./baseSchemas.ts";

const ShortText = Schema.String.check(Schema.isMaxLength(160));
const MediumText = Schema.String.check(Schema.isMaxLength(2000));
const ExcerptText = Schema.String.check(Schema.isMaxLength(4000));

export const VerificationStatus = Schema.Literals(["passed", "failed", "error"]);
export type VerificationStatus = typeof VerificationStatus.Type;

export const VerificationIssue = Schema.Struct({
  code: Schema.optionalKey(ShortText),
  severity: Schema.Literals(["error", "warning"]),
  location: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(400))),
  message: MediumText,
  hint: Schema.optionalKey(MediumText),
});
export type VerificationIssue = typeof VerificationIssue.Type;

export const VerificationReport = Schema.Struct({
  status: VerificationStatus,
  summary: Schema.String.check(Schema.isMaxLength(1000)),
  issues: Schema.Array(VerificationIssue).check(Schema.isMaxLength(50)),
  exitCode: Schema.optionalKey(Schema.NullOr(Schema.Int)),
  durationMs: Schema.optionalKey(NonNegativeInt),
  stdoutExcerpt: Schema.optionalKey(ExcerptText),
  stderrExcerpt: Schema.optionalKey(ExcerptText),
});
export type VerificationReport = typeof VerificationReport.Type;

export const VerificationReportFilePayload = Schema.Struct({
  status: Schema.optionalKey(VerificationStatus),
  summary: Schema.optionalKey(Schema.String.check(Schema.isMaxLength(1000))),
  issues: Schema.optionalKey(Schema.Array(VerificationIssue).check(Schema.isMaxLength(50))),
});
export type VerificationReportFilePayload = typeof VerificationReportFilePayload.Type;

export const CommandVerifierSpec = Schema.Struct({
  kind: Schema.Literal("command"),
  command: TrimmedNonEmptyString.check(Schema.isMaxLength(2000)),
  args: Schema.optionalKey(
    Schema.Array(Schema.String.check(Schema.isMaxLength(1000))).check(Schema.isMaxLength(32)),
  ),
  timeoutSeconds: Schema.optionalKey(
    PositiveInt.check(Schema.isBetween({ minimum: 5, maximum: 600 })),
  ),
});
export type CommandVerifierSpec = typeof CommandVerifierSpec.Type;

export const JsonFieldType = Schema.Literals(["string", "number", "boolean", "array", "object"]);
export type JsonFieldType = typeof JsonFieldType.Type;

export const JsonSchemaVerifierSpec = Schema.Struct({
  kind: Schema.Literal("json_schema"),
  filePath: TrimmedNonEmptyString.check(Schema.isMaxLength(500)),
  requiredFields: Schema.optionalKey(
    Schema.Array(TrimmedNonEmptyString.check(Schema.isMaxLength(200))).check(
      Schema.isMaxLength(50),
    ),
  ),
  fieldTypes: Schema.optionalKey(
    Schema.Record(TrimmedNonEmptyString.check(Schema.isMaxLength(200)), JsonFieldType),
  ),
  disallowUnknownFields: Schema.optionalKey(Schema.Boolean),
});
export type JsonSchemaVerifierSpec = typeof JsonSchemaVerifierSpec.Type;

export const VerifierSpec = Schema.Union([CommandVerifierSpec, JsonSchemaVerifierSpec]);
export type VerifierSpec = typeof VerifierSpec.Type;
