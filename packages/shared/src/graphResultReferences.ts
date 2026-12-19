import type { Root, RootContent } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { formatComposerContextHref, toComposerContextId } from "./composerContextReferences.ts";
import { isRelativeFilePath, parseMarkdownFileLink } from "./markdownLinks.ts";

const parser = unified().use(remarkParse).use(remarkGfm);
const SOURCE_REFERENCE =
  /(?<![\p{L}\p{N}_.:/\\@%+-])([\p{L}\p{N}_.@+-]+(?:\/[\p{L}\p{N}_.@+-]+)*):([1-9]\d*(?:,[ \t]*[1-9]\d*)*)(?![\p{L}\p{N}_:/\\-]|,[ \t]*\d)/gu;

export const GRAPH_RESULT_FILE_REFERENCE_KIND = "graph-result-file";

export interface GraphResultFileTarget {
  readonly path: string;
  readonly line: number;
}

export function graphResultFileLine(text: string, line: number): number | null {
  const lines = text.split(/\r\n|\n|\r/);
  if (lines.length > 1 && lines.at(-1) === "") lines.pop();
  return line <= lines.length ? line : null;
}

interface Reference {
  readonly path: string;
  readonly lines: readonly number[];
  readonly start: number;
  readonly end: number;
  readonly display: { readonly type: "text" | "code" | "link"; readonly label: string };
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
      const lines = match[2]!.split(",").map(Number);
      const path = renderedPath.replace(/^\.\//, "");
      if (
        !isGraphResultFilePath(path) ||
        parseMarkdownFileLink(`${renderedPath}:1`) === null ||
        !lines.every(Number.isSafeInteger) ||
        (codeEnd !== undefined && match[0] !== text)
      )
        continue;
      references.push({
        path,
        lines,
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
      if (!/^[^:#?]+#L[1-9]\d*$/.test(node.url)) return;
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

export function renderGraphResultReferences(markdown: string, enabled: boolean) {
  const references = graphResultReferences(markdown);
  const targets = new Map<string, GraphResultFileTarget>();
  const segments: string[] = [];
  let offset = 0;
  for (const { path, lines, start, end, display } of references) {
    if (!enabled && display.type !== "link") continue;
    segments.push(markdown.slice(offset, start));
    const link = (line: number, label: string, index: number) => {
      const id = toComposerContextId(`${start}-${index}`);
      targets.set(id, { path, line });
      return `[${label}](${formatComposerContextHref(GRAPH_RESULT_FILE_REFERENCE_KIND, id)})`;
    };
    if (display.type === "link") {
      segments.push(enabled ? link(lines[0]!, display.label, 0) : display.label);
    } else {
      const label = display.type === "code" ? `\`${display.label}\`` : display.label;
      segments.push(
        `${label}:${lines.map((line, index) => link(line, String(line), index)).join(",")}`,
      );
    }
    offset = end;
  }
  segments.push(markdown.slice(offset));
  return { markdown: segments.join(""), targets, hasReferences: references.length > 0 };
}
