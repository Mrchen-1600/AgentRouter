import type { KnowledgeEntrySummary, KnowledgeScope } from "@agentrouter/contracts";

const NOISE_PATH_SEGMENTS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".turbo",
  "coverage",
  ".cache",
  ".agentrouter-runtime",
  "vendor",
  "target",
  "__pycache__",
  ".venv",
]);

const GENERIC_TOP_LEVEL_DIRS = new Set(["src", "apps", "packages", "lib", "app", "tests", "test"]);

const CJK_RUN_PATTERN =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu;
const ASCII_RUN_PATTERN = /[a-zA-Z0-9]+/g;
const PROMPT_PATH_PATTERN =
  /(?<![a-zA-Z0-9:/])(?:\.\/)?([a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)+)(?![a-zA-Z0-9_.-])/g;
const PROMPT_FILENAME_PATTERN =
  /(?<![a-zA-Z0-9_./-])([a-zA-Z0-9_.-]+\.(?:ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|kt|rb|php|sql|md|mdx|json|yaml|yml|toml|css|scss|html|sh|proto|graphql|swift|vue|svelte))(?![a-zA-Z0-9_.-])/g;

const MAX_TOKENS_PER_FIELD = 600;
const MAX_QUERY_CHARS = 1_500;
const MAX_QUERY_CLAUSES = 24;
const MAX_QUERY_TOKENS = 64;
const MAX_LITERAL_FALLBACK_CLAUSES = 6;
const MAX_PHRASE_BOOST_CHARS = 80;
const MAX_PROMPT_PATH_SCAN_CHARS = 8_000;
const DEFAULT_PROMPT_INDEX_MAX_BYTES = 3_600;
const SNIPPET_MAX_CHARS = 180;
const SNIPPET_LEAD_CHARS = 36;

export interface SearchableKnowledgeDocument {
  readonly entry: KnowledgeEntrySummary;
  readonly contentText: string;
}

export interface KnowledgeRetrievalOptions {
  readonly query?: string | undefined;
  readonly paths?: readonly string[] | undefined;
  readonly requireMatch?: boolean | undefined;
}

export interface RankedKnowledgeDocument {
  readonly entry: KnowledgeEntrySummary;
  readonly contentText: string;
  readonly score: number;
  readonly lexicalScore: number;
  readonly pathScore: number;
  readonly matchedPath: string | null;
  readonly matchSnippet?: string | undefined;
}

export interface PromptIndexAssemblyInput {
  readonly documents: readonly SearchableKnowledgeDocument[];
  readonly promptText?: string | undefined;
  readonly mentionedPaths?: readonly string[] | undefined;
  readonly touchedPaths?: readonly string[] | undefined;
  readonly alreadyDeliveredVersions?: ReadonlyMap<string, string> | undefined;
  readonly maxBytes?: number | undefined;
}

export interface PromptIndexAssemblyResult {
  readonly text: string;
  readonly isDelta: boolean;
  readonly deliveredVersions: ReadonlyMap<string, string>;
  readonly includedEntryIds: readonly string[];
}

export function normalizeWorkspaceRelPath(raw: string): string | null {
  let cleaned = raw.trim().replace(/\\/g, "/");
  while (cleaned.startsWith("./")) cleaned = cleaned.slice(2);
  cleaned = cleaned.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!cleaned) return null;
  const segments = cleaned.split("/").filter((segment) => segment.length > 0);
  if (segments.length === 0 || segments.some((segment) => segment === "." || segment === "..")) {
    return null;
  }
  return segments.join("/");
}

function isNoiseSourcePath(relPath: string): boolean {
  const segments = relPath.toLowerCase().split("/");
  return segments.some((segment) => NOISE_PATH_SEGMENTS.has(segment));
}

export function normalizeSourceFilePaths(paths: readonly string[] | undefined): string[] {
  if (!paths || paths.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of paths) {
    const normalized = normalizeWorkspaceRelPath(raw);
    if (!normalized || isNoiseSourcePath(normalized) || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}

export function extractPathsFromPromptText(text: string): string[] {
  if (!text.trim()) return [];
  // Bound regex scanning so pasted logs or stack traces cannot stall the event loop.
  const bounded =
    text.length > MAX_PROMPT_PATH_SCAN_CHARS ? text.slice(0, MAX_PROMPT_PATH_SCAN_CHARS) : text;
  // Strip URLs before extracting path-like tokens so https://a/b.ts is ignored.
  const withoutUrls = bounded.replace(/https?:\/\/\S+|file:\/\/\S+/gi, " ");
  const candidates: string[] = [];
  for (const match of withoutUrls.matchAll(PROMPT_PATH_PATTERN)) {
    const candidate = match[1];
    if (candidate) candidates.push(candidate);
  }
  for (const match of withoutUrls.matchAll(PROMPT_FILENAME_PATTERN)) {
    const candidate = match[1];
    if (candidate) candidates.push(candidate);
  }
  return normalizeSourceFilePaths(candidates).slice(0, 20);
}

function splitCamelCaseToken(raw: string): string[] {
  const separated = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2");
  const parts = separated
    .split(/\s+/)
    .map((part) => part.toLowerCase())
    .filter((part) => part.length >= 2);
  const full = raw.toLowerCase();
  if (full.length >= 2 && (parts.length === 0 || (parts.length > 1 && !parts.includes(full)))) {
    parts.push(full);
  }
  return parts;
}

/**
 * Bilingual tokenizer supporting ASCII identifiers (with camelCase/path splitting)
 * and CJK bigrams so 2-character Chinese terms match without needing an external segmenter.
 */
function tokenizeKnowledgeText(text: string, maxTokens = MAX_TOKENS_PER_FIELD): string[] {
  if (!text) return [];
  const normalized = text.normalize("NFKC");
  const tokens: string[] = [];

  for (const match of normalized.matchAll(ASCII_RUN_PATTERN)) {
    for (const part of splitCamelCaseToken(match[0])) {
      tokens.push(part);
      if (tokens.length >= maxTokens) return tokens;
    }
  }

  for (const match of normalized.matchAll(CJK_RUN_PATTERN)) {
    const run = match[0];
    if (run.length === 1) {
      tokens.push(run);
      if (tokens.length >= maxTokens) return tokens;
      continue;
    }
    for (let i = 0; i < run.length - 1; i++) {
      tokens.push(run.slice(i, i + 2));
      if (tokens.length >= maxTokens) return tokens;
    }
  }

  return tokens;
}

function parentDir(relPath: string): string {
  const idx = relPath.lastIndexOf("/");
  return idx >= 0 ? relPath.slice(0, idx) : "";
}

function baseName(relPath: string): string {
  const idx = relPath.lastIndexOf("/");
  return idx >= 0 ? relPath.slice(idx + 1) : relPath;
}

function scoreSinglePathPair(entryPath: string, queryPath: string): number {
  const ep = entryPath.toLowerCase();
  const qp = queryPath.toLowerCase();
  if (ep === qp) return 1.0;

  if (!qp.includes("/") && baseName(ep) === qp) {
    return 0.85;
  }
  if (!ep.includes("/") && baseName(qp) === ep) {
    return 0.85;
  }

  if (ep.startsWith(`${qp}/`) || qp.startsWith(`${ep}/`)) {
    return 0.75;
  }

  const epDir = parentDir(ep);
  const qpDir = parentDir(qp);
  if (epDir !== "" && epDir === qpDir) {
    return 0.65;
  }

  if (epDir === "" || qpDir === "") return 0;

  const epSegments = epDir.split("/");
  const qpSegments = qpDir.split("/");
  let shared = 0;
  const minLen = Math.min(epSegments.length, qpSegments.length);
  while (shared < minLen && epSegments[shared] === qpSegments[shared]) {
    shared++;
  }
  if (shared === 0) return 0;
  // Do not treat generic monorepo roots (e.g. apps/server/src) as a shared domain directory.
  if (GENERIC_TOP_LEVEL_DIRS.has(epSegments[shared - 1]!)) return 0;

  const maxLen = Math.max(epSegments.length, qpSegments.length);
  return 0.15 + 0.4 * (shared / maxLen);
}

export function scorePathRelevance(
  entryPaths: readonly string[],
  queryPaths: readonly string[],
): { readonly score: number; readonly matchedPath: string | null } {
  if (entryPaths.length === 0 || queryPaths.length === 0) {
    return { score: 0, matchedPath: null };
  }

  let bestScore = 0;
  let matchedPath: string | null = null;
  let matchedQueryCount = 0;

  for (const qp of queryPaths) {
    let queryBest = 0;
    let queryMatch: string | null = null;
    for (const ep of entryPaths) {
      const pairScore = scoreSinglePathPair(ep, qp);
      if (pairScore > queryBest) {
        queryBest = pairScore;
        queryMatch = ep;
      }
    }
    if (queryBest > 0) {
      matchedQueryCount++;
      if (queryBest > bestScore) {
        bestScore = queryBest;
        matchedPath = queryMatch;
      }
    }
  }

  if (bestScore === 0) {
    return { score: 0, matchedPath: null };
  }
  const multiMatchBonus = Math.min(0.25, Math.max(0, matchedQueryCount - 1) * 0.1);
  return { score: Math.min(1.25, bestScore + multiMatchBonus), matchedPath };
}

interface FieldFrequency {
  readonly counts: ReadonlyMap<string, number>;
  readonly length: number;
}

function buildFieldFrequency(text: string): FieldFrequency {
  const tokens = tokenizeKnowledgeText(text);
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return { counts, length: tokens.length };
}

function bm25FieldScore(
  queryTokens: readonly string[],
  field: FieldFrequency,
  avgFieldLen: number,
  idfMap: ReadonlyMap<string, number>,
  weight: number,
): number {
  if (field.length === 0 || avgFieldLen <= 0) return 0;
  const k1 = 1.2;
  const b = 0.75;
  let sum = 0;
  for (const token of queryTokens) {
    const tf = field.counts.get(token) ?? 0;
    if (tf === 0) continue;
    const idf = idfMap.get(token) ?? 0;
    const denom = tf + k1 * (1 - b + b * (field.length / avgFieldLen));
    sum += idf * ((tf * (k1 + 1)) / denom);
  }
  return sum * weight;
}

function cleanSnippetWindow(raw: string): string {
  return raw
    .replace(/^#+\s*/gm, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[`*_~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMatchSnippet(input: {
  readonly contentText: string;
  readonly summary: string;
  readonly query: string;
  readonly prioritizedTokens: readonly string[];
}): string | undefined {
  const queryNeedle = input.query.trim().toLowerCase();
  const candidates = [input.contentText, input.summary].filter((text) => text.trim().length > 0);
  if (candidates.length === 0) return undefined;

  const needles = [
    ...(queryNeedle.length >= 1 ? [queryNeedle] : []),
    ...input.prioritizedTokens,
  ].filter((needle, idx, arr) => needle.length > 0 && arr.indexOf(needle) === idx);

  for (const source of candidates) {
    const lower = source.toLowerCase();
    let matchIndex = -1;
    for (const needle of needles) {
      const found = lower.indexOf(needle);
      if (found >= 0) {
        matchIndex = found;
        break;
      }
    }
    if (matchIndex < 0) continue;

    let start = Math.max(0, matchIndex - SNIPPET_LEAD_CHARS);
    if (start > 0) {
      const nextBoundary = source.slice(start, matchIndex).search(/[\s,.;:!?，。；：！？]/);
      if (nextBoundary >= 0 && start + nextBoundary + 1 < matchIndex) {
        start += nextBoundary + 1;
      }
    }
    const rawEnd = Math.min(source.length, start + SNIPPET_MAX_CHARS * 2);
    const cleaned = cleanSnippetWindow(source.slice(start, rawEnd));
    if (!cleaned) continue;
    const truncated = cleaned.length > SNIPPET_MAX_CHARS;
    const body = truncated ? cleaned.slice(0, SNIPPET_MAX_CHARS - 1).trimEnd() : cleaned;
    return `${start > 0 ? "…" : ""}${body}${truncated || rawEnd < source.length ? "…" : ""}`;
  }

  return undefined;
}

export function rankKnowledgeDocuments(
  documents: readonly SearchableKnowledgeDocument[],
  options: KnowledgeRetrievalOptions,
): RankedKnowledgeDocument[] {
  const rawQuery = options.query?.trim() ?? "";
  const query = rawQuery.length > MAX_QUERY_CHARS ? rawQuery.slice(0, MAX_QUERY_CHARS) : rawQuery;
  const queryPaths = normalizeSourceFilePaths(options.paths);
  const requireMatch = options.requireMatch ?? true;

  const clauses = query
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .slice(0, MAX_QUERY_CLAUSES);
  const clauseTokens = clauses.map((clause) => {
    const tokens = [...new Set(tokenizeKnowledgeText(clause, 16))];
    return {
      rawLower: clause.toLowerCase(),
      tokens,
    };
  });
  const queryTokens = [...new Set(clauseTokens.flatMap((clause) => clause.tokens))].slice(
    0,
    MAX_QUERY_TOKENS,
  );
  const isLiteralFallbackClause = (clause: (typeof clauseTokens)[number]) =>
    clause.tokens.length === 0 || (clause.tokens.length === 1 && clause.tokens[0]!.length === 1);
  const tokenlessClauses = clauseTokens
    .filter(isLiteralFallbackClause)
    .slice(0, MAX_LITERAL_FALLBACK_CLAUSES);
  const tokenedClauses = clauseTokens.filter((clause) => !isLiteralFallbackClause(clause));
  const hasQuery = query.length > 0;
  const hasPaths = queryPaths.length > 0;

  if (!hasQuery && !hasPaths) {
    return documents.map((doc) => ({
      entry: doc.entry,
      contentText: doc.contentText,
      score: 0,
      lexicalScore: 0,
      pathScore: 0,
      matchedPath: null,
    }));
  }

  const prepared = documents.map((doc) => {
    const entryPaths = normalizeSourceFilePaths([
      ...doc.entry.sourceFiles,
      ...(doc.entry.mountedRelativePath ? [doc.entry.mountedRelativePath] : []),
    ]);
    const pathText = [
      ...entryPaths,
      ...(doc.entry.attachmentName ? [doc.entry.attachmentName] : []),
    ].join(" ");
    const titleFreq = buildFieldFrequency(doc.entry.title);
    const tagsFreq = buildFieldFrequency(doc.entry.tags.join(" "));
    const pathFreq = buildFieldFrequency(pathText);
    const summaryFreq = buildFieldFrequency(doc.entry.summary);
    const contentFreq = buildFieldFrequency(doc.contentText);

    const allDocTokens = new Set<string>();
    for (const freq of [titleFreq, tagsFreq, pathFreq, summaryFreq, contentFreq]) {
      for (const token of freq.counts.keys()) {
        allDocTokens.add(token);
      }
    }

    return {
      doc,
      entryPaths,
      titleFreq,
      tagsFreq,
      pathFreq,
      summaryFreq,
      contentFreq,
      allDocTokens,
      lowerTitle: doc.entry.title.toLowerCase(),
      lowerSummary: doc.entry.summary.toLowerCase(),
      lowerTags: doc.entry.tags.join(" ").toLowerCase(),
      lowerPaths: pathText.toLowerCase(),
      lowerContent: doc.contentText.toLowerCase(),
    };
  });

  const docCount = Math.max(1, prepared.length);
  const avgLen = (selector: (item: (typeof prepared)[number]) => number) =>
    prepared.reduce((sum, item) => sum + selector(item), 0) / docCount;

  const avgTitleLen = avgLen((item) => item.titleFreq.length);
  const avgTagsLen = avgLen((item) => item.tagsFreq.length);
  const avgPathLen = avgLen((item) => item.pathFreq.length);
  const avgSummaryLen = avgLen((item) => item.summaryFreq.length);
  const avgContentLen = avgLen((item) => item.contentFreq.length);

  const idfMap = new Map<string, number>();
  for (const token of queryTokens) {
    let df = 0;
    for (const item of prepared) {
      if (item.allDocTokens.has(token)) df++;
    }
    // Robertson-Sparck Jones IDF with +1 floor so tokens present in small corpora remain positive.
    const idf = Math.log(1 + (docCount - df + 0.5) / (df + 0.5));
    idfMap.set(token, Math.max(0.1, idf));
  }

  const prioritizedTokens = [...queryTokens].sort(
    (a, b) => (idfMap.get(b) ?? 0) - (idfMap.get(a) ?? 0),
  );
  const fullLowerQuery = query.length <= MAX_PHRASE_BOOST_CHARS ? query.toLowerCase() : "";

  const ranked: RankedKnowledgeDocument[] = [];
  for (const item of prepared) {
    let lexicalScore = 0;

    if (hasQuery) {
      if (queryTokens.length > 0) {
        lexicalScore += bm25FieldScore(queryTokens, item.titleFreq, avgTitleLen, idfMap, 4.0);
        lexicalScore += bm25FieldScore(queryTokens, item.tagsFreq, avgTagsLen, idfMap, 3.0);
        lexicalScore += bm25FieldScore(queryTokens, item.pathFreq, avgPathLen, idfMap, 2.5);
        lexicalScore += bm25FieldScore(queryTokens, item.summaryFreq, avgSummaryLen, idfMap, 2.0);
        lexicalScore += bm25FieldScore(queryTokens, item.contentFreq, avgContentLen, idfMap, 1.0);
      }

      // Check tokenized clauses in O(1) via Set.has; only fall back to substring scan for tokenless clauses.
      let matchedClauses = 0;
      for (const clause of tokenedClauses) {
        if (clause.tokens.some((token) => item.allDocTokens.has(token))) {
          matchedClauses++;
        }
      }
      for (const clause of tokenlessClauses) {
        const literalMatched =
          item.lowerTitle.includes(clause.rawLower) ||
          item.lowerTags.includes(clause.rawLower) ||
          item.lowerPaths.includes(clause.rawLower) ||
          item.lowerSummary.includes(clause.rawLower) ||
          item.lowerContent.includes(clause.rawLower);
        if (literalMatched) {
          matchedClauses++;
          lexicalScore += item.lowerTitle.includes(clause.rawLower) ? 4.0 : 1.5;
        }
      }

      const evaluatedClauseCount = tokenedClauses.length + tokenlessClauses.length;
      if (evaluatedClauseCount > 1 && matchedClauses > 0) {
        const coverage = matchedClauses / evaluatedClauseCount;
        lexicalScore *= 0.65 + 0.85 * coverage;
      }

      if (fullLowerQuery.length > 0) {
        if (item.lowerTitle.includes(fullLowerQuery)) {
          lexicalScore += 6.0;
        } else if (
          item.lowerTags.includes(fullLowerQuery) ||
          item.lowerPaths.includes(fullLowerQuery)
        ) {
          lexicalScore += 3.5;
        } else if (item.lowerSummary.includes(fullLowerQuery)) {
          lexicalScore += 3.0;
        } else if (item.lowerContent.includes(fullLowerQuery)) {
          lexicalScore += 1.5;
        }
      }
    }

    const pathMatch = hasPaths
      ? scorePathRelevance(item.entryPaths, queryPaths)
      : { score: 0, matchedPath: null };
    const pathScore = pathMatch.score;

    // Combine lexical BM25 with scaled path relevance so direct file matches strongly surface.
    const combinedScore = lexicalScore + pathScore * 8.0;

    if (requireMatch) {
      if (hasQuery && hasPaths) {
        if (lexicalScore <= 0 && pathScore <= 0) continue;
      } else if (hasQuery) {
        if (lexicalScore <= 0) continue;
      } else if (hasPaths) {
        if (pathScore <= 0) continue;
      }
    }

    const matchSnippet =
      hasQuery && lexicalScore > 0
        ? extractMatchSnippet({
            contentText: item.doc.contentText,
            summary: item.doc.entry.summary,
            query,
            prioritizedTokens,
          })
        : undefined;

    ranked.push({
      entry: item.doc.entry,
      contentText: item.doc.contentText,
      score: Math.round(combinedScore * 1000) / 1000,
      lexicalScore: Math.round(lexicalScore * 1000) / 1000,
      pathScore: Math.round(pathScore * 1000) / 1000,
      matchedPath: pathMatch.matchedPath,
      ...(matchSnippet ? { matchSnippet } : {}),
    });
  }

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.entry.pinned !== b.entry.pinned) return a.entry.pinned ? -1 : 1;
    return b.entry.updatedAt.localeCompare(a.entry.updatedAt);
  });

  return ranked;
}

function entryDeliveryVersion(entry: KnowledgeEntrySummary): string {
  const staleKey = entry.staleSourceFiles?.join(",") ?? "";
  return `${entry.updatedAt}|${entry.pinned ? "1" : "0"}|${staleKey}`;
}

function formatPromptIndexLine(entry: KnowledgeEntrySummary, matchedPath: string | null): string {
  const compactSummary = entry.summary.replace(/\s+/g, " ").trim().slice(0, 88);
  const pinnedTag = entry.pinned && entry.scope !== "thread" ? " [pinned]" : "";
  const matchTag = matchedPath ? ` [path:${matchedPath}]` : "";
  const staleNote =
    entry.staleSourceFiles && entry.staleSourceFiles.length > 0
      ? ` [stale:${entry.staleSourceFiles.slice(0, 3).join(",")}]`
      : "";
  return `- [${entry.id}] (${entry.scope}) ${entry.title}${pinnedTag}${compactSummary ? `: ${compactSummary}` : ""}${matchTag}${staleNote}\n`;
}

function scopePriority(scope: KnowledgeScope): number {
  if (scope === "thread") return 0;
  if (scope === "project") return 1;
  return 2;
}

export function assemblePromptIndex(input: PromptIndexAssemblyInput): PromptIndexAssemblyResult {
  if (input.documents.length === 0) {
    return {
      text: "",
      isDelta: Boolean(input.alreadyDeliveredVersions && input.alreadyDeliveredVersions.size > 0),
      deliveredVersions: input.alreadyDeliveredVersions ?? new Map(),
      includedEntryIds: [],
    };
  }

  const maxBytes = Math.max(400, input.maxBytes ?? DEFAULT_PROMPT_INDEX_MAX_BYTES);
  const taskPaths = normalizeSourceFilePaths([
    ...(input.mentionedPaths ?? []),
    ...(input.touchedPaths ?? []),
    ...extractPathsFromPromptText(input.promptText ?? ""),
  ]);

  const ranked = rankKnowledgeDocuments(input.documents, {
    query: input.promptText,
    paths: taskPaths,
    requireMatch: false,
  });

  // Partition into three protected tiers so blackboard bursts never crowd out pinned or task-matched docs.
  const pinnedBucket = ranked
    .filter((item) => item.entry.scope !== "thread" && item.entry.pinned)
    .sort((a, b) => {
      // User-pinned business rules take precedence over auto-mounted root docs (which providers also read natively).
      const aAutoMounted = a.entry.kind === "mounted-file" ? 1 : 0;
      const bAutoMounted = b.entry.kind === "mounted-file" ? 1 : 0;
      if (aAutoMounted !== bAutoMounted) return aAutoMounted - bAutoMounted;
      if (b.score !== a.score) return b.score - a.score;
      return b.entry.updatedAt.localeCompare(a.entry.updatedAt);
    });

  const blackboardBucket = ranked
    .filter((item) => item.entry.scope === "thread")
    .sort((a, b) => {
      if (a.entry.pinned !== b.entry.pinned) return a.entry.pinned ? -1 : 1;
      return b.entry.updatedAt.localeCompare(a.entry.updatedAt);
    });

  const taskBucket = ranked
    .filter((item) => item.entry.scope !== "thread" && !item.entry.pinned)
    .sort((a, b) => {
      const aMatched = a.score > 0 ? 1 : 0;
      const bMatched = b.score > 0 ? 1 : 0;
      if (aMatched !== bMatched) return bMatched - aMatched;
      if (b.score !== a.score) return b.score - a.score;
      const scopeDiff = scopePriority(a.entry.scope) - scopePriority(b.entry.scope);
      if (scopeDiff !== 0) return scopeDiff;
      return b.entry.updatedAt.localeCompare(a.entry.updatedAt);
    });

  const isDelta = Boolean(
    input.alreadyDeliveredVersions && input.alreadyDeliveredVersions.size > 0,
  );
  const fullHeader =
    '## Shared Knowledge Index (use `knowledge_read`/`knowledge_index` by query or `paths`; `knowledge_write` for handoffs; refresh `[stale:...]` via `knowledge_propose_promote` `mode:"update"`)\n';
  const deltaHeader =
    "## Shared Knowledge Updates (newly relevant or updated entries for this thread; call `knowledge_read` on demand)\n";
  const header = isDelta ? deltaHeader : fullHeader;

  const footerEstimateBytes = Buffer.byteLength(
    `...and ${input.documents.length} more entries; call \`knowledge_index\` to search.\n`,
    "utf8",
  );
  const bodyBudget = Math.max(
    120,
    maxBytes - Buffer.byteLength(header, "utf8") - footerEstimateBytes,
  );

  const selected: RankedKnowledgeDocument[] = [];
  const selectedIds = new Set<string>();
  let usedBytes = 0;

  const tryPickFrom = (
    bucket: readonly RankedKnowledgeDocument[],
    budgetLimit: number,
    guaranteeFirst: boolean,
  ) => {
    let bucketUsed = 0;
    for (const item of bucket) {
      if (selectedIds.has(item.entry.id)) continue;
      const lineBytes = Buffer.byteLength(
        formatPromptIndexLine(item.entry, item.matchedPath),
        "utf8",
      );
      const fitsGlobal = usedBytes + lineBytes <= bodyBudget;
      const fitsBucket =
        bucketUsed + lineBytes <= budgetLimit || (guaranteeFirst && bucketUsed === 0);
      if (!fitsGlobal || !fitsBucket) continue;
      selected.push(item);
      selectedIds.add(item.entry.id);
      usedBytes += lineBytes;
      bucketUsed += lineBytes;
    }
  };

  // Pass 1: guaranteed share for blackboard and pinned, then remaining budget rolls into task-relevant entries.
  const blackboardShare = Math.floor(bodyBudget * 0.35);
  const pinnedShare = Math.floor(bodyBudget * 0.35);
  tryPickFrom(blackboardBucket, blackboardShare, true);
  tryPickFrom(pinnedBucket, pinnedShare, true);
  tryPickFrom(taskBucket, bodyBudget - usedBytes, false);

  // Pass 2: roll any leftover space back to remaining blackboard, then pinned entries.
  if (usedBytes < bodyBudget) {
    tryPickFrom(blackboardBucket, bodyBudget - usedBytes, false);
  }
  if (usedBytes < bodyBudget) {
    tryPickFrom(pinnedBucket, bodyBudget - usedBytes, false);
  }

  // Present in natural reading order: active task blackboard, pinned core rules, then task-matched docs.
  const orderedSelected = [...selected].sort((a, b) => {
    const tierOf = (item: RankedKnowledgeDocument) => {
      if (item.entry.scope === "thread") return 0;
      if (item.entry.pinned) return 1;
      return 2;
    };
    const tierA = tierOf(a);
    const tierB = tierOf(b);
    if (tierA !== tierB) return tierA - tierB;
    if (tierA === 1) {
      const aAutoMounted = a.entry.kind === "mounted-file" ? 1 : 0;
      const bAutoMounted = b.entry.kind === "mounted-file" ? 1 : 0;
      if (aAutoMounted !== bAutoMounted) return aAutoMounted - bAutoMounted;
      if (b.score !== a.score) return b.score - a.score;
    } else if (tierA === 2 && b.score !== a.score) {
      return b.score - a.score;
    }
    return b.entry.updatedAt.localeCompare(a.entry.updatedAt);
  });

  if (isDelta) {
    const previous = input.alreadyDeliveredVersions!;
    const deltaItems = orderedSelected.filter((item) => {
      const prevVersion = previous.get(item.entry.id);
      if (item.entry.scope === "thread") {
        return prevVersion === undefined || prevVersion !== entryDeliveryVersion(item.entry);
      }
      if (item.entry.pinned) {
        return prevVersion === undefined;
      }
      // Only surface non-pinned project/global entries mid-thread when this turn actively matched them.
      return prevVersion === undefined && item.score > 0;
    });

    if (deltaItems.length === 0) {
      return {
        text: "",
        isDelta: true,
        deliveredVersions: previous,
        includedEntryIds: [],
      };
    }

    let result = deltaHeader;
    const nextDelivered = new Map(previous);
    const includedIds: string[] = [];
    for (const item of deltaItems) {
      const line = formatPromptIndexLine(item.entry, item.matchedPath);
      if (Buffer.byteLength(result + line, "utf8") > maxBytes) break;
      result += line;
      nextDelivered.set(item.entry.id, entryDeliveryVersion(item.entry));
      includedIds.push(item.entry.id);
    }
    return {
      text: includedIds.length > 0 ? result.trimEnd() : "",
      isDelta: true,
      deliveredVersions: nextDelivered,
      includedEntryIds: includedIds,
    };
  }

  let result = fullHeader;
  const deliveredVersions = new Map<string, string>();
  const includedIds: string[] = [];
  const totalCount = input.documents.length;

  for (const item of orderedSelected) {
    const line = formatPromptIndexLine(item.entry, item.matchedPath);
    const remainingAfterThis = totalCount - includedIds.length - 1;
    const reserveFooter =
      remainingAfterThis > 0
        ? `...and ${remainingAfterThis} more entries; call \`knowledge_index\` to search.\n`
        : "";
    if (Buffer.byteLength(result + line + reserveFooter, "utf8") > maxBytes) {
      break;
    }
    result += line;
    deliveredVersions.set(item.entry.id, entryDeliveryVersion(item.entry));
    includedIds.push(item.entry.id);
  }

  if (includedIds.length < totalCount) {
    result += `...and ${totalCount - includedIds.length} more entries; call \`knowledge_index\` to search.\n`;
  }

  return {
    text: includedIds.length > 0 ? result.trimEnd() : "",
    isDelta: false,
    deliveredVersions,
    includedEntryIds: includedIds,
  };
}
