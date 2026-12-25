import { GraphError } from "@agentrouter/contracts";
import { isGraphResultFilePath } from "@agentrouter/shared/graphResultReferences";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as ServerConfig from "../config.ts";
import * as Git from "../vcs/GitVcsDriver.ts";
import { withWorkspaceLease } from "../workspace/workspaceLease.ts";

const fail = (message: string) => new GraphError({ message });
const RESULT_FILE_MAX_BYTES = 1024 * 1024;
const OBJECT_ID = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
export const makeGraphGit = Effect.gen(function* () {
  const git = yield* Git.GitVcsDriver;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const { worktreesDir } = yield* ServerConfig.ServerConfig;
  const run = Effect.fn("TaskGraphGit.run")(function* (
    cwd: string,
    args: readonly string[],
    optional = false,
    env?: NodeJS.ProcessEnv,
  ) {
    const output = yield* git
      .execute({
        cwd,
        operation: "taskGraph",
        args:
          args[0] === "commit-tree" || args.includes("--no-ff")
            ? ["-c", "user.name=AgentRouter", "-c", "user.email=agentrouter@localhost", ...args]
            : args,
        allowNonZeroExit: optional,
        ...(env ? { env } : {}),
      })
      .pipe(Effect.mapError(() => fail(`Git ${args[0]} 未完成；工作区已保留。`)));
    if (output.stdoutTruncated) return yield* fail("Git 输出超出限制。");
    return output;
  });
  const head = (cwd: string) =>
    run(cwd, ["rev-parse", "--verify", "HEAD^{commit}"]).pipe(Effect.map((r) => r.stdout.trim()));
  const branch = (cwd: string) =>
    run(cwd, ["symbolic-ref", "-q", "HEAD"], true).pipe(
      Effect.map((r) => (r.exitCode === 0 ? r.stdout.trim() : "HEAD")),
    );
  const verifyCheckout = Effect.fn("TaskGraphGit.verifyCheckout")(function* (
    root: string,
    cwd: string,
  ) {
    const canonical = (dir: string) =>
      fs
        .realPath(dir)
        .pipe(
          Effect.mapError((e) =>
            fail(
              e.reason._tag === "NotFound"
                ? `工作区目录不存在：${dir}`
                : `无法访问工作区目录：${dir}`,
            ),
          ),
        );
    const paths = yield* git
      .listWorktreePaths(root)
      .pipe(Effect.mapError(() => fail("无法核对项目 worktree。")));
    const actual = yield* canonical(cwd);
    if (
      actual === (yield* canonical(root)) ||
      !(yield* Effect.forEach(paths, (dir) =>
        fs.realPath(dir).pipe(Effect.orElseSucceed(() => null)),
      )).includes(actual)
    )
      return yield* fail("节点目录不属于该项目的独立 worktree。");
  });
  const dirty = (cwd: string) =>
    run(cwd, ["status", "--porcelain=v1", "--untracked-files=normal"]).pipe(
      Effect.map((r) => r.stdout.trimEnd()),
    );
  const prepare = Effect.fn("TaskGraphGit.prepare")(function* (
    root: string,
    key: string,
    base: string,
    inputs: readonly string[],
  ) {
    const cwd = path.join(worktreesDir, `graph-${key}`);
    if (!(yield* fs.exists(cwd).pipe(Effect.mapError(() => fail("无法检查集成目录。"))))) {
      yield* run(root, ["worktree", "add", "--detach", cwd, base]);
    }
    yield* verifyCheckout(root, cwd);
    const managed = yield* fs
      .realPath(worktreesDir)
      .pipe(Effect.mapError(() => fail("无法定位受管工作区。")));
    if (
      (yield* fs.realPath(cwd).pipe(Effect.mapError(() => fail("无法定位集成工作区。")))) !==
        path.join(managed, `graph-${key}`) ||
      (yield* branch(cwd)) !== "HEAD" ||
      (yield* run(cwd, ["merge-base", "--is-ancestor", base, "HEAD"], true)).exitCode !== 0
    )
      return yield* fail("集成工作区身份或基线已改变。");
    for (const sha of inputs) {
      if ((yield* run(cwd, ["merge-base", "--is-ancestor", sha, "HEAD"], true)).exitCode === 0)
        continue;
      const result = yield* run(
        cwd,
        ["merge", "--no-edit", "--no-ff", "--no-overwrite-ignore", sha],
        true,
      );
      if (result.exitCode !== 0) {
        const unmerged = yield* run(cwd, ["diff", "--name-only", "--diff-filter=U"]);
        return yield* new GraphError({
          reason: "conflict",
          message: `请在 ${cwd} 处理合并并提交，再继续：${unmerged.stdout.trim().slice(0, 1000) || "Git 未能完成合并"}`,
        });
      }
    }
    if (yield* dirty(cwd)) return yield* fail(`集成工作区有未提交改动：${cwd}`);
    return { cwd, sha: yield* head(cwd) };
  });
  const files = Effect.fn("TaskGraphGit.files")(function* (cwd: string) {
    const raw = (yield* run(cwd, [
      "status",
      "--porcelain=v1",
      "-z",
      "--untracked-files=all",
      "--no-renames",
    ])).stdout;
    return raw
      .split("\0")
      .filter(Boolean)
      .map((row) => row.slice(3));
  });
  const capture = Effect.fn("TaskGraphGit.capture")(function* (
    cwd: string,
    base: string,
    key: string,
    include?: readonly string[],
  ) {
    const ref = `refs/agentrouter/task-graphs/${key}`;
    const existing = yield* run(cwd, ["rev-parse", "--verify", ref], true);
    if (existing.exitCode === 0) return existing.stdout.trim();
    const candidates = yield* files(cwd);
    if (include === undefined && candidates.length)
      return yield* fail("请确认哪些未提交文件应纳入成果，再固定版本。");
    if (include?.some((f) => !candidates.includes(f)))
      return yield* fail("待交付文件已变动，请重新核对后固定版本。");
    let sha = yield* head(cwd);
    if ((yield* run(cwd, ["merge-base", "--is-ancestor", base, sha], true)).exitCode !== 0)
      return yield* fail("代码版本与任务基线不一致。");
    if (include?.length) {
      const dir = yield* fs
        .makeTempDirectoryScoped()
        .pipe(Effect.mapError(() => fail("无法准备临时索引。")));
      const env = { GIT_INDEX_FILE: path.join(dir, "index") };
      yield* run(cwd, ["read-tree", sha], false, env);
      yield* run(cwd, ["--literal-pathspecs", "add", "-A", "--", ...include], false, env);
      const captured = (yield* run(
        cwd,
        ["diff", "--cached", "--name-only", "--no-renames", "-z", sha],
        false,
        env,
      )).stdout
        .split("\0")
        .filter(Boolean);
      if (captured.some((f) => !include.includes(f)))
        return yield* fail("选定路径的内容已变动，请重新确认文件。");
      const tree = (yield* run(cwd, ["write-tree"], false, env)).stdout.trim();
      sha = (yield* run(cwd, [
        "commit-tree",
        tree,
        "-p",
        sha,
        "-m",
        "Task graph node result",
      ])).stdout.trim();
    }
    yield* run(cwd, ["update-ref", ref, sha, ""]);
    return sha;
  }, Effect.scoped);
  const diff = Effect.fn("TaskGraphGit.diff")(function* (cwd: string, base: string, sha: string) {
    const output = yield* git
      .execute({
        operation: "taskGraph.diff",
        cwd,
        args: ["diff", "--no-ext-diff", "--no-textconv", base, sha, "--"],
        maxOutputBytes: 128 * 1024,
        appendTruncationMarker: true,
      })
      .pipe(Effect.mapError(() => fail("无法读取版本差异。")));
    return { base, sha, text: output.stdout, truncated: output.stdoutTruncated };
  });
  const readResultFile = Effect.fn("TaskGraphGit.readResultFile")(function* (
    cwd: string,
    sha: string,
    relativePath: string,
  ) {
    if (!OBJECT_ID.test(sha)) return yield* fail("固定代码版本不可用。");
    if (!isGraphResultFilePath(relativePath)) return yield* fail("文件引用必须是仓库相对路径。");
    const read = (args: readonly string[], maxOutputBytes: number) =>
      git
        .execute({
          cwd,
          operation: "taskGraph.readResultFile",
          args: ["--no-replace-objects", ...args],
          maxOutputBytes,
        })
        .pipe(Effect.mapError(() => fail("固定代码版本不可用。")));
    const entry = yield* read(
      ["--literal-pathspecs", "ls-tree", "-l", "-z", "--full-tree", sha, "--", relativePath],
      32 * 1024,
    );
    if (!entry.stdout && !entry.stdoutTruncated) return yield* fail("该文件不在此固定版本中。");
    const headerEnd = entry.stdout.indexOf("\t");
    const [, blob, size] =
      /^100(?:644|755) blob ([a-f0-9]+) +(\d+)$/.exec(entry.stdout.slice(0, headerEnd)) ?? [];
    if (
      entry.stdoutTruncated ||
      !blob ||
      size === undefined ||
      !OBJECT_ID.test(blob) ||
      entry.stdout.slice(headerEnd + 1) !== `${relativePath}\0`
    )
      return yield* fail("此引用不是固定版本中的普通文件。");
    if (Number(size) > RESULT_FILE_MAX_BYTES) return yield* fail("该文件超过 1 MiB，无法预览。");
    const output = yield* read(["cat-file", "blob", blob], RESULT_FILE_MAX_BYTES);
    if (output.stdoutTruncated) return yield* fail("该文件超过 1 MiB，无法预览。");
    if (/[\u0000\uFFFD]/.test(output.stdout)) return yield* fail("该文件无法按 UTF-8 文本预览。");
    return output.stdout;
  });
  const apply = Effect.fn("TaskGraphGit.apply")(function* (
    cwd: string,
    base: string,
    sha: string,
    expectedBranch?: string,
  ) {
    const top = (yield* run(cwd, ["rev-parse", "--show-toplevel"])).stdout.trim();
    const canonical = yield* fs
      .realPath(top)
      .pipe(Effect.mapError(() => fail("无法定位父工作区。")));
    yield* withWorkspaceLease(
      canonical,
      Effect.gen(function* () {
        if (expectedBranch && (yield* branch(cwd)) !== expectedBranch)
          return yield* fail("父工作区已切换分支，需要重新集成和审查。");
        if (yield* dirty(cwd)) return yield* fail("父工作区有未提交修改；未应用。");
        const current = yield* head(cwd);
        if (current === sha) return;
        if (current !== base) return yield* fail("父工作区基线已变动，需要重新集成和审查。");
        yield* run(cwd, ["merge", "--ff-only", "--no-overwrite-ignore", sha]);
      }),
    );
  });
  const requireBase = (cwd: string, sha: string) =>
    git.resolveCommit({ cwd, revision: sha }).pipe(
      Effect.mapError(() => fail("项目仓库不包含父工作区基线；不能创建独立 worktree。")),
      Effect.asVoid,
    );
  const hasAncestors = Effect.fn("TaskGraphGit.hasAncestors")(function* (
    cwd: string,
    target: string,
    ancestors: readonly string[],
  ) {
    for (const ancestor of ancestors) {
      if (
        (yield* run(cwd, ["merge-base", "--is-ancestor", ancestor, target], true)).exitCode !== 0
      ) {
        return false;
      }
    }
    return true;
  });
  return {
    head,
    branch,
    verifyCheckout,
    prepare,
    capture,
    apply,
    diff,
    readResultFile,
    files,
    requireBase,
    hasAncestors,
  };
});
