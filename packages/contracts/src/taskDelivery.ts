import * as Schema from "effect/Schema";

import {
  CommandId,
  IsoDateTime,
  MessageId,
  NonNegativeInt,
  RunId,
  ScheduledTaskId,
  ThreadId,
  TrimmedNonEmptyString,
} from "./baseSchemas.ts";

const Id = Schema.String.check(Schema.isPattern(/^[a-z0-9_-]{1,100}$/i));
const Label = TrimmedNonEmptyString.check(Schema.isMaxLength(200));
const Reason = TrimmedNonEmptyString.check(Schema.isMaxLength(4000));
const RelativeFilePath = Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(1000));
const Fingerprint = Schema.String.check(Schema.isPattern(/^[a-f0-9]{64}$/));

const GraphNodeId = Schema.String.check(Schema.isPattern(/^[a-zA-Z0-9_-]{1,64}$/));

export const TaskDeliverySource = Schema.Union([
  Schema.Struct({ kind: Schema.Literal("file"), path: RelativeFilePath }),
  Schema.Struct({ kind: Schema.Literal("reply"), messageId: MessageId }),
  Schema.Struct({
    kind: Schema.Literal("task_graph"),
    nodeId: GraphNodeId,
    attempt: Schema.Int.check(Schema.isGreaterThan(0)),
  }),
]);
export type TaskDeliverySource = typeof TaskDeliverySource.Type;

export const TaskDeliveryEvidenceInput = Schema.Struct({
  item: Schema.optionalKey(Label),
  source: TaskDeliverySource,
  quote: Reason,
  heading: Schema.optionalKey(Label),
});

export const TaskDeliveryEvidence = Schema.Struct({
  ...TaskDeliveryEvidenceInput.fields,
  id: Id,
  fingerprint: Schema.NullOr(Fingerprint),
  line: Schema.NullOr(Schema.Int.check(Schema.isGreaterThan(0))),
  offset: Schema.NullOr(NonNegativeInt),
});
export type TaskDeliveryEvidenceInput = typeof TaskDeliveryEvidenceInput.Type;

export const TaskDeliveryQuestion = Schema.Struct({
  id: Label,
  question: Reason,
  fallback: Reason,
});

export const TaskDeliveryDecisionInput = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal("accept"),
    confirmedItemIds: Schema.Array(Label).check(Schema.isMaxLength(50)),
  }),
  Schema.Struct({
    kind: Schema.Literal("return"),
    reason: Reason,
    itemIds: Schema.Array(Label).check(Schema.isMaxLength(50)),
  }),
]);
export type TaskDeliveryDecisionInput = typeof TaskDeliveryDecisionInput.Type;

export const TaskDeliveryVersion = Schema.Struct({
  id: Id,
  deliveryId: Id,
  threadId: ThreadId,
  runId: Schema.NullOr(RunId),
  revision: Schema.Int.check(Schema.isGreaterThan(0)),
  title: Label,
  template: Schema.optionalKey(Schema.Literal("product_claims_review")),
  source: TaskDeliverySource,
  fingerprint: Fingerprint,
  bytes: NonNegativeInt,
  contentType: Schema.Literals(["text", "binary"]),
  evidence: Schema.Array(TaskDeliveryEvidence).check(Schema.isMaxLength(50)),
  validationSources: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        path: RelativeFilePath,
        fingerprint: Fingerprint,
      }),
    ).check(Schema.isMaxLength(2)),
  ),
  check: Schema.Literals(["not_configured", "passed", "failed"]),
  issues: Schema.Array(Schema.String),
  reviewItemIds: Schema.Array(Label).check(Schema.isMaxLength(50)),
  questions: Schema.Array(TaskDeliveryQuestion).check(Schema.isMaxLength(50)),
  submittedBy: Schema.Literals(["user", "agent"]),
  submittedAt: IsoDateTime,
  stale: Schema.Boolean,
  decision: Schema.NullOr(
    Schema.Struct({
      result: TaskDeliveryDecisionInput,
      actor: Schema.String,
      commandId: CommandId,
      at: IsoDateTime,
    }),
  ),
});
export type TaskDeliveryVersion = typeof TaskDeliveryVersion.Type;

export const TaskDeliverySubmitFields = Schema.Struct({
  title: Label,
  source: TaskDeliverySource,
  template: Schema.optionalKey(Schema.Literal("product_claims_review")),
  replacementFor: Schema.optionalKey(Id),
  evidence: Schema.optionalKey(
    Schema.Array(TaskDeliveryEvidenceInput).check(Schema.isMaxLength(50)),
  ),
});

export const TaskDeliverySubmitInput = Schema.Struct({
  ...TaskDeliverySubmitFields.fields,
  threadId: ThreadId,
  commandId: CommandId,
});
export type TaskDeliverySubmitInput = typeof TaskDeliverySubmitInput.Type;

export const TaskDeliveryReadInput = Schema.Struct({ threadId: ThreadId, versionId: Id });
export type TaskDeliveryReadInput = typeof TaskDeliveryReadInput.Type;

export const TaskDeliveryDecideInput = Schema.Struct({
  ...TaskDeliveryReadInput.fields,
  commandId: CommandId,
  decision: TaskDeliveryDecisionInput,
});
export type TaskDeliveryDecideInput = typeof TaskDeliveryDecideInput.Type;

export const TaskDeliveryDetail = Schema.Struct({
  version: TaskDeliveryVersion,
  currentVersionId: Id,
  history: Schema.Array(
    Schema.Struct({
      id: Id,
      revision: NonNegativeInt,
      submittedAt: IsoDateTime,
    }),
  ),
  content: Schema.String,
  evidenceState: Schema.Array(Schema.Literals(["located", "unverified", "unavailable", "changed"])),
});
export type TaskDeliveryDetail = typeof TaskDeliveryDetail.Type;

export const TaskDeliverySummary = Schema.Struct({
  id: Id,
  deliveryId: Id,
  threadId: ThreadId,
  runId: Schema.NullOr(RunId),
  revision: TaskDeliveryVersion.fields.revision,
  title: Label,
  source: TaskDeliverySource,
  submittedAt: IsoDateTime,
  stale: Schema.Boolean,
  check: TaskDeliveryVersion.fields.check,
  state: Schema.Literals(["pending", "accepted", "returned"]),
});
export type TaskDeliverySummary = typeof TaskDeliverySummary.Type;

export const TaskDeliveryListInput = Schema.Struct({
  threadId: Schema.optionalKey(ThreadId),
  pendingOnly: Schema.optionalKey(Schema.Boolean),
});
export type TaskDeliveryListInput = typeof TaskDeliveryListInput.Type;

export const TaskDeliveryScheduledRunsInput = Schema.Struct({
  taskId: ScheduledTaskId,
  webhookDeliveryId: Schema.optionalKey(Schema.String),
});
export type TaskDeliveryScheduledRunsInput = typeof TaskDeliveryScheduledRunsInput.Type;

export const TaskDeliveryScheduledRun = Schema.Struct({
  messageId: MessageId,
  threadId: ThreadId,
  dispatchedAt: IsoDateTime,
  trigger: Schema.String,
  webhookDeliveryId: Schema.NullOr(Schema.String),
  runId: Schema.NullOr(RunId),
  runStatus: Schema.NullOr(Schema.String),
  deliveries: Schema.Array(TaskDeliverySummary),
  accepted: NonNegativeInt,
  reviewed: Schema.Boolean,
});
export type TaskDeliveryScheduledRun = typeof TaskDeliveryScheduledRun.Type;

export class TaskDeliveryError extends Schema.TaggedError<TaskDeliveryError>()(
  "TaskDeliveryError",
  { message: Schema.String },
) {}
