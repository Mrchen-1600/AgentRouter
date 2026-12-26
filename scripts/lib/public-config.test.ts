// @effect-diagnostics nodeBuiltinImport:off - Tests exercise root env file precedence directly.
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { afterEach, describe, expect, it } from "vite-plus/test";

import { loadRepoEnv } from "./public-config.ts";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    NodeFS.rmSync(directory, { recursive: true, force: true });
  }
});

describe("loadRepoEnv", () => {
  it("applies process, root local, and root precedence in that order", () => {
    const repoRoot = makeTemporaryDirectory();
    NodeFS.writeFileSync(
      NodePath.join(repoRoot, ".env"),
      "AGENTROUTER_APPLE_TEAM_ID=ROOT123456\nAGENTROUTER_LOG_LEVEL=info\n",
    );
    NodeFS.writeFileSync(
      NodePath.join(repoRoot, ".env.local"),
      "AGENTROUTER_APPLE_TEAM_ID=LOCAL12345\n",
    );

    expect(loadRepoEnv({ baseEnv: {}, repoRoot })).toMatchObject({
      AGENTROUTER_APPLE_TEAM_ID: "LOCAL12345",
      AGENTROUTER_LOG_LEVEL: "info",
    });
    expect(
      loadRepoEnv({
        baseEnv: {
          AGENTROUTER_APPLE_TEAM_ID: "CI12345678",
        },
        repoRoot,
      }),
    ).toMatchObject({
      AGENTROUTER_APPLE_TEAM_ID: "CI12345678",
      AGENTROUTER_LOG_LEVEL: "info",
    });
  });
});

function makeTemporaryDirectory() {
  const directory = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "t3code-public-config-"));
  temporaryDirectories.push(directory);
  return directory;
}
