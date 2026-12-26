import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Path from "effect/Path";

import * as VerificationService from "./VerificationService.ts";

const testLayer = VerificationService.layer.pipe(Layer.provideMerge(NodeServices.layer));

it.live(
  "verifies JSON files against requiredFields, fieldTypes, unknown fields, and path bounds",
  () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const verification = yield* VerificationService.VerificationService;
      const dir = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-verify-json-" });
      const file = path.join(dir, "review.json");

      yield* fs.writeFileString(
        file,
        JSON.stringify({ sku: "CB-100", count: 3, meta: { rev: "r1" } }),
      );
      const passed = yield* verification.verify({
        cwd: dir,
        spec: {
          kind: "json_schema",
          filePath: "review.json",
          requiredFields: ["sku", "meta.rev"],
          fieldTypes: { sku: "string", count: "number" },
          disallowUnknownFields: true,
        },
      });
      assert.equal(passed.status, "passed");
      assert.equal(passed.issues.length, 0);

      yield* fs.writeFileString(file, JSON.stringify({ sku: "", count: "bad", extra: true }));
      const failed = yield* verification.verify({
        cwd: dir,
        spec: {
          kind: "json_schema",
          filePath: "review.json",
          requiredFields: ["sku"],
          fieldTypes: { count: "number" },
          disallowUnknownFields: true,
        },
      });
      assert.equal(failed.status, "failed");
      assert.deepEqual(
        failed.issues.map((issue) => issue.code),
        ["missing_field", "invalid_type", "unknown_field"],
      );

      const escaped = yield* verification.verify({
        cwd: dir,
        spec: {
          kind: "json_schema",
          filePath: "../outside.json",
        },
      });
      assert.equal(escaped.status, "error");
      assert.equal(escaped.issues[0]?.code, "path_outside_workspace");
    }).pipe(Effect.scoped, Effect.provide(testLayer)),
);

it.live(
  "runs command verifiers, parses structured report files, and distinguishes exit codes",
  () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const verification = yield* VerificationService.VerificationService;
      const dir = yield* fs.makeTempDirectoryScoped({ prefix: "agentrouter-verify-cmd-" });

      const ok = yield* verification.verify({
        cwd: dir,
        spec: {
          kind: "command",
          command: process.execPath,
          args: ["-e", "console.log('all green')"],
        },
      });
      assert.equal(ok.status, "passed");
      assert.equal(ok.exitCode, 0);
      assert.include(ok.stdoutExcerpt ?? "", "all green");

      const structuredFail = yield* verification.verify({
        cwd: dir,
        spec: {
          kind: "command",
          command: process.execPath,
          args: [
            "-e",
            "const fs = require('node:fs'); fs.writeFileSync(process.env.AGENTROUTER_VERIFY_REPORT_PATH, JSON.stringify({ status: 'failed', summary: '2 checks failed', issues: [{ code: 'T1', severity: 'error', location: 'src/a.ts:10', message: 'assertion failed', hint: 'fix return value' }] })); process.exit(1);",
          ],
        },
      });
      assert.equal(structuredFail.status, "failed");
      assert.equal(structuredFail.exitCode, 1);
      assert.equal(structuredFail.summary, "2 checks failed");
      assert.equal(structuredFail.issues[0]?.location, "src/a.ts:10");
      assert.equal(structuredFail.issues[0]?.hint, "fix return value");
    }).pipe(Effect.scoped, Effect.provide(testLayer)),
);
