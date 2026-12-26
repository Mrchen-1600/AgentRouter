import { assert, describe, it } from "@effect/vitest";
import {
  KnowledgeEntryId,
  ProjectId,
  ThreadId,
  type KnowledgeEntrySummary,
} from "@agentrouter/contracts";

import {
  assemblePromptIndex,
  extractPathsFromPromptText,
  normalizeSourceFilePaths,
  rankKnowledgeDocuments,
  scorePathRelevance,
  type SearchableKnowledgeDocument,
} from "./KnowledgeRetrieval.ts";

const PROJECT = ProjectId.make("proj_retrieval");
const THREAD = ThreadId.make("thr_retrieval");

function makeDoc(input: {
  readonly id: string;
  readonly scope?: "global" | "project" | "thread";
  readonly title: string;
  readonly summary?: string;
  readonly content?: string;
  readonly tags?: readonly string[];
  readonly sourceFiles?: readonly string[];
  readonly kind?: "markdown" | "mounted-file" | "attachment-note";
  readonly pinned?: boolean;
  readonly updatedAt?: string;
}): SearchableKnowledgeDocument {
  const scope = input.scope ?? "project";
  const entry: KnowledgeEntrySummary = {
    id: KnowledgeEntryId.make(input.id),
    scope,
    projectId: scope === "global" ? null : PROJECT,
    threadId: scope === "thread" ? THREAD : null,
    title: input.title,
    summary: input.summary ?? "",
    kind: input.kind ?? "markdown",
    mountedRelativePath: input.kind === "mounted-file" ? input.title : null,
    attachmentName: null,
    attachmentMimeType: null,
    attachmentSizeBytes: null,
    tags: [...(input.tags ?? [])],
    pinned: input.pinned ?? false,
    authorKind: "user",
    authorLabel: "用户",
    sourceThreadId: null,
    sourceFiles: [...(input.sourceFiles ?? [])],
    filePath: `/tmp/${input.id}.md`,
    createdAt: input.updatedAt ?? "2026-01-01T00:00:00.000Z",
    updatedAt: input.updatedAt ?? "2026-01-01T00:00:00.000Z",
  };
  return { entry, contentText: input.content ?? "" };
}

describe("KnowledgeRetrieval", () => {
  it("matches 2-char CJK terms, multi-word queries, camelCase identifiers, and body text with snippets", () => {
    const docs = [
      makeDoc({
        id: "kn_refund",
        title: "支付网关接入说明",
        summary: "记录回调配置",
        content:
          "当上游触发 Webhook 回调时，订单退款逻辑必须使用 IdempotencyKeyGuard 做幂等校验，防止重复扣款。",
      }),
      makeDoc({
        id: "kn_auth",
        title: "鉴权模块约定",
        summary: "登录流程",
        content: "AccessToken 有效期 15 分钟，RefreshToken 轮换后旧令牌立即作废。",
      }),
      makeDoc({
        id: "kn_noise",
        title: "前端主题色规范",
        summary: "按钮与间距",
        content: "使用语义 token，避免硬编码颜色值。",
      }),
    ];

    // 2-character CJK query that trigram indexes fail to match
    const cjkTwoChar = rankKnowledgeDocuments(docs, { query: "鉴权" });
    assert.deepStrictEqual(
      cjkTwoChar.map((item) => item.entry.id),
      ["kn_auth"],
    );

    // Multi-word bilingual body query
    const multiWord = rankKnowledgeDocuments(docs, { query: "webhook 退款 幂等" });
    assert.strictEqual(multiWord[0]?.entry.id, "kn_refund");
    assert.isDefined(multiWord[0]?.matchSnippet);
    assert.include(multiWord[0]!.matchSnippet!, "幂等");

    // camelCase split match on body identifier
    const camel = rankKnowledgeDocuments(docs, { query: "idempotency key" });
    assert.strictEqual(camel[0]?.entry.id, "kn_refund");

    // 1-char CJK literal fallback still works
    const docsWithLock = [
      ...docs,
      makeDoc({
        id: "kn_lock",
        title: "库存扣减规范",
        content: "热点 SKU 扣减必须使用悲观锁防止超卖。",
      }),
    ];
    const singleChar = rankKnowledgeDocuments(docsWithLock, { query: "锁" });
    assert.strictEqual(singleChar[0]?.entry.id, "kn_lock");

    // Oversized pasted logs stay bounded and still match leading query terms
    const hugePrompt = `webhook 幂等校验 ${"noiseword ".repeat(6_000)}`;
    const bounded = rankKnowledgeDocuments(docs, { query: hugePrompt });
    assert.strictEqual(bounded[0]?.entry.id, "kn_refund");
  });

  it("ranks hierarchical workspace path proximity and strips noise directories", () => {
    assert.deepStrictEqual(
      normalizeSourceFilePaths([
        "./apps/server/src/auth/login.ts",
        "node_modules/effect/index.d.ts",
        "dist/bundle.js",
        "apps\\server\\src\\auth\\login.ts",
      ]),
      ["apps/server/src/auth/login.ts"],
    );

    const exact = scorePathRelevance(
      ["apps/server/src/billing/refund.ts"],
      ["apps/server/src/billing/refund.ts"],
    );
    const sameDir = scorePathRelevance(
      ["apps/server/src/billing/ledger.ts"],
      ["apps/server/src/billing/refund.ts"],
    );
    const siblingSubdir = scorePathRelevance(
      ["apps/server/src/billing/webhooks/notify.ts"],
      ["apps/server/src/billing/retry/policy.ts"],
    );
    const crossModule = scorePathRelevance(
      ["apps/server/src/auth/session.ts"],
      ["apps/server/src/billing/refund.ts"],
    );

    assert.isAbove(exact.score, sameDir.score);
    assert.isAbove(sameDir.score, siblingSubdir.score);
    assert.isAbove(siblingSubdir.score, 0);
    assert.strictEqual(crossModule.score, 0);

    const extracted = extractPathsFromPromptText(
      "请检查 apps/server/src/billing/refund.ts 和 KnowledgeService.ts，参考 https://example.com/a/b.ts",
    );
    assert.include(extracted, "apps/server/src/billing/refund.ts");
    assert.include(extracted, "KnowledgeService.ts");
    assert.isFalse(extracted.some((item) => item.includes("example.com")));
  });

  it("protects pinned, blackboard, and task-relevant tiers and emits compact deltas without re-sending noise", () => {
    const docs: SearchableKnowledgeDocument[] = [
      makeDoc({
        id: "kn_auto_agents",
        title: "AGENTS.md",
        summary: "自动挂载规范",
        kind: "mounted-file",
        pinned: true,
        updatedAt: "2026-01-20T00:00:00.000Z",
      }),
      makeDoc({
        id: "kn_pinned_rule",
        title: "资金安全铁律",
        summary: "任何资金写入必须走事务与幂等键",
        pinned: true,
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
      makeDoc({
        id: "kn_old_billing",
        title: "账单对账协议",
        summary: "对账单拉取与差错重算逻辑",
        content: "位于 apps/server/src/billing/reconcile.ts 的对账任务按天分片。",
        sourceFiles: ["apps/server/src/billing/reconcile.ts"],
        updatedAt: "2025-11-01T00:00:00.000Z",
      }),
      makeDoc({
        id: "kn_old_auth",
        title: "令牌签发架构",
        summary: "会话鉴权和密钥轮换",
        sourceFiles: ["apps/server/src/auth/token.ts"],
        updatedAt: "2025-11-02T00:00:00.000Z",
      }),
    ];

    // Add many newer unrelated project entries and several blackboard notes to induce tight budget pressure.
    for (let i = 0; i < 15; i++) {
      docs.push(
        makeDoc({
          id: `kn_recent_${i}`,
          title: `近期无关记录_${i}`,
          summary: `这是一段较长的无关摘要用于模拟预算挤占场景_${i}`,
          updatedAt: `2026-02-${String(i + 10).padStart(2, "0")}T00:00:00.000Z`,
        }),
      );
    }
    for (let i = 0; i < 6; i++) {
      docs.push(
        makeDoc({
          id: `kn_bb_${i}`,
          scope: "thread",
          title: `黑板交接_${i}`,
          summary: `子代理阶段性发现_${i}`,
          updatedAt: `2026-03-${String(i + 10).padStart(2, "0")}T00:00:00.000Z`,
        }),
      );
    }

    const turn1 = assemblePromptIndex({
      documents: docs,
      promptText: "帮我排查对账单差错",
      mentionedPaths: ["apps/server/src/billing/reconcile.ts"],
      maxBytes: 1_400,
    });

    assert.isFalse(turn1.isDelta);
    assert.include(turn1.includedEntryIds, "kn_pinned_rule");
    assert.include(turn1.includedEntryIds, "kn_old_billing");
    assert.isTrue(turn1.includedEntryIds.some((id) => id.startsWith("kn_bb_")));
    // Manual pinned rule must rank ahead of auto-mounted AGENTS.md inside the pinned slot.
    const pinnedIdx = turn1.text.indexOf("kn_pinned_rule");
    const agentsIdx = turn1.text.indexOf("kn_auto_agents");
    if (agentsIdx !== -1) {
      assert.isBelow(pinnedIdx, agentsIdx);
    }

    // Turn 2 with a vague follow-up must emit no redundant index text.
    const turn2 = assemblePromptIndex({
      documents: docs,
      promptText: "好的，继续执行",
      alreadyDeliveredVersions: turn1.deliveredVersions,
      maxBytes: 1_400,
    });
    assert.isTrue(turn2.isDelta);
    assert.strictEqual(turn2.text, "");

    // Turn 3 pivoting to auth files + a new blackboard note emits ONLY those new entries.
    const docsTurn3 = [
      ...docs,
      makeDoc({
        id: "kn_bb_new",
        scope: "thread",
        title: "子代理新结论",
        summary: "发现令牌刷新竞态",
        updatedAt: "2026-04-01T00:00:00.000Z",
      }),
    ];
    const turn3 = assemblePromptIndex({
      documents: docsTurn3,
      promptText: "顺便检查鉴权令牌逻辑",
      touchedPaths: ["apps/server/src/auth/token.ts"],
      alreadyDeliveredVersions: turn2.deliveredVersions,
      maxBytes: 1_400,
    });
    assert.isTrue(turn3.isDelta);
    assert.include(turn3.includedEntryIds, "kn_bb_new");
    assert.include(turn3.includedEntryIds, "kn_old_auth");
    assert.notInclude(turn3.includedEntryIds, "kn_pinned_rule");
    assert.notInclude(turn3.includedEntryIds, "kn_old_billing");
  });
});
