import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  const columns = yield* sql<{ readonly name: string }>`
    PRAGMA table_info(knowledge_entries)
  `;
  const existing = new Set(columns.map((column) => column.name));

  if (!existing.has("content_text")) {
    yield* sql`
      ALTER TABLE knowledge_entries
      ADD COLUMN content_text TEXT NOT NULL DEFAULT ''
    `;
  }

  if (!existing.has("source_file_fingerprints_json")) {
    yield* sql`
      ALTER TABLE knowledge_entries
      ADD COLUMN source_file_fingerprints_json TEXT NOT NULL DEFAULT '{}'
    `;
  }
});
