const MAX_SUMMARY_LENGTH = 72;

const IGNORED_PATH_SEGMENTS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".next",
  ".turbo",
  "coverage",
  "__pycache__",
  ".venv",
]);

const LOCK_FILENAMES = new Set([
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "Cargo.lock",
  "poetry.lock",
  "uv.lock",
]);

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".ico",
  ".bmp",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".mp3",
  ".mp4",
  ".mov",
  ".wav",
  ".sqlite",
  ".db",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".wasm",
]);

const KNOWN_FILE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "readme.md": "项目说明与使用入口文档",
  "agents.md": "Agent 协作规范与工程约定文档",
  "brief.md": "任务背景、目标与交付标准说明",
  "sources.md": "原始参考依据与证据资料汇总",
  "glossary.md": "领域术语与核心概念词典",
  "changelog.md": "版本变更与迭代记录",
  license: "开源软件许可协议",
  dockerfile: "容器镜像构建配置",
  ".gitignore": "Git 忽略文件规则配置",
  ".env.example": "环境变量配置示例模板",
  "tsconfig.json": "TypeScript 编译与路径配置",
  "vite.config.ts": "Vite 构建与开发服务器配置",
};

export interface HeuristicSummaryResult {
  readonly summary: string | null;
  readonly confident: boolean;
  readonly skipLlm: boolean;
}

function truncateSummary(text: string): string {
  const compact = text.replace(/\s+/g, " ").trim();
  if (compact.length <= MAX_SUMMARY_LENGTH) return compact;
  return `${compact.slice(0, MAX_SUMMARY_LENGTH - 1).trimEnd()}…`;
}

function fileExtension(relativePath: string): string {
  const base = relativePath.slice(relativePath.lastIndexOf("/") + 1).toLowerCase();
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot) : "";
}

export function shouldSkipLlmForPath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, "/");
  const segments = normalized.split("/");
  if (segments.some((segment) => IGNORED_PATH_SEGMENTS.has(segment))) return true;
  const base = segments.at(-1) ?? "";
  if (LOCK_FILENAMES.has(base)) return true;
  const ext = fileExtension(normalized);
  if (BINARY_EXTENSIONS.has(ext)) return true;
  return false;
}

function extractFrontmatterSummary(content: string): string | null {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match?.[1]) return null;
  const fieldMatch = match[1].match(/^(?:summary|description)\s*:\s*(.+)$/im);
  if (!fieldMatch?.[1]) return null;
  const cleaned = fieldMatch[1].trim().replace(/^["']|["']$/g, "");
  return cleaned.length > 0 ? truncateSummary(cleaned) : null;
}

function extractMarkdownSummary(content: string): string | null {
  const fm = extractFrontmatterSummary(content);
  if (fm) return fm;
  const stripped = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  const lines = stripped
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("```") && !/^[-=*_]{3,}$/.test(line));
  const heading = lines
    .find((line) => line.startsWith("#"))
    ?.replace(/^#+\s*/, "")
    .trim();
  const paragraph = lines
    .find((line) => !line.startsWith("#") && !line.startsWith(">") && !line.startsWith("|"))
    ?.replace(/^[-*+]\s+/, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .trim();
  if (heading && paragraph && !paragraph.toLowerCase().startsWith(heading.toLowerCase())) {
    return truncateSummary(`${heading}: ${paragraph}`);
  }
  const chosen = paragraph || heading;
  return chosen ? truncateSummary(chosen) : null;
}

function extractJsonSummary(baseName: string, content: string): HeuristicSummaryResult {
  try {
    const parsed: unknown = JSON.parse(content);
    if (Array.isArray(parsed)) {
      const firstObj = parsed.find(
        (item): item is Record<string, unknown> =>
          item !== null && typeof item === "object" && !Array.isArray(item),
      );
      const keys = firstObj ? Object.keys(firstObj).slice(0, 4).join(", ") : "";
      return {
        summary: truncateSummary(
          keys
            ? `包含 ${parsed.length} 条结构化记录（字段: ${keys}）`
            : `包含 ${parsed.length} 项数据的 JSON 数组`,
        ),
        confident: true,
        skipLlm: true,
      };
    }
    if (parsed !== null && typeof parsed === "object") {
      const record = parsed as Record<string, unknown>;
      if (typeof record.description === "string" && record.description.trim()) {
        return { summary: truncateSummary(record.description), confident: true, skipLlm: true };
      }
      if (typeof record.summary === "string" && record.summary.trim()) {
        return { summary: truncateSummary(record.summary), confident: true, skipLlm: true };
      }
      if (baseName === "package.json" && typeof record.name === "string") {
        return {
          summary: truncateSummary(`包配置清单 (${record.name})`),
          confident: true,
          skipLlm: true,
        };
      }
      const keys = Object.keys(record).slice(0, 5).join(", ");
      if (keys) {
        return {
          summary: truncateSummary(`JSON 结构化数据（包含 ${keys}）`),
          confident: false,
          skipLlm: false,
        };
      }
    }
  } catch {
    // Fall through to text heuristics for JSONC / truncated large JSON snippets.
  }
  return { summary: "JSON 配置或结构化数据文件", confident: false, skipLlm: false };
}

function extractCodeCommentSummary(content: string): string | null {
  const trimmed = content.trimStart();
  const jsdoc = trimmed.match(/^\/\*\*([\s\S]*?)\*\//);
  if (jsdoc?.[1]) {
    const firstLine = jsdoc[1]
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\*?\s?/, "").trim())
      .find((line) => line.length > 0 && !line.startsWith("@"));
    if (firstLine) return truncateSummary(firstLine);
  }
  const pyDoc = trimmed.match(/^(?:"""|''')([\s\S]*?)(?:"""|''')/);
  if (pyDoc?.[1]) {
    const firstLine = pyDoc[1]
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0);
    if (firstLine) return truncateSummary(firstLine);
  }
  const lineComment = trimmed.match(/^(?:\/\/|#)\s*([^\n]{6,120})/);
  if (lineComment?.[1] && !lineComment[1].startsWith("!") && !lineComment[1].startsWith("@")) {
    return truncateSummary(lineComment[1]);
  }
  return null;
}

function extractExportedSymbolsSummary(relativePath: string, content: string): string | null {
  const symbols: string[] = [];
  const regex =
    /\bexport\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|interface|type|enum)\s+([A-Za-z0-9_]+)/g;
  for (const match of content.matchAll(regex)) {
    const name = match[1];
    if (name && !symbols.includes(name)) symbols.push(name);
    if (symbols.length >= 3) break;
  }
  if (symbols.length === 0) return null;
  const isTest = /\.(?:test|spec)\.[a-z]+$/i.test(relativePath);
  return truncateSummary(
    isTest ? `测试用例，验证 ${symbols.join("、")}` : `定义并导出 ${symbols.join("、")}`,
  );
}

export function extractHeuristicFileSummary(input: {
  readonly relativePath: string;
  readonly contentSnippet: string | null;
  readonly sizeBytes: number;
}): HeuristicSummaryResult {
  const normalized = input.relativePath.replace(/\\/g, "/");
  const baseName = (normalized.split("/").at(-1) ?? normalized).toLowerCase();
  const ext = fileExtension(normalized);

  if (LOCK_FILENAMES.has(baseName)) {
    return { summary: "依赖版本锁定文件", confident: true, skipLlm: true };
  }
  if (BINARY_EXTENSIONS.has(ext)) {
    const label =
      ext === ".pdf"
        ? "PDF 文档"
        : [".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico"].includes(ext)
          ? "图片资源文件"
          : `${ext.slice(1).toUpperCase()} 二进制文件`;
    return {
      summary: `${label}（约 ${Math.max(1, Math.round(input.sizeBytes / 1024))} KB）`,
      confident: true,
      skipLlm: true,
    };
  }

  const known = KNOWN_FILE_DESCRIPTIONS[baseName];
  const snippet = input.contentSnippet ?? "";

  if (ext === ".md" || ext === ".markdown") {
    const md = extractMarkdownSummary(snippet);
    if (md) return { summary: md, confident: true, skipLlm: true };
    if (known) return { summary: known, confident: true, skipLlm: true };
  }

  if (ext === ".json") {
    const jsonSummary = extractJsonSummary(baseName, snippet);
    if (jsonSummary.confident) return jsonSummary;
    if (known) return { summary: known, confident: true, skipLlm: true };
    return jsonSummary;
  }

  if (ext === ".csv" || ext === ".tsv") {
    const firstLine = snippet.split(/\r?\n/)[0]?.trim();
    if (firstLine) {
      return {
        summary: truncateSummary(`表格数据，列头: ${firstLine}`),
        confident: true,
        skipLlm: true,
      };
    }
  }

  const comment = extractCodeCommentSummary(snippet);
  if (comment) {
    return { summary: comment, confident: true, skipLlm: true };
  }

  if (known) {
    return { summary: known, confident: true, skipLlm: true };
  }

  const exportsSummary = extractExportedSymbolsSummary(normalized, snippet);
  if (exportsSummary) {
    return { summary: exportsSummary, confident: false, skipLlm: shouldSkipLlmForPath(normalized) };
  }

  if (/\.(?:test|spec)\.[a-z]+$/i.test(normalized)) {
    return {
      summary: "自动化单元测试文件",
      confident: false,
      skipLlm: shouldSkipLlmForPath(normalized),
    };
  }

  const firstNonEmpty = snippet
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length >= 4 && !line.startsWith("import ") && !line.startsWith("from "));

  return {
    summary: firstNonEmpty
      ? truncateSummary(firstNonEmpty)
      : `${ext ? ext.slice(1).toUpperCase() : "文本"} 文件`,
    confident: false,
    skipLlm: shouldSkipLlmForPath(normalized),
  };
}
