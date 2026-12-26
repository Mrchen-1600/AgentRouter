import { writeFileStringAtomically } from "@agentrouter/shared/atomicWrite";
import { resolveGitMainWorktreePath } from "@agentrouter/shared/devHome";
import * as HostProcess from "@agentrouter/shared/HostProcess";
import { normalizeProjectPathForComparison } from "@agentrouter/shared/path";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

export const DEFAULT_DEV_SETTINGS_BASELINE_DIR_NAME = ".agentrouter-dev-baseline";

/**
 * Settings-owned secret prefixes matching `apps/server/src/settingsSecrets.ts` and
 * `sourceControlHostSecrets.ts`. Server identity, session, OAuth, and cloud-link keys stay excluded.
 */
const SETTINGS_SECRET_PREFIXES = [
  "provider-config-",
  "provider-env-",
  "source-control-",
  "usage-limit-source-",
  "device-host-",
  "simlock-device-host-",
  "voice-cloud-",
  "outbound-notifications-",
] as const;

export function isSettingsOwnedSecretFilename(filename: string): boolean {
  if (!filename.endsWith(".bin")) {
    return false;
  }
  return SETTINGS_SECRET_PREFIXES.some((prefix) => filename.startsWith(prefix));
}

class DevSettingsSharedHomeError extends Schema.TaggedError<DevSettingsSharedHomeError>()(
  "DevSettingsSharedHomeError",
  {
    targetPath: Schema.String,
  },
) {
  override get message(): string {
    return `Refusing to write dev settings into the shared production home '${this.targetPath}'. Use an isolated dev runtime directory or baseline path.`;
  }
}

export class DevSettingsSourceMissingError extends Schema.TaggedError<DevSettingsSourceMissingError>()(
  "DevSettingsSourceMissingError",
  {
    sourcePath: Schema.String,
  },
) {
  override get message(): string {
    return `No dev settings baseline found at '${this.sourcePath}'.`;
  }
}

class DevSettingsInvalidJsonError extends Schema.TaggedError<DevSettingsInvalidJsonError>()(
  "DevSettingsInvalidJsonError",
  {
    filePath: Schema.String,
    reason: Schema.String,
  },
) {
  override get message(): string {
    return `Dev settings file '${this.filePath}' is not a valid JSON object: ${this.reason}`;
  }
}

class DevSettingsIoError extends Schema.TaggedError<DevSettingsIoError>()("DevSettingsIoError", {
  operation: Schema.String,
  filePath: Schema.String,
  cause: Schema.Defect(),
}) {
  override get message(): string {
    return `Failed to ${this.operation} '${this.filePath}'.`;
  }
}

interface ResolvedDevSettingsSource {
  readonly settingsPath: string;
  readonly stateDir: string | undefined;
  readonly origin: "explicit" | "shared-baseline" | "main-checkout";
}

export interface SyncDevSettingsResult {
  readonly status: "seeded" | "skipped-existing" | "skipped-same-source";
  readonly sourceSettingsPath: string;
  readonly targetSettingsPath: string;
  readonly origin: ResolvedDevSettingsSource["origin"];
  readonly copiedKeybindings: boolean;
  readonly copiedSecrets: number;
  readonly copiedThemes: number;
}

const expandUserPath = Effect.fn("devSettingsBaseline.expandUserPath")(function* (rawPath: string) {
  const path = yield* Path.Path;
  const homeDir = yield* HostProcess.HomeDirectory;
  const cwd = yield* HostProcess.WorkingDirectory;
  const trimmed = rawPath.trim();
  if (trimmed === "~") {
    return path.resolve(homeDir);
  }
  if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
    return path.resolve(homeDir, trimmed.slice(2));
  }
  return path.resolve(cwd, trimmed);
});

const canonicalCompareKey = Effect.fn("devSettingsBaseline.canonicalCompareKey")(function* (
  filePath: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const resolved = yield* fs
    .realPath(filePath)
    .pipe(Effect.orElseSucceed(() => path.resolve(filePath)));
  return normalizeProjectPathForComparison(resolved);
});

const isSymlink = Effect.fn("devSettingsBaseline.isSymlink")(function* (filePath: string) {
  const fs = yield* FileSystem.FileSystem;
  return yield* fs.readLink(filePath).pipe(
    Effect.as(true),
    Effect.orElseSucceed(() => false),
  );
});

const isRegularFile = Effect.fn("devSettingsBaseline.isRegularFile")(function* (filePath: string) {
  const fs = yield* FileSystem.FileSystem;
  if (yield* isSymlink(filePath)) {
    return false;
  }
  const info = yield* fs.stat(filePath).pipe(Effect.option);
  return Option.isSome(info) && info.value.type === "File";
});

const isWithinDirectory = (candidateKey: string, rootKey: string): boolean => {
  if (candidateKey === rootKey) {
    return true;
  }
  const withSlash = rootKey.endsWith("/") || rootKey.endsWith("\\") ? rootKey : `${rootKey}/`;
  const withBackslash = rootKey.endsWith("/") || rootKey.endsWith("\\") ? rootKey : `${rootKey}\\`;
  return candidateKey.startsWith(withSlash) || candidateKey.startsWith(withBackslash);
};

const resolveProductionAgentRouterHome = Effect.fn(
  "devSettingsBaseline.resolveProductionAgentRouterHome",
)(function* () {
  const path = yield* Path.Path;
  const homeDir = yield* HostProcess.HomeDirectory;
  return path.join(homeDir, ".agentrouter");
});

export const resolveDefaultDevSettingsBaselineDir = Effect.fn(
  "devSettingsBaseline.resolveDefaultDevSettingsBaselineDir",
)(function* () {
  const path = yield* Path.Path;
  const homeDir = yield* HostProcess.HomeDirectory;
  return path.join(homeDir, DEFAULT_DEV_SETTINGS_BASELINE_DIR_NAME);
});

const decodeJsonObject = Schema.decodeUnknownEffect(
  Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)),
);
const decodeAnyJson = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown));

export const resolveSettingsSourceCandidate = Effect.fn(
  "devSettingsBaseline.resolveSettingsSourceCandidate",
)(function* (candidatePath: string, origin: ResolvedDevSettingsSource["origin"]) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const resolved = yield* expandUserPath(candidatePath);
  const info = yield* fs.stat(resolved).pipe(Effect.option);
  if (Option.isNone(info)) {
    return undefined;
  }
  if (info.value.type === "File") {
    return {
      settingsPath: resolved,
      stateDir: path.basename(resolved) === "settings.json" ? path.dirname(resolved) : undefined,
      origin,
    };
  }
  if (info.value.type !== "Directory") {
    return undefined;
  }

  const directSettings = path.join(resolved, "settings.json");
  const directInfo = yield* fs.stat(directSettings).pipe(Effect.option);
  if (Option.isSome(directInfo) && directInfo.value.type === "File") {
    return { settingsPath: directSettings, stateDir: resolved, origin };
  }

  const userdataDir = path.join(resolved, "userdata");
  const userdataSettings = path.join(userdataDir, "settings.json");
  const userdataInfo = yield* fs.stat(userdataSettings).pipe(Effect.option);
  if (Option.isSome(userdataInfo) && userdataInfo.value.type === "File") {
    return { settingsPath: userdataSettings, stateDir: userdataDir, origin };
  }

  return undefined;
});

/**
 * Discovers the settings baseline for an isolated dev home. Never auto-reads production
 * `~/.agentrouter`; callers must pass `--settings-source` explicitly to opt in.
 */
export const resolveDevSettingsSeedSource = Effect.fn(
  "devSettingsBaseline.resolveDevSettingsSeedSource",
)(function* (input: {
  readonly targetBaseDir: string;
  readonly explicitSource?: string | undefined;
  readonly cwd?: string | undefined;
}) {
  const path = yield* Path.Path;
  const targetSettingsPath = path.join(
    path.resolve(input.targetBaseDir),
    "userdata",
    "settings.json",
  );
  const targetKey = yield* canonicalCompareKey(targetSettingsPath);

  const explicit = input.explicitSource?.trim();
  if (explicit && explicit.length > 0) {
    const resolved = yield* resolveSettingsSourceCandidate(explicit, "explicit");
    if (resolved === undefined) {
      return yield* new DevSettingsSourceMissingError({ sourcePath: explicit });
    }
    return resolved;
  }

  const candidates: Array<{
    readonly candidatePath: string;
    readonly origin: ResolvedDevSettingsSource["origin"];
  }> = [
    {
      candidatePath: yield* resolveDefaultDevSettingsBaselineDir(),
      origin: "shared-baseline",
    },
  ];

  const effectiveCwd = input.cwd ?? (yield* HostProcess.WorkingDirectory);
  const mainCheckout = yield* resolveGitMainWorktreePath(effectiveCwd);
  if (mainCheckout !== undefined) {
    candidates.push(
      { candidatePath: path.join(mainCheckout, ".agentrouter-runtime"), origin: "main-checkout" },
      { candidatePath: path.join(mainCheckout, ".agentrouter"), origin: "main-checkout" },
    );
  }

  for (const candidate of candidates) {
    const resolved = yield* resolveSettingsSourceCandidate(
      candidate.candidatePath,
      candidate.origin,
    );
    if (resolved === undefined) {
      continue;
    }
    const sourceKey = yield* canonicalCompareKey(resolved.settingsPath);
    if (sourceKey === targetKey) {
      continue;
    }
    return resolved;
  }

  return undefined;
});

const validateJsonObject = Effect.fn("devSettingsBaseline.validateJsonObject")(function* (
  filePath: string,
  contents: string,
) {
  yield* decodeJsonObject(contents).pipe(
    Effect.mapError(
      (cause) =>
        new DevSettingsInvalidJsonError({
          filePath,
          reason: cause.message,
        }),
    ),
  );
  return contents;
});

const writeBinaryFileWithMode = Effect.fn("devSettingsBaseline.writeBinaryFileWithMode")(function* (
  filePath: string,
  bytes: Uint8Array,
  mode: number,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fs.makeDirectory(path.dirname(filePath), { recursive: true });
  yield* fs.writeFile(filePath, bytes);
  yield* fs.chmod(filePath, mode).pipe(Effect.ignore);
});

export const syncDevSettingsFromSource = Effect.fn("devSettingsBaseline.syncDevSettingsFromSource")(
  function* (input: {
    readonly source: ResolvedDevSettingsSource;
    readonly targetBaseDir: string;
    readonly overwrite: boolean;
  }) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const resolvedTargetBase = path.resolve(input.targetBaseDir);
    const productionHome = yield* resolveProductionAgentRouterHome();
    const targetBaseKey = yield* canonicalCompareKey(resolvedTargetBase);
    const productionHomeKey = yield* canonicalCompareKey(productionHome);
    if (isWithinDirectory(targetBaseKey, productionHomeKey)) {
      return yield* new DevSettingsSharedHomeError({ targetPath: resolvedTargetBase });
    }

    const targetStateDir = path.join(resolvedTargetBase, "userdata");
    const targetSettingsPath = path.join(targetStateDir, "settings.json");

    const sourceKey = yield* canonicalCompareKey(input.source.settingsPath);
    const targetKey = yield* canonicalCompareKey(targetSettingsPath);
    if (sourceKey === targetKey) {
      return {
        status: "skipped-same-source",
        sourceSettingsPath: input.source.settingsPath,
        targetSettingsPath,
        origin: input.source.origin,
        copiedKeybindings: false,
        copiedSecrets: 0,
        copiedThemes: 0,
      } satisfies SyncDevSettingsResult;
    }

    const targetExists = yield* fs
      .exists(targetSettingsPath)
      .pipe(Effect.orElseSucceed(() => false));
    if (targetExists && !input.overwrite) {
      return {
        status: "skipped-existing",
        sourceSettingsPath: input.source.settingsPath,
        targetSettingsPath,
        origin: input.source.origin,
        copiedKeybindings: false,
        copiedSecrets: 0,
        copiedThemes: 0,
      } satisfies SyncDevSettingsResult;
    }

    const rawSettings = yield* fs.readFileString(input.source.settingsPath).pipe(
      Effect.mapError(
        (cause) =>
          new DevSettingsIoError({
            operation: "read",
            filePath: input.source.settingsPath,
            cause,
          }),
      ),
    );
    yield* validateJsonObject(input.source.settingsPath, rawSettings);

    yield* fs.makeDirectory(targetStateDir, { recursive: true }).pipe(
      Effect.mapError(
        (cause) =>
          new DevSettingsIoError({
            operation: "create directory",
            filePath: targetStateDir,
            cause,
          }),
      ),
    );
    yield* fs.chmod(targetStateDir, 0o700).pipe(Effect.ignore);

    yield* writeFileStringAtomically({
      filePath: targetSettingsPath,
      contents: rawSettings,
    }).pipe(
      Effect.mapError(
        (cause) =>
          new DevSettingsIoError({
            operation: "write",
            filePath: targetSettingsPath,
            cause,
          }),
      ),
    );

    let copiedKeybindings = false;
    let copiedSecrets = 0;
    let copiedThemes = 0;

    if (input.source.stateDir !== undefined) {
      const sourceKeybindingsPath = path.join(input.source.stateDir, "keybindings.json");
      const targetKeybindingsPath = path.join(targetStateDir, "keybindings.json");
      const targetKeybindingsExists = yield* fs
        .exists(targetKeybindingsPath)
        .pipe(Effect.orElseSucceed(() => false));
      if (
        (input.overwrite || !targetKeybindingsExists) &&
        (yield* isRegularFile(sourceKeybindingsPath))
      ) {
        const rawKeybindings = yield* fs.readFileString(sourceKeybindingsPath).pipe(Effect.option);
        if (Option.isSome(rawKeybindings)) {
          const validKeybindings = yield* decodeAnyJson(rawKeybindings.value).pipe(
            Effect.as(true),
            Effect.orElseSucceed(() => false),
          );
          if (validKeybindings) {
            yield* writeFileStringAtomically({
              filePath: targetKeybindingsPath,
              contents: rawKeybindings.value,
            }).pipe(
              Effect.mapError(
                (cause) =>
                  new DevSettingsIoError({
                    operation: "write",
                    filePath: targetKeybindingsPath,
                    cause,
                  }),
              ),
            );
            copiedKeybindings = true;
          }
        }
      }

      const sourceSecretsDir = path.join(input.source.stateDir, "secrets");
      const targetSecretsDir = path.join(targetStateDir, "secrets");
      const secretEntries = yield* fs
        .readDirectory(sourceSecretsDir)
        .pipe(Effect.orElseSucceed(() => [] as Array<string>));
      const eligibleSecrets = secretEntries.filter(isSettingsOwnedSecretFilename).toSorted();
      if (eligibleSecrets.length > 0) {
        yield* fs.makeDirectory(targetSecretsDir, { recursive: true }).pipe(
          Effect.mapError(
            (cause) =>
              new DevSettingsIoError({
                operation: "create directory",
                filePath: targetSecretsDir,
                cause,
              }),
          ),
        );
        yield* fs.chmod(targetSecretsDir, 0o700).pipe(Effect.ignore);
      }
      for (const entry of eligibleSecrets) {
        const sourceSecretPath = path.join(sourceSecretsDir, entry);
        const targetSecretPath = path.join(targetSecretsDir, entry);
        if (!(yield* isRegularFile(sourceSecretPath))) {
          continue;
        }
        const secretExists = yield* fs
          .exists(targetSecretPath)
          .pipe(Effect.orElseSucceed(() => false));
        if (secretExists && !input.overwrite) {
          continue;
        }
        const bytes = yield* fs.readFile(sourceSecretPath).pipe(
          Effect.mapError(
            (cause) =>
              new DevSettingsIoError({
                operation: "read",
                filePath: sourceSecretPath,
                cause,
              }),
          ),
        );
        yield* writeBinaryFileWithMode(targetSecretPath, bytes, 0o600).pipe(
          Effect.mapError(
            (cause) =>
              new DevSettingsIoError({
                operation: "write",
                filePath: targetSecretPath,
                cause,
              }),
          ),
        );
        copiedSecrets += 1;
      }

      const sourceThemesDir = path.join(input.source.stateDir, "themes");
      const targetThemesDir = path.join(targetStateDir, "themes");
      const themeEntries = yield* fs
        .readDirectory(sourceThemesDir)
        .pipe(Effect.orElseSucceed(() => [] as Array<string>));
      const eligibleThemes = themeEntries.filter((name) => name.endsWith(".json")).toSorted();
      for (const entry of eligibleThemes) {
        const sourceThemePath = path.join(sourceThemesDir, entry);
        const targetThemePath = path.join(targetThemesDir, entry);
        if (!(yield* isRegularFile(sourceThemePath))) {
          continue;
        }
        const themeExists = yield* fs
          .exists(targetThemePath)
          .pipe(Effect.orElseSucceed(() => false));
        if (themeExists && !input.overwrite) {
          continue;
        }
        const rawTheme = yield* fs.readFileString(sourceThemePath).pipe(Effect.option);
        if (Option.isNone(rawTheme)) {
          continue;
        }
        yield* writeFileStringAtomically({
          filePath: targetThemePath,
          contents: rawTheme.value,
        }).pipe(
          Effect.mapError(
            (cause) =>
              new DevSettingsIoError({
                operation: "write",
                filePath: targetThemePath,
                cause,
              }),
          ),
        );
        copiedThemes += 1;
      }
    }

    return {
      status: "seeded",
      sourceSettingsPath: input.source.settingsPath,
      targetSettingsPath,
      origin: input.source.origin,
      copiedKeybindings,
      copiedSecrets,
      copiedThemes,
    } satisfies SyncDevSettingsResult;
  },
);
