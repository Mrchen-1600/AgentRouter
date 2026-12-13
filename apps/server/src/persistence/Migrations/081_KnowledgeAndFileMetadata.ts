import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  yield* sql`
    CREATE TABLE IF NOT EXISTS knowledge_entries (
      id TEXT PRIMARY KEY,
      scope TEXT NOT NULL,
      project_id TEXT,
      thread_id TEXT,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      kind TEXT NOT NULL DEFAULT 'markdown',
      mounted_relative_path TEXT,
      attachment_name TEXT,
      attachment_mime_type TEXT,
      attachment_size_bytes INTEGER,
      tags_json TEXT NOT NULL DEFAULT '[]',
      pinned INTEGER NOT NULL DEFAULT 0,
      author_kind TEXT NOT NULL DEFAULT 'user',
      author_label TEXT NOT NULL DEFAULT '',
      source_thread_id TEXT,
      source_files_json TEXT NOT NULL DEFAULT '[]',
      file_path TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_knowledge_entries_scope_lookup
    ON knowledge_entries (scope, project_id, thread_id, pinned DESC, updated_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS knowledge_proposals (
      id TEXT PRIMARY KEY,
      target_scope TEXT NOT NULL,
      target_project_id TEXT,
      mode TEXT NOT NULL,
      target_entry_id TEXT,
      source_thread_id TEXT,
      source_entry_id TEXT,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      source_files_json TEXT NOT NULL DEFAULT '[]',
      rationale TEXT NOT NULL DEFAULT '',
      author_kind TEXT NOT NULL DEFAULT 'agent',
      author_label TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      applied_entry_id TEXT,
      applied_history_id TEXT,
      created_at TEXT NOT NULL,
      reviewed_at TEXT
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_knowledge_proposals_status_scope
    ON knowledge_proposals (status, target_scope, target_project_id, created_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS knowledge_history (
      id TEXT PRIMARY KEY,
      entry_id TEXT NOT NULL,
      scope TEXT NOT NULL,
      project_id TEXT,
      thread_id TEXT,
      action TEXT NOT NULL,
      previous_title TEXT,
      previous_summary TEXT,
      previous_content TEXT,
      next_title TEXT NOT NULL,
      next_summary TEXT NOT NULL DEFAULT '',
      next_content TEXT NOT NULL,
      actor_kind TEXT NOT NULL DEFAULT 'user',
      actor_label TEXT NOT NULL DEFAULT '',
      source_thread_id TEXT,
      created_at TEXT NOT NULL
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_knowledge_history_entry_created
    ON knowledge_history (entry_id, created_at DESC)
  `;

  yield* sql`
    CREATE TABLE IF NOT EXISTS workspace_file_metadata (
      workspace_root TEXT NOT NULL,
      relative_path TEXT NOT NULL,
      project_id TEXT,
      summary TEXT,
      summary_source TEXT,
      content_fingerprint TEXT,
      last_thread_id TEXT,
      last_agent_role TEXT,
      last_agent_label TEXT,
      last_provider_name TEXT,
      last_model_name TEXT,
      last_action TEXT,
      attribution_updated_at TEXT,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (workspace_root, relative_path)
    )
  `;

  yield* sql`
    CREATE INDEX IF NOT EXISTS idx_workspace_file_metadata_project
    ON workspace_file_metadata (project_id, updated_at DESC)
  `;
});
