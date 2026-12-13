import { assert, describe, it } from "@effect/vitest";
import {
  DEFAULT_SERVER_SETTINGS,
  ProjectId,
  RunId,
  ThreadId,
  type OrchestrationV2ThreadProjection,
  type ServerSettings as ServerSettingsValue,
} from "@agentrouter/contracts";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as NodeSqliteClient from "@agentrouter/shared/nodeSqliteClient";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";
import * as Ref from "effect/Ref";

import * as ProjectionStoreV2 from "../orchestration-v2/ProjectionStore.ts";
import { runMigrations } from "../persistence/Migrations.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as TextGeneration from "../textGeneration/TextGeneration.ts";
import * as FileMetadataService from "./FileMetadataService.ts";

const PROJECT_ID = ProjectId.make("proj_meta");
const THREAD_ID = ThreadId.make("thr_sub_1");
const RUN_ID = RunId.make("run_1");

const makeTestLayer = (options?: {
  readonly autoGenerate?: boolean;
  readonly llmSpy?: { count: number };
}) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const settingsRef = yield* Ref.make<ServerSettingsValue>({
        ...DEFAULT_SERVER_SETTINGS,
        fileAutoGenerateSummaries: options?.autoGenerate ?? true,
      });

      const fakeProjection = {
        thread: {
          id: THREAD_ID,
          projectId: PROJECT_ID,
          title: "合规证据审查子代理",
          modelSelection: { instanceId: "codex", model: "gpt-6.2-sol" },
          lineage: {
            parentThreadId: ThreadId.make("thr_root"),
            relationshipToParent: "subagent",
            rootThreadId: ThreadId.make("thr_root"),
          },
        },
        runs: [
          {
            id: RUN_ID,
            modelSelection: { instanceId: "codex", model: "gpt-6.2-sol" },
          },
        ],
        turnItems: [
          {
            runId: RUN_ID,
            type: "checkpoint",
            files: [
              { path: "review.json", kind: "added", additions: 12, deletions: 0 },
              { path: "existing.md", kind: "modified", additions: 2, deletions: 1 },
            ],
          },
          {
            runId: RUN_ID,
            type: "file_change",
            fileName: "review.json",
          },
          {
            runId: RUN_ID,
            type: "file_change",
            fileName: "diff-created.json",
            diffStr: "--- /dev/null\n+++ diff-created.json\n@@ -0,0 +1 @@\n+{}\n",
          },
        ],
      } as unknown as OrchestrationV2ThreadProjection;

      const sqliteLayer = NodeSqliteClient.layer({ filename: ":memory:" });
      const settingsLayer = Layer.succeed(ServerSettings.ServerSettingsService, {
        getSettings: Ref.get(settingsRef),
      } as unknown as ServerSettings.ServerSettingsService["Service"]);
      const projectionLayer = Layer.succeed(ProjectionStoreV2.ProjectionStoreV2, {
        getThreadProjection: (id: ThreadId) =>
          Effect.succeed(id === THREAD_ID ? fakeProjection : null),
      } as unknown as ProjectionStoreV2.ProjectionStoreV2["Service"]);
      const textGenLayer = Layer.succeed(TextGeneration.TextGeneration, {
        generateThreadTitle: () => {
          if (options?.llmSpy) options.llmSpy.count++;
          return Effect.succeed({ title: "校验商品宣称的核心工具函数" });
        },
      } as unknown as TextGeneration.TextGeneration["Service"]);

      const base = Layer.mergeAll(sqliteLayer, settingsLayer, projectionLayer, textGenLayer);
      return FileMetadataService.layer.pipe(Layer.provideMerge(base));
    }),
  ).pipe(Layer.provideMerge(NodeServices.layer));

describe("FileMetadataService", () => {
  it.effect("extracts zero-cost summaries for markdown/json and preserves manual overrides", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const service = yield* FileMetadataService.FileMetadataService;
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const ws = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-filemeta-" });

      yield* fs.writeFileString(
        path.join(ws, "BRIEF.md"),
        "# 商品宣称合规任务说明\n核对所有宣称文案并输出结构化审查结果。",
      );
      yield* fs.writeFileString(
        path.join(ws, "review.json"),
        JSON.stringify([{ claim_id: "C1", verdict: "pass" }]),
      );

      const listed = yield* service.list({
        projectId: PROJECT_ID,
        cwd: ws,
        relativePaths: ["BRIEF.md", "review.json", "../escape.txt"],
      });
      assert.strictEqual(listed.items.length, 2);
      const brief = listed.items.find((item) => item.relativePath === "BRIEF.md");
      const review = listed.items.find((item) => item.relativePath === "review.json");
      assert.include(brief?.summary ?? "", "商品宣称合规任务说明");
      assert.include(review?.summary ?? "", "1 条结构化记录");

      // Manual summary override takes precedence and survives generate.
      yield* service.updateSummary({
        projectId: PROJECT_ID,
        cwd: ws,
        relativePath: "review.json",
        summary: "最终合规审校交付 JSON",
      });

      const regenerated = yield* service.generate({
        projectId: PROJECT_ID,
        cwd: ws,
        relativePaths: ["review.json"],
        force: true,
      });
      assert.strictEqual(regenerated.items[0]?.summary, "最终合规审校交付 JSON");
      assert.strictEqual(regenerated.items[0]?.summarySource, "manual");
    }).pipe(Effect.provide(makeTestLayer())),
  );

  it.effect("respects autoGenerate setting and caches LLM summaries by content fingerprint", () =>
    Effect.gen(function* () {
      const spy = { count: 0 };
      yield* Effect.gen(function* () {
        yield* runMigrations();
        const service = yield* FileMetadataService.FileMetadataService;
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const ws = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-filemeta-llm-" });
        yield* fs.writeFileString(path.join(ws, "helper.ts"), "export const answer = 42;\n");

        const first = yield* service.generate({
          projectId: PROJECT_ID,
          cwd: ws,
          relativePaths: ["helper.ts"],
        });
        assert.strictEqual(first.items[0]?.summary, "校验商品宣称的核心工具函数");
        assert.strictEqual(first.items[0]?.summarySource, "llm");
        assert.strictEqual(spy.count, 1);

        // Second call with unchanged file must hit cache and not invoke LLM again.
        const second = yield* service.generate({
          projectId: PROJECT_ID,
          cwd: ws,
          relativePaths: ["helper.ts"],
        });
        assert.strictEqual(second.items[0]?.summary, "校验商品宣称的核心工具函数");
        assert.strictEqual(spy.count, 1);
      }).pipe(Effect.provide(makeTestLayer({ autoGenerate: true, llmSpy: spy })));
    }),
  );

  it.effect("skips auto LLM generation when fileAutoGenerateSummaries is false", () =>
    Effect.gen(function* () {
      const spy = { count: 0 };
      yield* Effect.gen(function* () {
        yield* runMigrations();
        const service = yield* FileMetadataService.FileMetadataService;
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const ws = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-filemeta-off-" });
        yield* fs.writeFileString(path.join(ws, "helper.ts"), "export const answer = 42;\n");

        const res = yield* service.generate({
          projectId: PROJECT_ID,
          cwd: ws,
          relativePaths: ["helper.ts"],
        });
        assert.strictEqual(res.generatedCount, 0);
        assert.strictEqual(spy.count, 0);
      }).pipe(Effect.provide(makeTestLayer({ autoGenerate: false, llmSpy: spy })));
    }),
  );

  it.effect("persists subagent file attribution on run completion", () =>
    Effect.gen(function* () {
      yield* runMigrations();
      const service = yield* FileMetadataService.FileMetadataService;
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const ws = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-filemeta-attr-" });
      yield* fs.writeFileString(path.join(ws, "review.json"), "[]");
      yield* fs.writeFileString(path.join(ws, "existing.md"), "# doc");
      yield* fs.writeFileString(path.join(ws, "diff-created.json"), "{}");

      yield* service.recordRunAttributions({ cwd: ws, threadId: THREAD_ID, runId: RUN_ID });

      const listed = yield* service.list({
        projectId: PROJECT_ID,
        cwd: ws,
        relativePaths: ["review.json", "existing.md", "diff-created.json"],
      });
      const review = listed.items.find((item) => item.relativePath === "review.json");
      const existing = listed.items.find((item) => item.relativePath === "existing.md");
      const diffCreated = listed.items.find((item) => item.relativePath === "diff-created.json");
      assert.strictEqual(review?.attribution?.agentRole, "subagent");
      assert.strictEqual(review?.attribution?.agentLabel, "合规证据审查子代理");
      assert.strictEqual(review?.attribution?.modelName, "gpt-6.2-sol");
      assert.strictEqual(review?.attribution?.action, "created");
      assert.strictEqual(existing?.attribution?.action, "modified");
      assert.strictEqual(diffCreated?.attribution?.action, "created");
    }).pipe(Effect.provide(makeTestLayer())),
  );
});
