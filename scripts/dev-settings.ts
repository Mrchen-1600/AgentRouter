#!/usr/bin/env node

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as HostProcess from "@agentrouter/shared/HostProcess";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import { Command, Flag } from "effect/cli";

import {
  DevSettingsSourceMissingError,
  resolveDefaultDevSettingsBaselineDir,
  resolveDevSettingsSeedSource,
  resolveSettingsSourceCandidate,
  syncDevSettingsFromSource,
  type SyncDevSettingsResult,
} from "./lib/dev-settings-baseline.ts";

const repoRoot = Effect.map(Effect.service(Path.Path), (path) => path.dirname(import.meta.dirname));

const defaultTargetRuntimeDir = Effect.gen(function* () {
  const path = yield* Path.Path;
  return path.join(yield* repoRoot, ".agentrouter-runtime");
});

const resolveDefaultCheckoutSource = Effect.fn("dev-settings.resolveDefaultCheckoutSource")(
  function* (explicitFrom: string | undefined) {
    const trimmed = explicitFrom?.trim();
    if (trimmed && trimmed.length > 0) {
      const resolved = yield* resolveSettingsSourceCandidate(trimmed, "explicit");
      if (resolved === undefined) {
        return yield* new DevSettingsSourceMissingError({ sourcePath: trimmed });
      }
      return resolved;
    }

    const path = yield* Path.Path;
    const root = yield* repoRoot;
    const candidates = [path.join(root, ".agentrouter-runtime"), path.join(root, ".agentrouter")];
    for (const candidate of candidates) {
      const resolved = yield* resolveSettingsSourceCandidate(candidate, "explicit");
      if (resolved !== undefined) {
        return resolved;
      }
    }
    return yield* new DevSettingsSourceMissingError({
      sourcePath: path.join(root, ".agentrouter-runtime", "userdata", "settings.json"),
    });
  },
);

const formatSummary = (verb: string, result: SyncDevSettingsResult): string => {
  if (result.status === "skipped-existing") {
    return `Skipped: ${result.targetSettingsPath} already exists (pass --overwrite to replace).`;
  }
  if (result.status === "skipped-same-source") {
    return `Skipped: source and target resolve to the same file (${result.targetSettingsPath}).`;
  }
  const extras = [
    ...(result.copiedKeybindings ? ["keybindings.json"] : []),
    ...(result.copiedSecrets > 0 ? [`${result.copiedSecrets} provider/settings secrets`] : []),
    ...(result.copiedThemes > 0 ? [`${result.copiedThemes} themes`] : []),
  ];
  const extraText = extras.length > 0 ? ` (+ ${extras.join(", ")})` : "";
  return `${verb} ${result.sourceSettingsPath} -> ${result.targetSettingsPath}${extraText} (database untouched).`;
};

const saveCommand = Command.make(
  "save",
  {
    from: Flag.String("from").pipe(
      Flag.withDescription(
        "Source settings.json, userdata directory, or AgentRouter dev home (defaults to this checkout's .agentrouter-runtime).",
      ),
      Flag.optional,
      Flag.map(Option.getOrUndefined),
    ),
    to: Flag.String("to").pipe(
      Flag.withDescription(
        "Destination baseline directory (defaults to ~/.agentrouter-dev-baseline).",
      ),
      Flag.optional,
      Flag.map(Option.getOrUndefined),
    ),
  },
  ({ from, to }) =>
    Effect.gen(function* () {
      const path = yield* Path.Path;
      const homeDir = yield* HostProcess.HomeDirectory;
      const cwd = yield* HostProcess.WorkingDirectory;
      const source = yield* resolveDefaultCheckoutSource(from);
      const rawTo = to?.trim();
      const targetBaseDir =
        rawTo && rawTo.length > 0
          ? rawTo === "~"
            ? path.resolve(homeDir)
            : rawTo.startsWith("~/") || rawTo.startsWith("~\\")
              ? path.resolve(homeDir, rawTo.slice(2))
              : path.resolve(cwd, rawTo)
          : yield* resolveDefaultDevSettingsBaselineDir();
      const result = yield* syncDevSettingsFromSource({
        source,
        targetBaseDir,
        overwrite: true,
      });
      yield* Console.log(formatSummary("Saved dev settings baseline:", result));
    }),
).pipe(
  Command.withDescription(
    "Save this checkout's dev settings.json (and settings-owned secrets/keybindings/themes, never sqlite DB) to the shared dev baseline.",
  ),
);

const syncCommand = Command.make(
  "sync",
  {
    from: Flag.String("from").pipe(
      Flag.withDescription(
        "Explicit settings source (defaults to ~/.agentrouter-dev-baseline, then main checkout's .agentrouter-runtime in a worktree).",
      ),
      Flag.optional,
      Flag.map(Option.getOrUndefined),
    ),
    to: Flag.String("to").pipe(
      Flag.withDescription(
        "Target dev home directory (defaults to this checkout's .agentrouter-runtime).",
      ),
      Flag.optional,
      Flag.map(Option.getOrUndefined),
    ),
    overwrite: Flag.Boolean("overwrite").pipe(
      Flag.withDescription(
        "Overwrite an existing target settings.json (default true; pass --no-overwrite to keep existing settings).",
      ),
      Flag.withDefault(true),
    ),
  },
  ({ from, to, overwrite }) =>
    Effect.gen(function* () {
      const path = yield* Path.Path;
      const homeDir = yield* HostProcess.HomeDirectory;
      const cwd = yield* HostProcess.WorkingDirectory;
      const rawTo = to?.trim();
      const targetBaseDir =
        rawTo && rawTo.length > 0
          ? rawTo === "~"
            ? path.resolve(homeDir)
            : rawTo.startsWith("~/") || rawTo.startsWith("~\\")
              ? path.resolve(homeDir, rawTo.slice(2))
              : path.resolve(cwd, rawTo)
          : yield* defaultTargetRuntimeDir;
      const source = yield* resolveDevSettingsSeedSource({
        targetBaseDir,
        explicitSource: from,
        cwd,
      });
      if (source === undefined) {
        return yield* new DevSettingsSourceMissingError({
          sourcePath: yield* resolveDefaultDevSettingsBaselineDir(),
        });
      }
      const result = yield* syncDevSettingsFromSource({
        source,
        targetBaseDir,
        overwrite,
      });
      yield* Console.log(formatSummary("Synced dev settings:", result));
    }),
).pipe(
  Command.withDescription(
    "Import dev settings.json (and settings-owned secrets/keybindings/themes, never sqlite DB) into this checkout's isolated dev runtime.",
  ),
);

const devSettingsCli = Command.make("dev-settings").pipe(
  Command.withDescription(
    "Save and sync isolated AgentRouter dev settings baselines without touching runtime databases.",
  ),
  Command.withSubcommands([saveCommand, syncCommand]),
);

const cliRuntimeLayer = Layer.mergeAll(Logger.layer([Logger.consolePretty()]), NodeServices.layer);

if (import.meta.main) {
  Command.run(devSettingsCli, { version: "0.0.0" }).pipe(
    Effect.scoped,
    Effect.provide(cliRuntimeLayer),
    NodeRuntime.runMain,
  );
}
