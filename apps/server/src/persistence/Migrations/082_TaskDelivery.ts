import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export const createDispatchMessageIndex = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`
    CREATE INDEX IF NOT EXISTS orchestration_v2_runs_dispatch_message_idx
    ON orchestration_v2_projection_runs (
      thread_id,
      CASE WHEN json_valid(payload_json) THEN json_extract(payload_json, '$.userMessageId') END,
      ordinal
    )
  `;
});

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`
    CREATE TABLE IF NOT EXISTS task_delivery_versions (
      id TEXT PRIMARY KEY,
      delivery_id TEXT NOT NULL,
      thread_id TEXT NOT NULL,
      revision INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      UNIQUE (thread_id, delivery_id, revision)
    )
  `;
  yield* sql`
    CREATE TABLE IF NOT EXISTS scheduled_task_dispatches (
      message_id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL REFERENCES scheduled_tasks(task_id) ON DELETE CASCADE,
      thread_id TEXT NOT NULL,
      dispatched_at TEXT NOT NULL,
      trigger TEXT NOT NULL,
      webhook_delivery_id TEXT
    )
  `;
  yield* sql`
    CREATE INDEX IF NOT EXISTS scheduled_task_dispatches_task_idx
    ON scheduled_task_dispatches (task_id, dispatched_at DESC)
  `;
  yield* createDispatchMessageIndex;
});
