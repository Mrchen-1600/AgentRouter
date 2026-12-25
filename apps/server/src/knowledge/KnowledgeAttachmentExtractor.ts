import * as NodeZlib from "node:zlib";

const MAX_EXTRACTED_TEXT_CHARS = 32_000;
const MAX_SUMMARY_CHARS = 96;
const MAX_ZIP_XML_ENTRIES = 64;
const MAX_ZIP_ENTRY_UNCOMPRESSED_BYTES = 4 * 1024 * 1024;
const MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES = 16 * 1024 * 1024;

const TEXT_EXTENSIONS = new Set([
  ".md",
  ".markdown",
  ".txt",
  ".json",
  ".yaml",
  ".yml",
  ".toml",
  ".xml",
  ".csv",
  ".tsv",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".go",
  ".rs",
  ".java",
  ".kt",
  ".rb",
  ".php",
  ".sh",
  ".sql",
  ".html",
  ".css",
  ".scss",
  ".env",
  ".ini",
  ".conf",
  ".graphql",
  ".proto",
]);

const CODE_FENCE_BY_EXT: Readonly<Record<string, string>> = {
  ".json": "json",
  ".yaml": "yaml",
  ".yml": "yaml",
  ".toml": "toml",
  ".xml": "xml",
  ".csv": "csv",
  ".ts": "ts",
  ".tsx": "tsx",
  ".js": "js",
  ".jsx": "jsx",
  ".py": "python",
  ".go": "go",
  ".rs": "rust",
  ".sql": "sql",
  ".sh": "sh",
  ".html": "html",
  ".css": "css",
};

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);

export interface ExtractedUploadContent {
  readonly kind: "markdown" | "attachment-note";
  readonly title: string;
  readonly summary: string;
  readonly content: string;
  readonly mimeType: string;
  readonly keepAttachment: boolean;
}

function fileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : "";
}

function baseTitleFromFileName(fileName: string): string {
  const trimmed = fileName.trim();
  const dot = trimmed.lastIndexOf(".");
  const stem = dot > 0 ? trimmed.slice(0, dot) : trimmed;
  return stem.replace(/[_-]+/g, " ").trim() || trimmed || "Untitled";
}

function inferMimeType(fileName: string, provided?: string): string {
  const cleaned = provided?.trim();
  if (cleaned) return cleaned;
  const ext = fileExtension(fileName);
  switch (ext) {
    case ".md":
    case ".markdown":
      return "text/markdown";
    case ".txt":
      return "text/plain";
    case ".json":
      return "application/json";
    case ".yaml":
    case ".yml":
      return "application/yaml";
    case ".csv":
      return "text/csv";
    case ".pdf":
      return "application/pdf";
    case ".docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case ".xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

function truncateText(text: string, maxChars: number): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

export function extractQuickSummary(title: string, content: string): string {
  const withoutFrontmatter = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  const lines = withoutFrontmatter
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("```") && !/^[-=*_]{3,}$/.test(line));

  const firstBodyLine = lines.find((line) => !line.startsWith("#"));
  const candidate = firstBodyLine ?? lines[0]?.replace(/^#+\s*/, "") ?? title;
  const cleaned = candidate
    .replace(/^[-*+]\s+/, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[`*_~]/g, "");
  return truncateText(cleaned || title, MAX_SUMMARY_CHARS);
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)));
}

function readZipXmlEntries(bytes: Uint8Array, wantedPrefixes: readonly string[]): string[] {
  const buf = Buffer.from(bytes);
  // Locate End of Central Directory (EOCD) signature 0x06054b50 from the tail.
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65_557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return [];

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cursor = buf.readUInt32LE(eocdOffset + 16);
  const texts: string[] = [];
  let totalDecodedBytes = 0;

  for (
    let i = 0;
    i < totalEntries &&
    cursor + 46 <= buf.length &&
    texts.length < MAX_ZIP_XML_ENTRIES &&
    totalDecodedBytes < MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES;
    i++
  ) {
    if (buf.readUInt32LE(cursor) !== 0x02014b50) break;
    const compression = buf.readUInt16LE(cursor + 10);
    const compressedSize = buf.readUInt32LE(cursor + 20);
    const nameLen = buf.readUInt16LE(cursor + 28);
    const extraLen = buf.readUInt16LE(cursor + 30);
    const commentLen = buf.readUInt16LE(cursor + 32);
    const localHeaderOffset = buf.readUInt32LE(cursor + 42);
    const entryName = buf.toString("utf8", cursor + 46, cursor + 46 + nameLen);
    cursor += 46 + nameLen + extraLen + commentLen;

    if (
      !wantedPrefixes.some((prefix) => entryName.startsWith(prefix) && entryName.endsWith(".xml"))
    ) {
      continue;
    }
    if (localHeaderOffset + 30 > buf.length) continue;
    if (buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) continue;
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buf.length) continue;

    const remainingBudget = Math.min(
      MAX_ZIP_ENTRY_UNCOMPRESSED_BYTES,
      MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES - totalDecodedBytes,
    );
    const slice = buf.subarray(dataStart, dataEnd);
    try {
      const raw =
        compression === 0
          ? slice.byteLength <= remainingBudget
            ? slice
            : null
          : compression === 8
            ? NodeZlib.inflateRawSync(slice, { maxOutputLength: remainingBudget })
            : null;
      if (raw) {
        totalDecodedBytes += raw.byteLength;
        texts.push(raw.toString("utf8"));
      }
    } catch {
      // Ignore malformed or over-budget zip members and continue extracting remaining members.
    }
  }

  return texts;
}

function extractDocxText(bytes: Uint8Array): string {
  const xmlParts = readZipXmlEntries(bytes, ["word/document", "word/header", "word/footer"]);
  if (xmlParts.length === 0) return "";
  const lines: string[] = [];
  for (const xml of xmlParts) {
    const paragraphs = xml.split(/<\/w:p>/);
    for (const paragraph of paragraphs) {
      const text = decodeXmlEntities(paragraph.replace(/<[^>]+>/g, " "))
        .replace(/\s+/g, " ")
        .trim();
      if (text) lines.push(text);
    }
  }
  return lines.join("\n").slice(0, MAX_EXTRACTED_TEXT_CHARS);
}

function extractXlsxText(bytes: Uint8Array): string {
  const xmlParts = readZipXmlEntries(bytes, ["xl/sharedStrings", "xl/worksheets/sheet"]);
  if (xmlParts.length === 0) return "";
  const chunks: string[] = [];
  for (const xml of xmlParts) {
    const matches = xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g);
    for (const match of matches) {
      const value = decodeXmlEntities(match[1] ?? "").trim();
      if (value) chunks.push(value);
    }
  }
  return chunks.join(" | ").slice(0, MAX_EXTRACTED_TEXT_CHARS);
}

function extractPdfTextSnippet(bytes: Uint8Array): string {
  const latin = Buffer.from(bytes).toString("latin1");
  const fragments: string[] = [];
  const matches = latin.matchAll(/\(([^()\\]{3,160})\)\s*Tj/g);
  for (const match of matches) {
    const raw = (match[1] ?? "").replace(/[^\x20-\x7e\u00a0-\u00ff]/g, " ").trim();
    if (raw.length >= 3) fragments.push(raw);
    if (fragments.join(" ").length >= MAX_EXTRACTED_TEXT_CHARS) break;
  }
  return fragments.join("\n").slice(0, MAX_EXTRACTED_TEXT_CHARS);
}

export function extractUploadedKnowledge(input: {
  readonly fileName: string;
  readonly mimeType?: string | undefined;
  readonly bytes: Uint8Array;
  readonly providedTitle?: string | undefined;
  readonly providedSummary?: string | undefined;
}): ExtractedUploadContent {
  const ext = fileExtension(input.fileName);
  const mimeType = inferMimeType(input.fileName, input.mimeType);
  const title = input.providedTitle?.trim() || baseTitleFromFileName(input.fileName);

  if (TEXT_EXTENSIONS.has(ext) || mimeType.startsWith("text/")) {
    const rawText = Buffer.from(input.bytes).toString("utf8");
    const fence = CODE_FENCE_BY_EXT[ext];
    const content =
      ext === ".md" || ext === ".markdown" || ext === ".txt"
        ? rawText
        : fence
          ? `# ${title}\n\n来源文件：\`${input.fileName}\`\n\n\`\`\`${fence}\n${rawText}\n\`\`\`\n`
          : rawText;
    const summary = input.providedSummary?.trim() || extractQuickSummary(title, rawText);
    return {
      kind: "markdown",
      title,
      summary,
      content,
      mimeType,
      keepAttachment: false,
    };
  }

  let extracted = "";
  let kindDescription = "附件文档";
  if (ext === ".docx") {
    extracted = extractDocxText(input.bytes);
    kindDescription = "Word 文档 (.docx)";
  } else if (ext === ".xlsx") {
    extracted = extractXlsxText(input.bytes);
    kindDescription = "Excel 表格 (.xlsx)";
  } else if (ext === ".pdf") {
    extracted = extractPdfTextSnippet(input.bytes);
    kindDescription = "PDF 文档 (.pdf)";
  } else if (IMAGE_EXTENSIONS.has(ext) || mimeType.startsWith("image/")) {
    kindDescription = `图片附件 (${mimeType})`;
  }

  const sizeKb = Math.max(1, Math.round(input.bytes.byteLength / 1024));
  const body = extracted
    ? `# ${title}\n\n> 原始附件：\`${input.fileName}\`（${kindDescription}，约 ${sizeKb} KB）\n\n## 提取内容\n\n${extracted}\n`
    : `# ${title}\n\n> 原始附件：\`${input.fileName}\`（${kindDescription}，约 ${sizeKb} KB）\n\n此附件已保存至受管知识库，可下载原件或在此补充关键业务说明供主/子 Agent 查阅。\n`;

  const summary =
    input.providedSummary?.trim() ||
    (extracted
      ? extractQuickSummary(title, extracted)
      : `${kindDescription}附件：${input.fileName}（约 ${sizeKb} KB）`);

  return {
    kind: "attachment-note",
    title,
    summary,
    content: body,
    mimeType,
    keepAttachment: true,
  };
}
