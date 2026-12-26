import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS run_cost_ledger (
      run_id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      root_thread_id TEXT NOT NULL,
      project_id TEXT NOT NULL,
      graph_thread_id TEXT,
      graph_node_id TEXT,
      graph_attempt INTEGER,
      provider_instance_id TEXT NOT NULL,
      model TEXT NOT NULL,
      model_family TEXT NOT NULL,
      uncached_input_tokens INTEGER NOT NULL,
      cached_input_tokens INTEGER NOT NULL,
      cache_creation_tokens INTEGER NOT NULL,
      output_tokens INTEGER NOT NULL,
      reasoning_tokens INTEGER NOT NULL,
      total_tokens INTEGER NOT NULL,
      estimated_cost_usd REAL NOT NULL,
      cost_source TEXT NOT NULL,
      coverage TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      recorded_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_run_cost_ledger_thread
    ON run_cost_ledger (thread_id)
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_run_cost_ledger_root
    ON run_cost_ledger (root_thread_id)
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_run_cost_ledger_graph
    ON run_cost_ledger (graph_thread_id, graph_node_id)
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_run_cost_ledger_project
    ON run_cost_ledger (project_id, recorded_at)
  `;
});
