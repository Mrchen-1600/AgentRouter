import {
  VerificationReportFilePayload,
  type CommandVerifierSpec,
  type JsonFieldType,
  type JsonSchemaVerifierSpec,
  type VerificationIssue,
  type VerificationReport,
  type VerifierSpec,
} from "@agentrouter/contracts";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

const MAX_BUFFER_CHARS = 32_000;
const MAX_EXCERPT_CHARS = 4_000;
const DEFAULT_COMMAND_TIMEOUT_SECONDS = 120;

const decodeReportFile = Schema.decodeUnknownEffect(
  Schema.fromJsonString(VerificationReportFilePayload),
);

function appendTail(acc: string, chunk: string): string {
  const combined = acc + chunk;
  return combined.length > MAX_BUFFER_CHARS ? combined.slice(-MAX_BUFFER_CHARS) : combined;
}

function tailExcerpt(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length <= MAX_EXCERPT_CHARS) return trimmed;
  return trimmed.slice(-MAX_EXCERPT_CHARS);
}

function resolveDotPath(root: unknown, dotPath: string): { found: boolean; value: unknown } {
  const segments = dotPath.split(".").filter(Boolean);
  let current: unknown = root;
  for (const segment of segments) {
    if (
      current === null ||
      typeof current !== "object" ||
      Array.isArray(current) ||
      !Object.hasOwn(current, segment)
    ) {
      return { found: false, value: undefined };
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return { found: true, value: current };
}

function matchesJsonFieldType(value: unknown, expected: JsonFieldType): boolean {
  switch (expected) {
    case "array":
      return Array.isArray(value);
    case "object":
      return value !== null && typeof value === "object" && !Array.isArray(value);
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "string":
      return typeof value === "string";
    case "boolean":
      return typeof value === "boolean";
  }
}

function validateJsonDocument(rawText: string, spec: JsonSchemaVerifierSpec): VerificationReport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    return {
      status: "failed",
      summary: `${spec.filePath} 不是合法的 JSON 文件。`,
      issues: [
        {
          code: "invalid_json",
          severity: "error",
          location: spec.filePath,
          message: `JSON 解析失败：${detail.slice(0, 500)}`,
          hint: `修正 ${spec.filePath} 的 JSON 语法错误后重试。`,
        },
      ],
    };
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      status: "failed",
      summary: `${spec.filePath} 顶层必须是 JSON 对象。`,
      issues: [
        {
          code: "invalid_root",
          severity: "error",
          location: spec.filePath,
          message: "顶层结构必须是 JSON 对象（{ ... }）。",
        },
      ],
    };
  }

  const issues: VerificationIssue[] = [];
  for (const field of spec.requiredFields ?? []) {
    const resolved = resolveDotPath(parsed, field);
    if (
      !resolved.found ||
      resolved.value === null ||
      resolved.value === undefined ||
      (typeof resolved.value === "string" && resolved.value.trim() === "")
    ) {
      issues.push({
        code: "missing_field",
        severity: "error",
        location: `${spec.filePath}#${field}`,
        message: `缺少必填字段：${field}`,
        hint: `在 ${spec.filePath} 中补充非空字段 "${field}"。`,
      });
    }
  }
  for (const [field, expectedType] of Object.entries(spec.fieldTypes ?? {})) {
    const resolved = resolveDotPath(parsed, field);
    if (!resolved.found || resolved.value === undefined) continue;
    if (!matchesJsonFieldType(resolved.value, expectedType)) {
      issues.push({
        code: "invalid_type",
        severity: "error",
        location: `${spec.filePath}#${field}`,
        message: `字段 ${field} 类型应为 ${expectedType}。`,
        hint: `将 ${spec.filePath} 中的 "${field}" 修改为 ${expectedType} 类型。`,
      });
    }
  }
  if (spec.disallowUnknownFields) {
    const allowedTopLevel = new Set<string>([
      ...(spec.requiredFields ?? []).map((field) => field.split(".")[0]!),
      ...Object.keys(spec.fieldTypes ?? {}).map((field) => field.split(".")[0]!),
    ]);
    for (const key of Object.keys(parsed as Record<string, unknown>)) {
      if (!allowedTopLevel.has(key)) {
        issues.push({
          code: "unknown_field",
          severity: "error",
          location: `${spec.filePath}#${key}`,
          message: `存在未声明的顶层字段：${key}`,
          hint: `移除 ${spec.filePath} 中的多余字段 "${key}"。`,
        });
      }
    }
  }

  if (issues.length === 0) {
    return {
      status: "passed",
      summary: `${spec.filePath} 通过 JSON 规则校验。`,
      issues: [],
    };
  }
  return {
    status: "failed",
    summary: `${spec.filePath} 校验未通过（${issues.length} 项问题）。`,
    issues: issues.slice(0, 50),
  };
}

export interface VerificationInput {
  readonly cwd: string;
  readonly spec: VerifierSpec;
  readonly env?: Readonly<Record<string, string>>;
}

export class VerificationService extends Context.Service<
  VerificationService,
  {
    readonly verify: (input: VerificationInput) => Effect.Effect<VerificationReport>;
  }
>()("agentrouter/verification/VerificationService") {}

const make = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;

  const verifyJsonSchema = Effect.fn("VerificationService.verifyJsonSchema")(function* (
    cwd: string,
    spec: JsonSchemaVerifierSpec,
  ): Effect.fn.Return<VerificationReport> {
    const startedMs = DateTime.toEpochMillis(yield* DateTime.now);
    const resolvedRoot = yield* fs
      .realPath(cwd)
      .pipe(Effect.orElseSucceed(() => path.resolve(cwd)));
    const candidate = path.resolve(resolvedRoot, spec.filePath);
    const relative = path.relative(resolvedRoot, candidate);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      return {
        status: "error",
        summary: `文件路径越界：${spec.filePath}`,
        issues: [
          {
            code: "path_outside_workspace",
            severity: "error",
            location: spec.filePath,
            message: "JSON 验收文件必须位于当前工作区内。",
          },
        ],
        durationMs: Math.max(0, DateTime.toEpochMillis(yield* DateTime.now) - startedMs),
      };
    }

    const exists = yield* fs.exists(candidate).pipe(Effect.orElseSucceed(() => false));
    if (!exists) {
      return {
        status: "failed",
        summary: `未找到验收目标文件：${spec.filePath}`,
        issues: [
          {
            code: "file_not_found",
            severity: "error",
            location: spec.filePath,
            message: `工作区中不存在文件 ${spec.filePath}。`,
            hint: `请生成 ${spec.filePath} 后重新提交。`,
          },
        ],
        durationMs: Math.max(0, DateTime.toEpochMillis(yield* DateTime.now) - startedMs),
      };
    }

    const realTarget = yield* fs.realPath(candidate).pipe(Effect.orElseSucceed(() => candidate));
    const realRelative = path.relative(resolvedRoot, realTarget);
    if (realRelative.startsWith("..") || path.isAbsolute(realRelative)) {
      return {
        status: "error",
        summary: `文件路径越界：${spec.filePath}`,
        issues: [
          {
            code: "path_outside_workspace",
            severity: "error",
            location: spec.filePath,
            message: "符号链接指向了工作区之外。",
          },
        ],
        durationMs: Math.max(0, DateTime.toEpochMillis(yield* DateTime.now) - startedMs),
      };
    }

    const content = yield* fs.readFileString(realTarget).pipe(Effect.option);
    const durationMs = Math.max(0, DateTime.toEpochMillis(yield* DateTime.now) - startedMs);
    if (Option.isNone(content)) {
      return {
        status: "error",
        summary: `无法读取文件：${spec.filePath}`,
        issues: [
          {
            code: "read_failed",
            severity: "error",
            location: spec.filePath,
            message: `读取 ${spec.filePath} 失败。`,
          },
        ],
        durationMs,
      };
    }
    return { ...validateJsonDocument(content.value, spec), durationMs };
  });

  const verifyCommand = Effect.fn("VerificationService.verifyCommand")(function* (
    cwd: string,
    spec: CommandVerifierSpec,
    extraEnv?: Readonly<Record<string, string>>,
  ): Effect.fn.Return<VerificationReport> {
    const startedMs = DateTime.toEpochMillis(yield* DateTime.now);
    const timeoutSeconds = spec.timeoutSeconds ?? DEFAULT_COMMAND_TIMEOUT_SECONDS;

    const result = yield* Effect.scoped(
      Effect.gen(function* () {
        const tempDir = yield* fs
          .makeTempDirectoryScoped({ prefix: "agentrouter-verify-" })
          .pipe(Effect.option);
        const reportPath = Option.isSome(tempDir) ? path.join(tempDir.value, "report.json") : "";

        const useDirectArgs = spec.args !== undefined;
        const command = ChildProcess.make(spec.command, spec.args ?? [], {
          cwd,
          shell: !useDirectArgs,
          extendEnv: true,
          stdin: "ignore",
          stdout: "pipe",
          stderr: "pipe",
          forceKillAfter: "5 seconds",
          env: {
            ...extraEnv,
            AGENTROUTER_CWD: cwd,
            ...(reportPath ? { AGENTROUTER_VERIFY_REPORT_PATH: reportPath } : {}),
          },
        });

        const handle = yield* spawner.spawn(command);
        const stdoutFiber = yield* handle.stdout.pipe(
          Stream.decodeText(),
          Stream.runFold(() => "", appendTail),
          Effect.orElseSucceed(() => ""),
          Effect.forkChild({ startImmediately: true }),
        );
        const stderrFiber = yield* handle.stderr.pipe(
          Stream.decodeText(),
          Stream.runFold(() => "", appendTail),
          Effect.orElseSucceed(() => ""),
          Effect.forkChild({ startImmediately: true }),
        );
        const exitCode = Number(yield* handle.exitCode);
        const stdoutText = yield* Fiber.join(stdoutFiber).pipe(Effect.orElseSucceed(() => ""));
        const stderrText = yield* Fiber.join(stderrFiber).pipe(Effect.orElseSucceed(() => ""));

        let parsedFile: VerificationReportFilePayload | null = null;
        if (reportPath) {
          const rawReport = yield* fs.readFileString(reportPath).pipe(Effect.option);
          if (Option.isSome(rawReport) && rawReport.value.trim().length > 0) {
            parsedFile = yield* decodeReportFile(rawReport.value).pipe(
              Effect.orElseSucceed(() => null),
            );
          }
        }
        return { exitCode, stdoutText, stderrText, parsedFile };
      }),
    ).pipe(
      Effect.timeoutOption(`${timeoutSeconds} seconds`),
      Effect.catchCause((cause) =>
        Effect.logWarning("Verification command failed to spawn", {
          command: spec.command,
          cause,
        }).pipe(Effect.as("spawn_error" as const)),
      ),
    );

    const durationMs = Math.max(0, DateTime.toEpochMillis(yield* DateTime.now) - startedMs);

    if (result === "spawn_error") {
      return {
        status: "error",
        summary: "验收命令启动失败，请检查命令名称和本地运行环境。",
        issues: [
          {
            code: "spawn_error",
            severity: "error",
            message: `无法启动命令：${spec.command}`,
          },
        ],
        exitCode: null,
        durationMs,
      };
    }

    if (Option.isNone(result)) {
      return {
        status: "error",
        summary: `验收命令执行超时（超过 ${timeoutSeconds} 秒）。`,
        issues: [
          {
            code: "timeout",
            severity: "error",
            message: `命令在 ${timeoutSeconds} 秒内未结束，已自动终止。`,
          },
        ],
        exitCode: null,
        durationMs,
      };
    }

    const { exitCode, stdoutText, stderrText, parsedFile } = result.value;
    const stdoutExcerpt = tailExcerpt(stdoutText);
    const stderrExcerpt = tailExcerpt(stderrText);
    const fallbackStatus = exitCode === 0 ? ("passed" as const) : ("failed" as const);
    const status = parsedFile?.status ?? fallbackStatus;
    const fileIssues = parsedFile?.issues ?? [];

    const issues: VerificationIssue[] =
      fileIssues.length > 0
        ? [...fileIssues]
        : status === "passed"
          ? []
          : [
              {
                code: "command_failed",
                severity: "error",
                message:
                  stderrExcerpt || stdoutExcerpt
                    ? `命令退出码 ${exitCode}：\n${(stderrExcerpt || stdoutExcerpt).slice(-1800)}`
                    : `命令退出码 ${exitCode}，无输出日志。`,
              },
            ];

    const summary =
      parsedFile?.summary?.trim() ||
      (status === "passed"
        ? `命令检查通过（耗时 ${durationMs}ms）。`
        : `命令检查未通过（退出码 ${exitCode}）。`);

    return {
      status,
      summary: summary.slice(0, 1000),
      issues: issues.slice(0, 50),
      exitCode,
      durationMs,
      ...(stdoutExcerpt ? { stdoutExcerpt } : {}),
      ...(stderrExcerpt ? { stderrExcerpt } : {}),
    };
  });

  const verify: VerificationService["Service"]["verify"] = Effect.fn("VerificationService.verify")(
    function* (input) {
      if (input.spec.kind === "json_schema") {
        return yield* verifyJsonSchema(input.cwd, input.spec);
      }
      return yield* verifyCommand(input.cwd, input.spec, input.env);
    },
  );

  return VerificationService.of({ verify });
});

export const layer = Layer.effect(VerificationService, make);
