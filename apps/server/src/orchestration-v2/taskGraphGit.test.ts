import * as NodeServices from "@effect/platform-node/NodeServices";
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as ServerConfig from "../config.ts";
import * as Git from "../vcs/GitVcsDriver.ts";
import * as VcsProcess from "../vcs/VcsProcess.ts";
import { makeGraphGit } from "./taskGraphGit.ts";

it.live(
  "integrates immutable parallel results without changing a dirty parent and keeps conflicting sources",
  () =>
    Effect.gen(function* () {
      const api = yield* makeGraphGit,
        git = yield* Git.GitVcsDriver,
        fs = yield* FileSystem.FileSystem;
      const cwd = yield* fs.makeTempDirectoryScoped({ prefix: "synthetic-graph-repo-" });
      const cmd = (dir: string, ...args: string[]) =>
        git.execute({
          operation: "test.graph",
          cwd: dir,
          args: ["-c", "user.name=Test", "-c", "user.email=test@localhost", ...args],
        });
      yield* cmd(cwd, "init");
      yield* fs.writeFileString(`${cwd}/shared`, "initial\n");
      yield* cmd(cwd, "add", "shared");
      yield* cmd(cwd, "commit", "-m", "base");
      const base = yield* api.head(cwd);
      const a = yield* api.prepare(cwd, "a", base, []),
        b = yield* api.prepare(cwd, "b", base, []);
      yield* cmd(cwd, "worktree", "lock", b.cwd);
      yield* fs.rename(b.cwd, `${b.cwd}.held`);
      yield* api.verifyCheckout(cwd, a.cwd);
      assert.include((yield* Effect.flip(api.verifyCheckout(cwd, b.cwd))).message, b.cwd);
      yield* fs.rename(`${b.cwd}.held`, b.cwd);
      yield* cmd(cwd, "worktree", "unlock", b.cwd);
      const change = Effect.fn("test.editGraphWorktree")(function* (
        dir: string,
        name: string,
        text: string,
      ) {
        yield* fs.writeFileString(`${dir}/${name}`, text);
        yield* cmd(dir, "add", name);
        yield* cmd(dir, "commit", "-m", "synthetic change");
      });
      yield* change(a.cwd, "ui", "first");
      yield* change(b.cwd, "service", "response");
      const a1 = yield* api.capture(a.cwd, base, "a"),
        b1 = yield* api.capture(b.cwd, base, "b");
      yield* fs.writeFileString(`${a.cwd}/new-view`, "include");
      yield* fs.writeFileString(`${a.cwd}/private-notes`, "exclude");
      assert.isTrue(yield* Effect.isFailure(api.capture(a.cwd, base, "selection")));
      const snapshot = yield* api.capture(a.cwd, base, "selection", ["new-view"]);
      assert.match((yield* api.diff(cwd, a1, snapshot)).text, /new-view/);
      assert.notInclude((yield* api.diff(cwd, a1, snapshot)).text, "private-notes");
      assert.equal(yield* api.head(a.cwd), a1);
      assert.sameMembers(yield* api.files(a.cwd), ["new-view", "private-notes"]);
      yield* change(a.cwd, "ui", "later");
      const result = yield* api.prepare(cwd, "review", base, [a1, b1]);
      assert.equal(yield* fs.readFileString(`${result.cwd}/ui`), "first");
      assert.equal(yield* fs.readFileString(`${result.cwd}/service`), "response");
      yield* fs.writeFileString(`${cwd}/operator-notes`, "keep");
      assert.isTrue(yield* Effect.isFailure(api.apply(cwd, base, result.sha)));
      assert.equal(yield* api.head(cwd), base);
      yield* fs.remove(`${cwd}/operator-notes`);
      yield* api.apply(cwd, base, result.sha);
      yield* api.apply(cwd, base, result.sha);
      assert.equal(yield* api.head(cwd), result.sha);
      yield* change(a.cwd, "shared", "left");
      yield* change(b.cwd, "shared", "right");
      const conflict = yield* Effect.flip(
        api.prepare(cwd, "conflict", base, [yield* api.head(a.cwd), yield* api.head(b.cwd)]),
      );
      assert.include(conflict.message, "shared");
      assert.equal(yield* fs.readFileString(`${cwd}/shared`), "initial\n");
      yield* fs.writeFileString(`${cwd}/ui`, "current checkout\n");
      yield* cmd(cwd, "worktree", "remove", "--force", a.cwd);
      assert.equal(yield* api.readResultFile(cwd, a1, "ui"), "first");
      assert.equal(yield* api.readResultFile(cwd, snapshot, "new-view"), "include");
      assert.include(
        (yield* Effect.flip(api.readResultFile(cwd, snapshot, "private-notes"))).message,
        "不在此固定版本",
      );
      yield* fs.symlink("ui", `${cwd}/shortcut`);
      yield* fs.writeFileString(`${cwd}/large`, "a".repeat(1024 * 1024 + 1));
      yield* fs.writeFileString(`${cwd}/binary`, "\0");
      yield* cmd(cwd, "add", "shortcut", "large", "binary");
      yield* cmd(cwd, "commit", "-m", "non-previewable files");
      const head = yield* api.head(cwd);
      assert.include((yield* Effect.flip(api.readResultFile(cwd, head, "large"))).message, "1 MiB");
      assert.include(
        (yield* Effect.flip(api.readResultFile(cwd, head, "binary"))).message,
        "UTF-8",
      );
      assert.include(
        (yield* Effect.flip(api.readResultFile(cwd, "0".repeat(40), "ui"))).message,
        "固定代码版本不可用",
      );
      for (const path of ["shortcut", "../ui", "/tmp/ui"]) {
        assert.isTrue(yield* Effect.isFailure(api.readResultFile(cwd, head, path)));
      }
    }).pipe(
      Effect.provide(
        Git.layer.pipe(
          Layer.provideMerge(ServerConfig.layerTest(process.cwd(), { prefix: "graph-test-home-" })),
          Layer.provide(VcsProcess.layer),
          Layer.provideMerge(Layer.merge(NodeServices.layer, NodeCrypto.layer)),
        ),
      ),
    ),
);
