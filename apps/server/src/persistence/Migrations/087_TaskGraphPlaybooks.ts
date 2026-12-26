import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`
    CREATE TABLE IF NOT EXISTS task_graph_playbooks (
      playbook_id TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      project_id TEXT,
      slug TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      body_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;
  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_task_graph_playbooks_scope
    ON task_graph_playbooks (scope, project_id, updated_at DESC)
  `;
  const taskColumns = yield* sql<{ readonly name: string }>`PRAGMA table_info(scheduled_tasks)`;
  if (!taskColumns.some((col) => col.name === "target_json")) {
    yield* sql`ALTER TABLE scheduled_tasks ADD COLUMN target_json TEXT`;
  }
  const dispatchColumns = yield* sql<{ readonly name: string }>`
    PRAGMA table_info(scheduled_task_dispatches)
  `;
  if (!dispatchColumns.some((col) => col.name === "dispatch_kind")) {
    yield* sql`ALTER TABLE scheduled_task_dispatches ADD COLUMN dispatch_kind TEXT`;
  }
  if (!dispatchColumns.some((col) => col.name === "playbook_id")) {
    yield* sql`ALTER TABLE scheduled_task_dispatches ADD COLUMN playbook_id TEXT`;
  }
});
