import type { Root, RootContent } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { formatComposerContextHref, toComposerContextId } from "./composerContextReferences.ts";
import { isRelativeFilePath, parseMarkdownFileLink } from "./markdownLinks.ts";

const parser = unified().use(remarkParse).use(remarkGfm);
const SOURCE_REFERENCE =
  /(?<![\p{L}\p{N}_.:/\\@%+-])([\p{L}\p{N}_.@+-]+(?:\/[\p{L}\p{N}_.@+-]+)*):([1-9]\d*(?:-[1-9]\d*)?(?:,[ \t]*[1-9]\d*(?:-[1-9]\d*)?)*)(?![\p{L}\p{N}_:/\\-]|,[ \t]*\d)/gu;

const WORKSPACE_FILE_CANDIDATE =
  /(?<![\p{L}\p{N}_.:/\\@%+-])(?:([A-Za-z]:[\\/][^\s<>"'`()[\]{},;，。；：、（）【】《》]+?)|(\/(?:Users|home|tmp|var|etc|opt|mnt|Volumes|private|root|usr|srv|workspace|workspaces)\/[^\s<>"'`()[\]{},;，。；：、（）【】《》]+?)|((?:\.\/)?[\p{L}\p{N}_.@+-]+(?:\/[\p{L}\p{N}_.@+-]+)+)|([\p{L}\p{N}_+-]+(?:\.[\p{L}\p{N}_+-]+)*\.[A-Za-z][A-Za-z0-9_-]{0,11}))(?::([1-9]\d*(?:-[1-9]\d*)?(?:,[ \t]*[1-9]\d*(?:-[1-9]\d*)?)*))?(?![\p{L}\p{N}_:/\\-]|\.(?=[\p{L}\p{N}_-])|,[ \t]*\d)/gu;

const KNOWN_FILE_EXTENSIONS = new Set([
  "ts",
  "tsx",
  "mts",
  "cts",
  "js",
  "jsx",
  "mjs",
  "cjs",
  "json",
  "jsonc",
  "jsonl",
  "md",
  "mdx",
  "css",
  "scss",
  "less",
  "html",
  "htm",
  "xml",
  "svg",
  "yml",
  "yaml",
  "toml",
  "sql",
  "sh",
  "bash",
  "zsh",
  "ps1",
  "py",
  "rb",
  "go",
  "rs",
  "java",
  "kt",
  "swift",
  "c",
  "cc",
  "cpp",
  "h",
  "hpp",
  "cs",
  "php",
  "vue",
  "svelte",
  "graphql",
  "gql",
  "prisma",
  "proto",
  "txt",
  "csv",
  "tsv",
  "pdf",
  "lock",
  "env",
  "ini",
  "cfg",
  "conf",
]);

const NON_FILE_TECH_NAMES = new Set([
  "node.js",
  "next.js",
  "nuxt.js",
  "vue.js",
  "react.js",
  "three.js",
  "d3.js",
  "express.js",
  "nest.js",
  "solid.js",
  "svelte.js",
  "alpine.js",
  "chart.js",
  "electron.js",
  "bun.sh",
]);

export const GRAPH_RESULT_FILE_REFERENCE_KIND = "graph-result-file";

export interface GraphResultFileTarget {
  readonly path: string;
  readonly line: number;
}

export interface RenderGraphResultReferencesOptions {
  readonly pinned: boolean;
  readonly workspaceLinks?: boolean;
}

export function graphResultFileLine(text: string, line: number): number | null {
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return line <= lines.length ? line : null;
}

interface LineToken {
  readonly line: number;
  readonly label: string;
}

interface Reference {
  readonly path: string;
  readonly lines: readonly number[];
  readonly lineTokens: readonly LineToken[];
  readonly start: number;
  readonly end: number;
  readonly display: { readonly type: "text" | "code" | "link"; readonly label: string };
}

interface WorkspaceLinkCandidate {
  readonly hrefPath: string;
  readonly lineTokens: readonly LineToken[];
  readonly start: number;
  readonly end: number;
  readonly rawLabel: string;
  readonly isInlineCode: boolean;
}

function parseLineTokens(raw: string): readonly LineToken[] | null {
  const tokens: LineToken[] = [];
  for (const part of raw.split(",")) {
    const label = part.trim();
    const match = /^([1-9]\d*)(?:-([1-9]\d*))?$/.exec(label);
    if (!match?.[1]) return null;
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start) return null;
    tokens.push({ line: start, label });
  }
  return tokens.length > 0 ? tokens : null;
}

function hasKnownFileExtension(path: string): boolean {
  const basename = path.replaceAll("\\", "/").split("/").at(-1) ?? "";
  const dot = basename.lastIndexOf(".");
  if (dot <= 0 || dot === basename.length - 1) return false;
  return KNOWN_FILE_EXTENSIONS.has(basename.slice(dot + 1).toLowerCase());
}

export function isGraphResultFilePath(path: string): boolean {
  return (
    path.length <= 4096 &&
    isRelativeFilePath(path) &&
    !/[:\\\u0000-\u001f\u007f]/.test(path) &&
    path.split("/").every((part) => part !== "" && part !== "." && part !== "..")
  );
}

export function graphResultReferences(markdown: string): readonly Reference[] {
  const references: Reference[] = [];

  const fromPlainText = (text: string, start: number, codeEnd?: number) => {
    for (const match of text.matchAll(SOURCE_REFERENCE)) {
      const renderedPath = match[1]!;
      const lineTokens = parseLineTokens(match[2]!);
      const path = renderedPath.replace(/^\.\//, "");
      if (
        lineTokens === null ||
        !isGraphResultFilePath(path) ||
        parseMarkdownFileLink(`${renderedPath}:1`) === null ||
        (codeEnd !== undefined && match[0] !== text)
      )
        continue;
      references.push({
        path,
        lines: lineTokens.map((token) => token.line),
        lineTokens,
        start: start + match.index,
        end: codeEnd ?? start + match.index + match[0].length,
        display: { type: codeEnd === undefined ? "text" : "code", label: renderedPath },
      });
    }
  };

  const visit = (node: Root | RootContent) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) return;
    if (node.type === "text") return fromPlainText(markdown.slice(start, end), start);
    if (node.type === "inlineCode") return fromPlainText(node.value, start, end);
    if (node.type === "link") {
      if (!/^[^:#?]+#L[1-9]\d*(?:-L[1-9]\d*)?$/.test(node.url)) return;
      const result = parseMarkdownFileLink(node.url);
      const path = result?.path.replace(/^\.\//, "");
      if (
        !path ||
        !isGraphResultFilePath(path) ||
        !result?.line ||
        !Number.isSafeInteger(result.line)
      )
        return;
      const source = markdown.slice(start, end);
      const labelEnd = source.lastIndexOf("](");
      if (!source.startsWith("[") || labelEnd === -1) return;
      references.push({
        path,
        lines: [result.line],
        lineTokens: [{ line: result.line, label: String(result.line) }],
        start,
        end,
        display: { type: "link", label: source.slice(1, labelEnd) },
      });
      return;
    }
    if (node.type !== "linkReference" && "children" in node) node.children.forEach(visit);
  };

  visit(parser.parse(markdown));
  return references;
}

function collectWorkspaceFileCandidates(markdown: string): readonly WorkspaceLinkCandidate[] {
  const candidates: WorkspaceLinkCandidate[] = [];

  const scan = (text: string, start: number, codeEnd?: number) => {
    for (const match of text.matchAll(WORKSPACE_FILE_CANDIDATE)) {
      if (codeEnd !== undefined && match[0] !== text) continue;
      const winAbs = match[1];
      const posixAbs = match[2];
      const relWithSlash = match[3];
      const bareFile = match[4];
      const rawPath = winAbs ?? posixAbs ?? relWithSlash ?? bareFile;
      if (!rawPath) continue;
      const rawLines = match[5];
      const lineTokens = rawLines ? parseLineTokens(rawLines) : [];
      if (lineTokens === null) continue;

      if (winAbs || posixAbs) {
        const normalized = rawPath.replaceAll("\\", "/");
        if (!hasKnownFileExtension(normalized) && lineTokens.length === 0) continue;
        if (parseMarkdownFileLink(normalized) === null) continue;
        candidates.push({
          hrefPath: normalized,
          lineTokens,
          start: start + match.index,
          end: codeEnd ?? start + match.index + match[0].length,
          rawLabel: match[0],
          isInlineCode: codeEnd !== undefined,
        });
        continue;
      }

      if (relWithSlash) {
        const cleanPath = rawPath.replace(/^\.\//, "");
        if (!isGraphResultFilePath(cleanPath)) continue;
        if (!hasKnownFileExtension(cleanPath) && lineTokens.length === 0) continue;
        if (parseMarkdownFileLink(`${cleanPath}${lineTokens.length ? ":1" : ""}`) === null)
          continue;
        candidates.push({
          hrefPath: cleanPath,
          lineTokens,
          start: start + match.index,
          end: codeEnd ?? start + match.index + match[0].length,
          rawLabel: match[0],
          isInlineCode: codeEnd !== undefined,
        });
        continue;
      }

      if (bareFile) {
        if (!hasKnownFileExtension(bareFile)) continue;
        if (lineTokens.length === 0 && NON_FILE_TECH_NAMES.has(bareFile.toLowerCase())) continue;
        if (parseMarkdownFileLink(`${bareFile}${lineTokens.length ? ":1" : ""}`) === null) continue;
        candidates.push({
          hrefPath: bareFile,
          lineTokens,
          start: start + match.index,
          end: codeEnd ?? start + match.index + match[0].length,
          rawLabel: match[0],
          isInlineCode: codeEnd !== undefined,
        });
      }
    }
  };

  const visit = (node: Root | RootContent) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) return;
    if (node.type === "text") return scan(markdown.slice(start, end), start);
    if (node.type === "inlineCode") return scan(node.value, start, end);
    if (node.type === "link" || node.type === "linkReference") return;
    if ("children" in node) node.children.forEach(visit);
  };

  visit(parser.parse(markdown));
  return candidates;
}

function escapeMarkdownLinkLabel(label: string): string {
  return label.replace(/[[\]\\]/g, "\\$&");
}

function formatWorkspaceMarkdownLink(candidate: WorkspaceLinkCandidate): string {
  const { hrefPath, lineTokens, rawLabel } = candidate;
  if (lineTokens.length === 0) {
    return `[${escapeMarkdownLinkLabel(rawLabel)}](<${hrefPath}>)`;
  }
  if (lineTokens.length === 1) {
    return `[${escapeMarkdownLinkLabel(rawLabel)}](<${hrefPath}#L${lineTokens[0]!.line}>)`;
  }
  return lineTokens
    .map(
      ({ line, label }) =>
        `[${escapeMarkdownLinkLabel(`${hrefPath}:${label}`)}](<${hrefPath}#L${line}>)`,
    )
    .join(", ");
}

export function renderGraphResultReferences(
  markdown: string,
  options: boolean | RenderGraphResultReferencesOptions,
) {
  const pinned = typeof options === "boolean" ? options : options.pinned;
  const workspaceLinks = typeof options === "boolean" ? false : options.workspaceLinks === true;
  const references = graphResultReferences(markdown);
  const targets = new Map<string, GraphResultFileTarget>();

  interface Replacement {
    readonly start: number;
    readonly end: number;
    readonly replacement: string;
  }
  const replacements: Replacement[] = [];

  for (const { path, lineTokens, start, end, display } of references) {
    if (pinned) {
      const link = (line: number, label: string, index: number) => {
        const id = toComposerContextId(`${start}-${index}`);
        targets.set(id, { path, line });
        return `[${label}](${formatComposerContextHref(GRAPH_RESULT_FILE_REFERENCE_KIND, id)})`;
      };
      if (display.type === "link") {
        replacements.push({ start, end, replacement: link(lineTokens[0]!.line, display.label, 0) });
      } else {
        const label = display.type === "code" ? `\`${display.label}\`` : display.label;
        replacements.push({
          start,
          end,
          replacement: `${label}:${lineTokens.map(({ line, label: tokenLabel }, index) => link(line, tokenLabel, index)).join(",")}`,
        });
      }
      continue;
    }

    if (!workspaceLinks && display.type === "link") {
      replacements.push({ start, end, replacement: display.label });
    }
  }

  if (workspaceLinks) {
    const occupied = (start: number, end: number) =>
      replacements.some((item) => start < item.end && end > item.start);
    for (const candidate of collectWorkspaceFileCandidates(markdown)) {
      if (occupied(candidate.start, candidate.end)) continue;
      replacements.push({
        start: candidate.start,
        end: candidate.end,
        replacement: formatWorkspaceMarkdownLink(candidate),
      });
    }
  }

  replacements.sort((a, b) => a.start - b.start);
  const segments: string[] = [];
  let offset = 0;
  for (const { start, end, replacement } of replacements) {
    if (start < offset) continue;
    segments.push(markdown.slice(offset, start));
    segments.push(replacement);
    offset = end;
  }
  segments.push(markdown.slice(offset));
  return { markdown: segments.join(""), targets, hasReferences: references.length > 0 };
}
