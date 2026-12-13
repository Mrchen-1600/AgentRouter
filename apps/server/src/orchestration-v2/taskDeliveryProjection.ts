import {
  TaskDeliveryVersion,
  type TaskDeliveryListInput,
  type TaskDeliveryScheduledRunsInput,
  type ThreadId,
  type TaskDeliverySummary,
  type RunId,
  type MessageId,
} from "@agentrouter/contracts";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import type * as SqlClient from "effect/sql/SqlClient";

const VersionJson = Schema.fromJsonString(TaskDeliveryVersion);
const decode = Schema.decodeUnknownEffect(VersionJson);
const encode = Schema.encodeEffect(VersionJson);

export const readDeliveryHead = Effect.fn("taskDeliveryProjection.readHead")(function* (
  sql: SqlClient.SqlClient,
  threadId: ThreadId,
  deliveryId: string,
) {
  const [row] = yield* sql<{ payload_json: string }>`
    SELECT payload_json FROM task_delivery_versions
    WHERE thread_id = ${threadId} AND delivery_id = ${deliveryId}
    ORDER BY revision DESC LIMIT 1
  `;
  return row === undefined ? null : yield* decode(row.payload_json);
});

export const writeDeliveryVersion = Effect.fn("taskDeliveryProjection.writeVersion")(function* (
  sql: SqlClient.SqlClient,
  version: TaskDeliveryVersion,
) {
  const payload = yield* encode(version);
  yield* sql`
    INSERT INTO task_delivery_versions (id, delivery_id, thread_id, revision, payload_json)
    VALUES (${version.id}, ${version.deliveryId}, ${version.threadId}, ${version.revision}, ${payload})
    ON CONFLICT(id) DO UPDATE SET payload_json = excluded.payload_json
  `;
});

export const listDeliveryVersions = Effect.fn("taskDeliveryProjection.listVersions")(function* (
  sql: SqlClient.SqlClient,
  threadId: ThreadId,
  versionId: string,
) {
  const rows = yield* sql<{ payload_json: string }>`
    SELECT item.payload_json
    FROM task_delivery_versions AS requested JOIN task_delivery_versions AS item
      ON item.thread_id = requested.thread_id AND item.delivery_id = requested.delivery_id
    WHERE requested.thread_id = ${threadId} AND requested.id = ${versionId}
    ORDER BY item.revision DESC
  `;
  return yield* Effect.forEach(rows, (row) => decode(row.payload_json));
});

export const listDeliveryHeads = Effect.fn("taskDeliveryProjection.listHeads")(function* (
  sql: SqlClient.SqlClient,
  { threadId, pendingOnly }: TaskDeliveryListInput,
) {
  const rows = yield* sql<{ payload_json: string }>`
    SELECT item.payload_json
    FROM task_delivery_versions AS item
    JOIN orchestration_v2_projection_threads AS thread ON thread.thread_id = item.thread_id
    WHERE thread.deleted_at IS NULL
      ${threadId === undefined ? sql`` : sql`AND item.thread_id = ${threadId}`}
      ${pendingOnly === true ? sql`AND json_extract(item.payload_json, '$.decision') IS NULL` : sql``}
      AND NOT EXISTS (
        SELECT 1 FROM task_delivery_versions AS newer
        WHERE newer.thread_id = item.thread_id AND newer.delivery_id = item.delivery_id
          AND newer.revision > item.revision
      )
    ORDER BY json_extract(item.payload_json, '$.submittedAt') DESC
    LIMIT 200
  `;
  return yield* Effect.forEach(rows, (row) => decode(row.payload_json));
});

export function deliverySummary(version: TaskDeliveryVersion): TaskDeliverySummary {
  const {
    id,
    deliveryId,
    threadId,
    runId,
    revision,
    title,
    source,
    submittedAt,
    stale,
    check,
    decision,
  } = version;
  return {
    id,
    deliveryId,
    threadId,
    runId,
    revision,
    title,
    source,
    submittedAt,
    stale,
    check,
    state:
      decision === null ? "pending" : decision.result.kind === "accept" ? "accepted" : "returned",
  };
}

export const listScheduledDeliveryRuns = Effect.fn("taskDeliveryProjection.listScheduledRuns")(
  function* (sql: SqlClient.SqlClient, input: TaskDeliveryScheduledRunsInput) {
    const rows = yield* sql<{
      message_id: MessageId;
      thread_id: ThreadId;
      dispatched_at: string;
      trigger: string;
      webhook_delivery_id: string | null;
      run_id: RunId | null;
      run_status: string | null;
    }>`
    SELECT d.message_id, d.thread_id, d.dispatched_at, d.trigger, d.webhook_delivery_id,
      run.run_id, run.status AS run_status
    FROM scheduled_task_dispatches AS d
    JOIN scheduled_tasks AS task ON task.task_id = d.task_id
    JOIN orchestration_v2_projection_threads AS thread ON thread.thread_id = d.thread_id
    LEFT JOIN orchestration_v2_projection_runs AS run ON run.run_id = (
      SELECT r.run_id FROM orchestration_v2_projection_runs AS r
      WHERE r.thread_id = d.thread_id
        AND CASE WHEN json_valid(r.payload_json) THEN json_extract(r.payload_json, '$.userMessageId') END = d.message_id
      ORDER BY r.ordinal LIMIT 1
    )
    WHERE d.task_id = ${input.taskId} AND thread.deleted_at IS NULL
      ${input.webhookDeliveryId === undefined ? sql`` : sql`AND d.webhook_delivery_id = ${input.webhookDeliveryId}`}
    ORDER BY d.dispatched_at DESC, d.message_id DESC
    LIMIT 10
  `;
    const runIds = rows.flatMap((row) => (row.run_id === null ? [] : [row.run_id]));
    const heads =
      runIds.length === 0
        ? []
        : yield* sql<{ payload_json: string }>`
    SELECT item.payload_json FROM task_delivery_versions AS item
    WHERE json_extract(item.payload_json, '$.runId') IN ${sql.in(runIds)}
      AND NOT EXISTS (
        SELECT 1 FROM task_delivery_versions AS newer
        WHERE newer.thread_id = item.thread_id AND newer.delivery_id = item.delivery_id
          AND newer.revision > item.revision
      )
    ORDER BY item.revision DESC
  `;
    const deliveries = yield* Effect.forEach(heads, (row) => decode(row.payload_json));
    return rows.map((row) => {
      const matching = deliveries.filter(
        (item) => item.runId === row.run_id && item.threadId === row.thread_id,
      );
      const accepted = matching.filter(
        (item) => item.decision?.result.kind === "accept" && !item.stale,
      ).length;
      return {
        messageId: row.message_id,
        threadId: row.thread_id,
        dispatchedAt: row.dispatched_at,
        trigger: row.trigger,
        webhookDeliveryId: row.webhook_delivery_id,
        runId: row.run_id,
        runStatus: row.run_status,
        deliveries: matching.map(deliverySummary),
        accepted,
        reviewed: row.run_status === "completed" && accepted > 0 && accepted === matching.length,
      };
    });
  },
);
