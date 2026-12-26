// @effect-diagnostics nodeBuiltinImport:off - constructs temporary filesystem fixtures.
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as HostProcess from "@agentrouter/shared/HostProcess";
import { assert, describe, it } from "@effect/vitest";
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import * as Effect from "effect/Effect";

import {
  DEFAULT_DEV_SETTINGS_BASELINE_DIR_NAME,
  isSettingsOwnedSecretFilename,
  resolveDevSettingsSeedSource,
  syncDevSettingsFromSource,
} from "./dev-settings-baseline.ts";

const makeTempFixture = Effect.acquireRelease(
  Effect.sync(() => NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "ar-dev-settings-"))),
  (root) => Effect.sync(() => NodeFS.rmSync(root, { recursive: true, force: true })),
);

const writeJson = (filePath: string, value: unknown) => {
  NodeFS.mkdirSync(NodePath.dirname(filePath), { recursive: true });
  NodeFS.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

const writeFile = (filePath: string, content: string) => {
  NodeFS.mkdirSync(NodePath.dirname(filePath), { recursive: true });
  NodeFS.writeFileSync(filePath, content, "utf8");
};

describe("dev-settings-baseline", () => {
  describe("isSettingsOwnedSecretFilename", () => {
    it("allows settings-owned secret prefixes and excludes server identity/auth keys", () => {
      assert.isTrue(isSettingsOwnedSecretFilename("provider-config-codex-apiKey.bin"));
      assert.isTrue(isSettingsOwnedSecretFilename("provider-env-claude-token.bin"));
      assert.isTrue(isSettingsOwnedSecretFilename("source-control-github-tokens.bin"));
      assert.isTrue(isSettingsOwnedSecretFilename("usage-limit-source-main.bin"));
      assert.isTrue(isSettingsOwnedSecretFilename("voice-cloud-openai.bin"));
      assert.isTrue(isSettingsOwnedSecretFilename("outbound-notifications-webhook.bin"));
      assert.isFalse(isSettingsOwnedSecretFilename("session-signing-key.bin"));
      assert.isFalse(isSettingsOwnedSecretFilename("mcp-oauth-signing-key.bin"));
      assert.isFalse(isSettingsOwnedSecretFilename("cloud-link-ed25519-key-pair.bin"));
      assert.isFalse(isSettingsOwnedSecretFilename("provider-config-codex.txt"));
    });
  });

  describe("resolveDevSettingsSeedSource", () => {
    it.effect(
      "prefers explicit source, then shared baseline, then main checkout dev runtime, and never production ~/.agentrouter",
      () =>
        Effect.gen(function* () {
          const root = yield* makeTempFixture;
          const home = NodePath.join(root, "home");
          const mainRepo = NodePath.join(root, "main-repo");
          const worktree = NodePath.join(root, "wt-feat");
          const targetBaseDir = NodePath.join(worktree, ".agentrouter-runtime");

          const gitDir = NodePath.join(mainRepo, ".git", "worktrees", "wt-feat");
          NodeFS.mkdirSync(gitDir, { recursive: true });
          NodeFS.mkdirSync(worktree, { recursive: true });
          NodeFS.writeFileSync(NodePath.join(gitDir, "commondir"), "../..\n");
          NodeFS.writeFileSync(NodePath.join(worktree, ".git"), `gitdir: ${gitDir}\n`);

          // Production home exists but must never be auto-selected.
          writeJson(NodePath.join(home, ".agentrouter", "userdata", "settings.json"), {
            defaultRuntimeMode: "approval-required",
          });

          const provide = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
            effect.pipe(
              Effect.provideService(HostProcess.HomeDirectory, home),
              Effect.provideService(HostProcess.WorkingDirectory, worktree),
              Effect.provideService(HostProcess.Platform, "linux"),
              Effect.provide(NodeServices.layer),
            );

          assert.equal(
            yield* provide(resolveDevSettingsSeedSource({ targetBaseDir, cwd: worktree })),
            undefined,
          );

          // Main checkout dev runtime is discovered automatically inside a linked worktree.
          const mainSettings = NodePath.join(
            mainRepo,
            ".agentrouter-runtime",
            "userdata",
            "settings.json",
          );
          writeJson(mainSettings, { defaultRuntimeMode: "full-access" });
          const fromMain = yield* provide(
            resolveDevSettingsSeedSource({ targetBaseDir, cwd: worktree }),
          );
          assert.equal(fromMain?.origin, "main-checkout");
          assert.equal(fromMain?.settingsPath, NodePath.resolve(mainSettings));

          // Shared dev baseline outranks main checkout when present.
          const baselineSettings = NodePath.join(
            home,
            DEFAULT_DEV_SETTINGS_BASELINE_DIR_NAME,
            "userdata",
            "settings.json",
          );
          writeJson(baselineSettings, { defaultRuntimeMode: "auto-accept-edits" });
          const fromBaseline = yield* provide(
            resolveDevSettingsSeedSource({ targetBaseDir, cwd: worktree }),
          );
          assert.equal(fromBaseline?.origin, "shared-baseline");
          assert.equal(fromBaseline?.settingsPath, NodePath.resolve(baselineSettings));

          // Explicit source outranks everything and accepts a bare JSON file.
          const explicitFile = NodePath.join(root, "custom-baseline.json");
          writeJson(explicitFile, { defaultTheme: "nord" });
          const fromExplicit = yield* provide(
            resolveDevSettingsSeedSource({
              targetBaseDir,
              explicitSource: explicitFile,
              cwd: worktree,
            }),
          );
          assert.equal(fromExplicit?.origin, "explicit");
          assert.equal(fromExplicit?.settingsPath, NodePath.resolve(explicitFile));
          assert.equal(fromExplicit?.stateDir, undefined);
        }).pipe(Effect.scoped),
    );
  });

  describe("syncDevSettingsFromSource", () => {
    it.effect(
      "copies settings, keybindings, themes, and settings-owned secrets while excluding sqlite DB and server auth keys",
      () =>
        Effect.gen(function* () {
          const root = yield* makeTempFixture;
          const home = NodePath.join(root, "home");
          const sourceHome = NodePath.join(root, "source-runtime");
          const targetHome = NodePath.join(root, "target-runtime");
          const sourceState = NodePath.join(sourceHome, "userdata");
          const targetState = NodePath.join(targetHome, "userdata");

          writeJson(NodePath.join(sourceState, "settings.json"), {
            defaultRuntimeMode: "full-access",
            providerInstances: {
              codex: { driver: "codex", enabled: true, config: {} },
            },
          });
          writeJson(NodePath.join(sourceState, "keybindings.json"), [
            { key: "mod+k", command: "x" },
          ]);
          writeJson(NodePath.join(sourceState, "themes", "custom.json"), { name: "custom" });
          writeFile(
            NodePath.join(sourceState, "secrets", "provider-config-codex-apiKey.bin"),
            "sk-dev-provider",
          );
          writeFile(
            NodePath.join(sourceState, "secrets", "provider-env-codex-TOKEN.bin"),
            "env-dev-token",
          );
          // Excluded sensitive/runtime state:
          writeFile(
            NodePath.join(sourceState, "secrets", "session-signing-key.bin"),
            "do-not-copy",
          );
          writeFile(NodePath.join(sourceState, "secrets", "cloud-link-ed25519-key-pair.bin"), "no");
          writeFile(NodePath.join(sourceState, "statev2.sqlite"), "production-db-content");
          writeFile(NodePath.join(sourceState, "environment-id"), "env-source-id");

          const result = yield* syncDevSettingsFromSource({
            source: {
              settingsPath: NodePath.join(sourceState, "settings.json"),
              stateDir: sourceState,
              origin: "main-checkout",
            },
            targetBaseDir: targetHome,
            overwrite: false,
          }).pipe(
            Effect.provide(NodeServices.layer),
            Effect.provideService(HostProcess.HomeDirectory, home),
            Effect.provideService(HostProcess.Platform, "linux"),
          );

          assert.equal(result.status, "seeded");
          assert.isTrue(result.copiedKeybindings);
          assert.equal(result.copiedSecrets, 2);
          assert.equal(result.copiedThemes, 1);

          assert.deepStrictEqual(
            JSON.parse(NodeFS.readFileSync(NodePath.join(targetState, "settings.json"), "utf8")),
            {
              defaultRuntimeMode: "full-access",
              providerInstances: {
                codex: { driver: "codex", enabled: true, config: {} },
              },
            },
          );
          assert.equal(
            NodeFS.readFileSync(
              NodePath.join(targetState, "secrets", "provider-config-codex-apiKey.bin"),
              "utf8",
            ),
            "sk-dev-provider",
          );
          assert.equal(
            NodeFS.readFileSync(
              NodePath.join(targetState, "secrets", "provider-env-codex-TOKEN.bin"),
              "utf8",
            ),
            "env-dev-token",
          );
          assert.isFalse(
            NodeFS.existsSync(NodePath.join(targetState, "secrets", "session-signing-key.bin")),
          );
          assert.isFalse(
            NodeFS.existsSync(
              NodePath.join(targetState, "secrets", "cloud-link-ed25519-key-pair.bin"),
            ),
          );
          assert.isFalse(NodeFS.existsSync(NodePath.join(targetState, "statev2.sqlite")));
          assert.isFalse(NodeFS.existsSync(NodePath.join(targetState, "environment-id")));

          // Existing target settings are preserved when overwrite is false.
          writeJson(NodePath.join(targetState, "settings.json"), {
            defaultRuntimeMode: "approval-required",
          });
          const skipped = yield* syncDevSettingsFromSource({
            source: {
              settingsPath: NodePath.join(sourceState, "settings.json"),
              stateDir: sourceState,
              origin: "main-checkout",
            },
            targetBaseDir: targetHome,
            overwrite: false,
          }).pipe(
            Effect.provide(NodeServices.layer),
            Effect.provideService(HostProcess.HomeDirectory, home),
            Effect.provideService(HostProcess.Platform, "linux"),
          );
          assert.equal(skipped.status, "skipped-existing");
          assert.deepStrictEqual(
            JSON.parse(NodeFS.readFileSync(NodePath.join(targetState, "settings.json"), "utf8")),
            { defaultRuntimeMode: "approval-required" },
          );
        }).pipe(Effect.scoped),
    );

    it.effect("refuses to write into the production ~/.agentrouter home", () =>
      Effect.gen(function* () {
        const root = yield* makeTempFixture;
        const home = NodePath.join(root, "home");
        const sourceSettings = NodePath.join(root, "baseline.json");
        writeJson(sourceSettings, { defaultTheme: "light" });

        const error = yield* syncDevSettingsFromSource({
          source: { settingsPath: sourceSettings, stateDir: undefined, origin: "explicit" },
          targetBaseDir: NodePath.join(home, ".agentrouter"),
          overwrite: true,
        }).pipe(
          Effect.provide(NodeServices.layer),
          Effect.provideService(HostProcess.HomeDirectory, home),
          Effect.provideService(HostProcess.Platform, "linux"),
          Effect.flip,
        );

        assert.equal(error._tag, "DevSettingsSharedHomeError");
      }).pipe(Effect.scoped),
    );

    it.effect("rejects malformed or non-object settings.json before writing", () =>
      Effect.gen(function* () {
        const root = yield* makeTempFixture;
        const home = NodePath.join(root, "home");
        const badFile = NodePath.join(root, "bad.json");
        const targetHome = NodePath.join(root, "target-runtime");
        writeFile(badFile, '["not-an-object"]\n');

        const error = yield* syncDevSettingsFromSource({
          source: { settingsPath: badFile, stateDir: undefined, origin: "explicit" },
          targetBaseDir: targetHome,
          overwrite: true,
        }).pipe(
          Effect.provide(NodeServices.layer),
          Effect.provideService(HostProcess.HomeDirectory, home),
          Effect.provideService(HostProcess.Platform, "linux"),
          Effect.flip,
        );

        assert.equal(error._tag, "DevSettingsInvalidJsonError");
        assert.isFalse(NodeFS.existsSync(NodePath.join(targetHome, "userdata", "settings.json")));
      }).pipe(Effect.scoped),
    );
  });
});
