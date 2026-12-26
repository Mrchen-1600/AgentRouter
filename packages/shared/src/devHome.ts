/** Worktrees use isolated .agentrouter state; ambient AGENTROUTER_HOME could otherwise select the live userdata database. */

import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";

// Match worktrees/<name>; bare repos and GIT_COMMON_DIR need not use a directory named .git.
const readWorktreeGitDir = (
  gitFileContents: string,
  worktreeRoot: string,
  path: Path.Path,
): string | undefined => {
  const gitdir = gitFileContents
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.startsWith("gitdir:"))
    ?.slice("gitdir:".length)
    .trim();
  if (gitdir === undefined || gitdir.length === 0) {
    return undefined;
  }
  const resolvedGitDir = path.resolve(worktreeRoot, gitdir);
  const segments = path
    .normalize(gitdir.replaceAll("\\", "/"))
    .split(/[/\\]/)
    .filter((segment) => segment.length > 0);
  return segments.length >= 3 && segments.at(-2) === "worktrees" ? resolvedGitDir : undefined;
};

const resolveGitWorktreeLayout = Effect.fn("devHome.resolveGitWorktreeLayout")(function* (
  cwd: string,
): Effect.fn.Return<
  { readonly worktreeRoot: string; readonly gitDir: string } | undefined,
  never,
  FileSystem.FileSystem | Path.Path
> {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  let directory = path.resolve(cwd);
  for (;;) {
    const gitPath = path.join(directory, ".git");
    const info = yield* fileSystem.stat(gitPath).pipe(Effect.option);
    if (Option.isSome(info)) {
      if (info.value.type !== "File") {
        return undefined;
      }
      const contents = yield* fileSystem
        .readFileString(gitPath)
        .pipe(Effect.orElseSucceed(() => ""));
      const gitDir = readWorktreeGitDir(contents, directory, path);
      return gitDir === undefined ? undefined : { worktreeRoot: directory, gitDir };
    }
    const parent = path.dirname(directory);
    if (parent === directory) {
      return undefined;
    }
    directory = parent;
  }
});

export const resolveGitWorktreePath = Effect.fn("devHome.resolveGitWorktreePath")(function* (
  cwd: string,
): Effect.fn.Return<string | undefined, never, FileSystem.FileSystem | Path.Path> {
  const layout = yield* resolveGitWorktreeLayout(cwd);
  return layout?.worktreeRoot;
});

/** Resolves the main checkout root for a linked worktree; bare repositories return undefined. */
export const resolveGitMainWorktreePath = Effect.fn("devHome.resolveGitMainWorktreePath")(
  function* (
    cwd: string,
  ): Effect.fn.Return<string | undefined, never, FileSystem.FileSystem | Path.Path> {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const layout = yield* resolveGitWorktreeLayout(cwd);
    if (layout === undefined) {
      return undefined;
    }
    const commonDirRaw = yield* fileSystem
      .readFileString(path.join(layout.gitDir, "commondir"))
      .pipe(
        Effect.map((content) => content.trim()),
        Effect.orElseSucceed(() => ""),
      );
    const commonDir =
      commonDirRaw.length > 0
        ? path.resolve(layout.gitDir, commonDirRaw)
        : path.resolve(layout.gitDir, "..", "..");
    if (path.basename(commonDir) !== ".git") {
      return undefined;
    }
    const mainRoot = path.dirname(commonDir);
    return mainRoot === layout.worktreeRoot ? undefined : mainRoot;
  },
);

/**
 * Deliberately does not require the directory to exist yet: falling back
 * because it is missing would send callers at the shared home.
 */
export const resolveWorktreeAgentRouterHome = Effect.fn("devHome.resolveWorktreeAgentRouterHome")(
  function* (
    cwd: string,
  ): Effect.fn.Return<string | undefined, never, FileSystem.FileSystem | Path.Path> {
    const worktreePath = yield* resolveGitWorktreePath(cwd);
    if (worktreePath === undefined) {
      return undefined;
    }
    const path = yield* Path.Path;
    return path.join(worktreePath, ".agentrouter");
  },
);
