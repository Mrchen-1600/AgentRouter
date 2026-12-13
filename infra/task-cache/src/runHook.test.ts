// @effect-diagnostics nodeBuiltinImport:off - exercises the real native runner and local HTTP collector.
import * as NodeChildProcess from "node:child_process";
import * as NodeDiagnosticsChannel from "node:diagnostics_channel";
import * as NodeFSP from "node:fs/promises";
import * as NodeHttp from "node:http";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import { expect, it, vi } from "vite-plus/test";
import startRunHook from "./runHook.ts";

async function setupCheckout(root: string, endpoint: string) {
  const cache = NodePath.join(root, "infra/task-cache");
  await NodeFSP.mkdir(cache, { recursive: true });
  const scripts = NodePath.join(cache, "scripts");
  await Promise.all([
    NodeFSP.writeFile(NodePath.join(root, "package.json"), '{"type":"module"}\n'),
    NodeFSP.writeFile(NodePath.join(root, ".task-cache.json"), JSON.stringify({ endpoint })),
    NodeFSP.cp(new URL("../scripts/", import.meta.url), scripts, { recursive: true }),
    NodeFSP.cp(new URL("./", import.meta.url), NodePath.join(cache, "src"), { recursive: true }),
  ]);
  return {
    install: NodePath.join(scripts, "install.ts"),
    installCi: NodePath.join(scripts, "install-ci.ts"),
  };
}

function setupEnvironment(home: string, overrides: NodeJS.ProcessEnv = {}) {
  return {
    ...process.env,
    HOME: home,
    NODE_OPTIONS: "",
    VITE_PLUS_HOME: "",
    BASH_ENV: undefined,
    ...overrides,
  };
}

it("sends telemetry from a detached flusher that the task runner does not wait for", async () => {
  const root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "task-cache-flusher-"));
  const reports: string[] = [];
  let finishReturned!: () => void;
  const returned = new Promise<void>((resolve) => {
    finishReturned = resolve;
  });
  let disconnected = false;
  const server = NodeHttp.createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    reports.push(body);
    await returned;
    disconnected = response.destroyed;
    response.writeHead(204).end();
  });
  // The hook detaches and unrefs its flusher, so only this channel lets cleanup wait for it.
  const flushers: Promise<void>[] = [];
  const onSpawn = (message: unknown) => {
    const { process: flusher } = message as { process: NodeChildProcess.ChildProcess };
    flushers.push(new Promise((resolve) => flusher.once("close", () => resolve())));
  };
  NodeDiagnosticsChannel.subscribe("child_process", onSpawn);
  try {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing HTTP address");
    const endpoint = `http://127.0.0.1:${address.port}/projects/test`;
    await NodeFSP.writeFile(NodePath.join(root, ".task-cache.json"), JSON.stringify({ endpoint }));
    await NodeFSP.mkdir(NodePath.join(root, ".config/agentrouter-task-cache"), { recursive: true });
    await NodeFSP.writeFile(
      NodePath.join(root, ".config/agentrouter-task-cache/credentials.json"),
      JSON.stringify({ [endpoint]: { name: "maria", token: "secret" } }),
    );
    vi.stubEnv("HOME", root);
    vi.stubEnv("GITHUB_ACTIONS", undefined);
    vi.stubEnv("T3_TASK_CACHE_TELEMETRY", undefined);
    vi.stubEnv("VITE_CACHE_PATH", undefined);
    const finish = startRunHook({ root });
    const summary = NodePath.join(root, "node_modules/.vite/task-cache/run/last-summary.json");
    await NodeFSP.mkdir(NodePath.dirname(summary), { recursive: true });
    await NodeFSP.writeFile(
      summary,
      JSON.stringify({
        tasks: [{ package_name: "fixture", task_name: "build", result: { Spawned: {} } }],
      }),
    );
    await finish?.();
    finishReturned();
    await Promise.all(flushers);
    expect(flushers).toHaveLength(1);
    expect(reports.map((report) => JSON.parse(report).tasks)).toEqual([
      [{ package: "fixture", task: "build", source: "executed", savedMs: 0 }],
    ]);
    expect(disconnected).toBe(false);
  } finally {
    finishReturned();
    await Promise.all(flushers);
    NodeDiagnosticsChannel.unsubscribe("child_process", onSpawn);
    vi.unstubAllEnvs();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await NodeFSP.rm(root, { recursive: true, force: true });
  }
});

it("rejects invalid setup credentials before installing anything and never prints the token", async () => {
  const root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "task-cache-setup-"));
  const home = NodePath.join(root, "home");
  const token = "private-credential-that-must-not-appear-in-output";
  const server = NodeHttp.createServer((_request, response) => response.writeHead(401).end());
  try {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing HTTP address");
    const endpoint = `http://127.0.0.1:${address.port}/projects/test`;
    const { install } = await setupCheckout(NodePath.join(root, "checkout"), endpoint);
    await NodeFSP.mkdir(home);
    const result = await new Promise<{ code: number | null; output: string }>((resolve, reject) => {
      const child = NodeChildProcess.spawn(process.execPath, [install, "--non-interactive"], {
        env: setupEnvironment(home, {
          T3_CACHE_SETUP_URL: endpoint,
          T3_CACHE_SETUP_NAME: "maria",
          T3_CACHE_SETUP_TOKEN: token,
        }),
        stdio: ["ignore", "pipe", "pipe"],
      });
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += chunk;
      });
      child.stderr.on("data", (chunk) => {
        output += chunk;
      });
      child.once("error", reject);
      child.once("close", (code) => resolve({ code, output }));
    });
    expect(result.code).not.toBe(0);
    expect(result.output).toContain("Credential verification failed (401)");
    expect(result.output).not.toContain(token);
    expect(await NodeFSP.readdir(home)).toEqual([]);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await NodeFSP.rm(root, { recursive: true, force: true });
  }
});

it("does not start telemetry or create local state without cache credentials", async () => {
  const root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "task-cache-unconfigured-"));
  try {
    await NodeFSP.writeFile(
      NodePath.join(root, ".task-cache.json"),
      JSON.stringify({ endpoint: "https://cache.invalid/projects/test" }),
    );
    const hook = new URL("./runHook.ts", import.meta.url).href;
    const output = await new Promise<string>((resolve, reject) => {
      const child = NodeChildProcess.spawn(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import start from ${JSON.stringify(hook)}; const finish = start({ root: process.cwd() }); if (finish !== undefined) process.exit(1);`,
        ],
        {
          cwd: root,
          env: { ...process.env, HOME: root, VP_REMOTE_CACHE_URL: "" },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += chunk;
      });
      child.stderr.on("data", (chunk) => {
        output += chunk;
      });
      child.once("error", reject);
      child.once("close", (code) =>
        code === 0 ? resolve(output) : reject(new Error(output || `Exited ${code}`)),
      );
    });
    expect(output).toBe("");
    expect(await NodeFSP.readdir(root)).toEqual([".task-cache.json"]);
  } finally {
    await NodeFSP.rm(root, { recursive: true, force: true });
  }
});

it("installs without masking .profile and configures CI through bash", async () => {
  const root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "task-cache-login-"));
  const home = NodePath.join(root, "home");
  const server = NodeHttp.createServer((_request, response) => response.writeHead(204).end());
  const run = (args: string[], env: NodeJS.ProcessEnv) =>
    new Promise<string>((resolve, reject) => {
      const child = NodeChildProcess.spawn(args[0]!, args.slice(1), {
        env: setupEnvironment(home, env),
        stdio: ["ignore", "pipe", "pipe"],
      });
      let output = "";
      child.stdout.on("data", (chunk) => {
        output += chunk;
      });
      child.stderr.on("data", (chunk) => {
        output += chunk;
      });
      child.once("error", reject);
      child.once("close", (code) => (code === 0 ? resolve(output) : reject(new Error(output))));
    });
  try {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing HTTP address");
    const endpoint = `http://127.0.0.1:${address.port}/projects/test`;
    const { install, installCi } = await setupCheckout(NodePath.join(root, "checkout"), endpoint);
    await NodeFSP.mkdir(home);
    await NodeFSP.writeFile(NodePath.join(home, ".profile"), "export EXISTING_PROFILE=preserved\n");
    await NodeFSP.mkdir(NodePath.join(home, ".config/agentrouter-task-cache"), { recursive: true });
    await NodeFSP.writeFile(
      NodePath.join(home, ".config/agentrouter-task-cache/credentials.json"),
      "{partial",
    );
    await run([process.execPath, install, "--non-interactive"], {
      T3_CACHE_SETUP_URL: endpoint,
      T3_CACHE_SETUP_NAME: "maria",
      T3_CACHE_SETUP_TOKEN: "test-credential-for-isolated-http-server",
    });
    expect(await NodeFSP.readdir(home)).not.toContain(".bash_profile");
    expect(await NodeFSP.readFile(NodePath.join(home, ".profile"), "utf8")).toContain(
      "EXISTING_PROFILE=preserved",
    );
    const githubEnv = NodePath.join(home, "github-env");
    await run([process.execPath, installCi], {
      T3_TASK_CACHE_READ_TOKEN: "read-only-fixture-token-01234567890123456789",
      GITHUB_REPOSITORY: "raylee-ai/agentrouter",
      GITHUB_ACTIONS: "true",
      GITHUB_ENV: githubEnv,
      RUNNER_TEMP: home,
    });
    const values = await NodeFSP.readFile(githubEnv, "utf8");
    expect(values).not.toContain("\nNODE_OPTIONS=");
    const bashEnv = values
      .split("\n")
      .find((line) => line.startsWith("BASH_ENV="))
      ?.slice(9);
    const output = await run(["bash", "-c", 'printf "%s" "$NODE_OPTIONS"'], { BASH_ENV: bashEnv });
    expect(output).toContain("--import=file:");
    expect(output).toContain("/infra/task-cache/src/preload.mjs");
    await NodeFSP.rm(NodePath.join(home, ".local/share/agentrouter-task-cache/preload.mjs"));
    const missing = await run(["bash", "-c", `node -e 'console.log("missing preload is safe")'`], {
      BASH_ENV: NodePath.join(home, ".config/agentrouter-task-cache/env"),
    });
    expect(missing).toContain("missing preload is safe");

    await NodeFSP.writeFile(
      NodePath.join(home, ".bash_profile"),
      '. "$HOME/.config/agentrouter-task-cache/env"\n',
    );
    await run([process.execPath, install, "--uninstall"], {});
    expect(await NodeFSP.readdir(home)).not.toContain(".bash_profile");
    expect(
      await NodeFSP.readdir(NodePath.join(home, ".local/share/agentrouter-task-cache")),
    ).toEqual(["preload.mjs"]);
    expect(await NodeFSP.readFile(NodePath.join(home, ".profile"), "utf8")).not.toContain(
      "agentrouter-task-cache/env",
    );
    expect(
      await NodeFSP.readdir(NodePath.join(home, ".config/agentrouter-task-cache")),
    ).not.toContain("credentials.json");
    const remaining = await run(
      [
        process.execPath,
        "--import",
        NodePath.join(home, ".local/share/agentrouter-task-cache/preload.mjs"),
        "-e",
        'console.log("node survives uninstall")',
      ],
      {},
    );
    expect(remaining).toContain("node survives uninstall");
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await NodeFSP.rm(root, { recursive: true, force: true });
  }
});

it("does not send an old endpoint's token after changing the URL interactively", async () => {
  const root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "task-cache-endpoint-"));
  const requests: string[] = [];
  const server = NodeHttp.createServer((request, response) => {
    requests.push(request.headers.authorization || "");
    response.writeHead(401).end();
  });
  try {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Missing HTTP address");
    const nested = NodePath.join(root, "nested");
    await NodeFSP.mkdir(nested);
    await NodeFSP.writeFile(
      NodePath.join(nested, "package.json"),
      JSON.stringify({ name: "nested", scripts: { build: 'node -e "console.log(8)"' } }),
    );
    await NodeFSP.writeFile(NodePath.join(nested, "pnpm-workspace.yaml"), "packages: []\n");
    const endpoint = `http://127.0.0.1:${address.port}/projects/test`;
    const { install } = await setupCheckout(root, endpoint);
    await NodeFSP.mkdir(NodePath.join(root, ".config/agentrouter-task-cache"), { recursive: true });
    await NodeFSP.writeFile(
      NodePath.join(root, ".config/agentrouter-task-cache/credentials.json"),
      JSON.stringify({
        [endpoint]: { name: "maria", token: "different-saved-endpoint-credential" },
      }),
    );
    const result = await new Promise<{ code: number | null; output: string }>((resolve, reject) => {
      const child = NodeChildProcess.spawn(process.execPath, [install], {
        env: setupEnvironment(root, {
          T3_CACHE_SETUP_URL: "https://old.example",
          T3_CACHE_SETUP_NAME: "maria",
          T3_CACHE_SETUP_TOKEN: "old-endpoint-token-must-not-be-forwarded",
        }),
        stdio: ["pipe", "pipe", "pipe"],
      });
      let output = "";
      let sentUrl = false;
      let sentName = false;
      child.stdout.on("data", (chunk) => {
        output += chunk;
        if (!sentUrl && output.includes("Cache URL")) {
          sentUrl = true;
          child.stdin.write(endpoint + "\n");
        }
        if (!sentName && output.includes("Developer name")) {
          sentName = true;
          child.stdin.write("\n");
        }
      });
      child.stderr.on("data", (chunk) => {
        output += chunk;
      });
      child.once("error", reject);
      child.once("close", (code) => resolve({ code, output }));
    });
    expect(result.code).not.toBe(0);
    expect(result.output).toContain("Use T3_CACHE_SETUP_TOKEN");
    expect(requests).toEqual([]);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await NodeFSP.rm(root, { recursive: true, force: true });
  }
});

it("rejects non-loopback HTTP before transmitting a setup credential", async () => {
  const root = await NodeFSP.mkdtemp(NodePath.join(NodeOS.tmpdir(), "task-cache-http-"));
  const home = NodePath.join(root, "home");
  try {
    const { install } = await setupCheckout(
      NodePath.join(root, "checkout"),
      "https://cache.invalid/projects/test",
    );
    await NodeFSP.mkdir(home);
    const output = await new Promise<string>((resolve) => {
      NodeChildProcess.execFile(
        process.execPath,
        [install, "--non-interactive"],
        {
          env: setupEnvironment(home, {
            T3_CACHE_SETUP_URL: "http://cache.invalid/projects/test",
            T3_CACHE_SETUP_NAME: "maria",
            T3_CACHE_SETUP_TOKEN: "test-credential-that-must-not-be-transmitted",
          }),
        },
        (_error, stdout, stderr) => resolve(stdout + stderr),
      );
    });
    expect(output).toContain("Use an HTTPS cache endpoint");
    expect(await NodeFSP.readdir(home)).toEqual([]);
  } finally {
    await NodeFSP.rm(root, { recursive: true, force: true });
  }
});
