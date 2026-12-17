import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`CREATE TABLE task_graphs (thread_id TEXT PRIMARY KEY, project_id TEXT NOT NULL, revision INTEGER NOT NULL, phase TEXT NOT NULL, body TEXT NOT NULL)`;
  yield* sql`CREATE TABLE task_graph_children (child_id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES task_graphs(thread_id), node_id TEXT NOT NULL, attempt INTEGER NOT NULL, prior_json TEXT, UNIQUE(thread_id,node_id,attempt))`;
});
