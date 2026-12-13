import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

import {
  LEGACY_PROJECT_FILE_NAME,
  AGENTROUTER_PROJECT_FILE_NAME,
  type AgentRouterProjectFile,
} from "@agentrouter/contracts";
import { AgentRouterProjectFileFromJson } from "@agentrouter/shared/agentrouterProjectFile";

const decodeAgentRouterProjectFileJson = Schema.decodeEffect(AgentRouterProjectFileFromJson);

export class AgentRouterProjectFileLoadError extends Schema.TaggedError<AgentRouterProjectFileLoadError>()(
  "AgentRouterProjectFileLoadError",
  {
    operation: Schema.Literals(["read", "decode"]),
    workspaceRoot: Schema.String,
    filePath: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to ${this.operation} ${AGENTROUTER_PROJECT_FILE_NAME} at ${this.filePath}.`;
  }
}

export class AgentRouterProjectFileLoader extends Context.Service<
  AgentRouterProjectFileLoader,
  {
    /** Never fails; missing/unreadable/invalid files return none, with warnings for invalid files. */
    readonly load: (workspaceRoot: string) => Effect.Effect<Option.Option<AgentRouterProjectFile>>;
  }
>()("agentrouter/project/AgentRouterProjectFileLoader") {}

const logAgentRouterProjectFileLoadError = (error: AgentRouterProjectFileLoadError) =>
  Effect.logWarning(error).pipe(
    Effect.annotateLogs({
      operation: error.operation,
      workspaceRoot: error.workspaceRoot,
      filePath: error.filePath,
      errorTag: error._tag,
    }),
  );

/** Prefer the AgentRouter config, including when it is invalid. Only absence enables the legacy name. */
export const readProjectConfig = Effect.fn("readProjectConfig")(function* (
  fs: FileSystem.FileSystem,
  path: Path.Path,
  workspaceRoot: string,
) {
  const read = (name: string) => {
    const filePath = path.join(workspaceRoot, name);
    return fs.readFileString(filePath).pipe(Effect.map((contents) => ({ contents, filePath })));
  };
  return yield* read(AGENTROUTER_PROJECT_FILE_NAME).pipe(
    Effect.catchIf(
      (error) => error.reason._tag === "NotFound",
      () => read(LEGACY_PROJECT_FILE_NAME),
    ),
  );
});

/** @public */
export const make = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const load: AgentRouterProjectFileLoader["Service"]["load"] = Effect.fn(
    "AgentRouterProjectFileLoader.load",
  )(function* (workspaceRoot) {
    const filePath = path.join(workspaceRoot, AGENTROUTER_PROJECT_FILE_NAME);
    const raw = yield* readProjectConfig(fs, path, workspaceRoot).pipe(
      Effect.asSome,
      Effect.catchTags({
        PlatformError: (error) =>
          error.reason._tag === "NotFound"
            ? Effect.succeed(Option.none<{ contents: string; filePath: string }>())
            : logAgentRouterProjectFileLoadError(
                new AgentRouterProjectFileLoadError({
                  operation: "read",
                  workspaceRoot,
                  filePath,
                  cause: error,
                }),
              ).pipe(Effect.as(Option.none<{ contents: string; filePath: string }>())),
      }),
    );
    if (Option.isNone(raw)) {
      return Option.none<AgentRouterProjectFile>();
    }
    return yield* decodeAgentRouterProjectFileJson(raw.value.contents).pipe(
      Effect.asSome,
      Effect.catchTags({
        SchemaError: (error) =>
          logAgentRouterProjectFileLoadError(
            new AgentRouterProjectFileLoadError({
              operation: "decode",
              workspaceRoot,
              filePath: raw.value.filePath,
              cause: error,
            }),
          ).pipe(Effect.as(Option.none<AgentRouterProjectFile>())),
      }),
    );
  });

  return AgentRouterProjectFileLoader.of({ load });
});

export const layer = Layer.effect(AgentRouterProjectFileLoader, make);
