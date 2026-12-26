import * as NodeChildProcess from "node:child_process";
import * as NodeURL from "node:url";
import * as NodePath from "node:path";

const root = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] ?? "dev";
if (!["dev", "dev:desktop", "dev:server", "dev:web"].includes(mode)) {
  throw new Error(`Unsupported AgentRouter development mode: ${mode}`);
}
const runtimeHome = NodePath.join(root, ".agentrouter-runtime");
const extraArgs = process.argv.slice(3).filter((arg) => arg !== "--check");
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) =>
      !name.startsWith("AGENTROUTER_") &&
      !name.startsWith("T3CODE_") &&
      ![
        "ELECTRON_RUN_AS_NODE",
        "VITE_DEV_SERVER_URL",
        "VITE_HTTP_URL",
        "VITE_WS_URL",
        "PORT",
        "HOST",
      ].includes(name),
  ),
);
for (const name of ["AGENTROUTER_DEV_SETTINGS_SOURCE", "AGENTROUTER_DEV_SEED_SETTINGS"]) {
  if (process.env[name] !== undefined) {
    env[name] = process.env[name];
  }
}
Object.assign(env, {
  AGENTROUTER_HOME: runtimeHome,
  AGENTROUTER_DEV_INSTANCE: root,
  AGENTROUTER_DEV_SEED: "0",
  AGENTROUTER_DISABLE_AUTO_UPDATE: "true",
  AGENTROUTER_DESKTOP_APP_USER_MODEL_ID: "ai.agentrouter.harness.dev",
});
const args = ["scripts/dev-runner.ts", mode, "--home-dir", runtimeHome, "--no-seed", ...extraArgs];
if (process.argv.includes("--check")) {
  console.log(
    JSON.stringify({ cwd: root, args, runtimeHome, seed: false, autoUpdate: false }, null, 2),
  );
} else {
  const child = NodeChildProcess.spawn(process.execPath, args, {
    cwd: root,
    env,
    stdio: "inherit",
  });
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
  child.on("error", (error) => {
    console.error(error);
    process.exitCode = 1;
  });
  child.on("exit", (code) => {
    process.exitCode = code ?? 1;
  });
}
