import {
  KnowledgeDeleteResult,
  KnowledgeEntryDetail,
  KnowledgeEntryId,
  KnowledgeHistoryId,
  KnowledgeListResult,
  KnowledgeOperationError,
  KnowledgeProposal,
  KnowledgeProposalMode,
  KnowledgePromoteTargetScope,
  OrchestratorMcpFailure,
  ProjectId,
  TrimmedNonEmptyString,
  TrimmedString,
} from "@agentrouter/contracts";
import * as Schema from "effect/Schema";
import { Tool, Toolkit } from "effect/ai";

import * as KnowledgeService from "../../../knowledge/KnowledgeService.ts";
import * as ThreadManagementService from "../../../orchestration-v2/ThreadManagementService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";

const dependencies = [
  McpInvocationContext.McpInvocationContext,
  ThreadManagementService.ThreadManagementService,
  KnowledgeService.KnowledgeService,
];

const KnowledgeToolFailure = Schema.Union([KnowledgeOperationError, OrchestratorMcpFailure]);

const KnowledgeIndexTool = Tool.make("knowledge_index", {
  description:
    "List or search shared knowledge entries across global, project, and current task blackboard tiers. Returns IDs and summaries; call `knowledge_read` for full text.",
  parameters: Schema.Struct({
    scope: Schema.optional(Schema.Literals(["all", "global", "project", "thread"])),
    projectId: Schema.optional(ProjectId),
    query: Schema.optional(TrimmedString),
    limit: Schema.optional(Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 100 }))),
  }),
  success: KnowledgeListResult,
  failure: KnowledgeToolFailure,
  failureMode: "return",
  dependencies,
})
  .annotate(Tool.Title, "List shared knowledge index")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, true)
  .annotate(Tool.OpenWorld, false);

const KnowledgeReadTool = Tool.make("knowledge_read", {
  description:
    "Read the full markdown body, source thread pointer, and metadata for one knowledge entry by `entryId`.",
  parameters: Schema.Struct({
    entryId: KnowledgeEntryId,
    historyId: Schema.optionalKey(KnowledgeHistoryId),
    maxChars: Schema.optionalKey(
      Schema.Int.check(Schema.isBetween({ minimum: 200, maximum: 60_000 })),
    ),
  }),
  success: KnowledgeEntryDetail,
  failure: KnowledgeToolFailure,
  failureMode: "return",
  dependencies,
})
  .annotate(Tool.Title, "Read shared knowledge entry")
  .annotate(Tool.Readonly, true)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, true)
  .annotate(Tool.OpenWorld, false);

const KnowledgeWriteTool = Tool.make("knowledge_write", {
  description:
    "Create or update an entry in THIS task's shared blackboard (shared by the main agent and all subagents even across worktrees). Use to hand off briefs, findings, or contracts without copying long prose.",
  parameters: Schema.Struct({
    entryId: Schema.optional(KnowledgeEntryId),
    title: TrimmedNonEmptyString,
    summary: Schema.optional(TrimmedString),
    content: Schema.String,
    tags: Schema.optional(Schema.Array(TrimmedNonEmptyString)),
    sourceFiles: Schema.optional(Schema.Array(TrimmedString)),
  }),
  success: KnowledgeEntryDetail,
  failure: KnowledgeToolFailure,
  failureMode: "return",
  dependencies,
})
  .annotate(Tool.Title, "Write task blackboard entry")
  .annotate(Tool.Readonly, false)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, false)
  .annotate(Tool.OpenWorld, false);

const KnowledgeProposePromoteTool = Tool.make("knowledge_propose_promote", {
  description:
    'Propose distilling durable findings or changes into `project` (default) or `global` knowledge. Prefer `mode: "update"` with `targetEntryId` to evolve existing docs instead of appending logs.',
  parameters: Schema.Struct({
    targetScope: KnowledgePromoteTargetScope,
    mode: KnowledgeProposalMode,
    targetEntryId: Schema.optional(KnowledgeEntryId),
    sourceEntryId: Schema.optional(KnowledgeEntryId),
    title: TrimmedNonEmptyString,
    summary: Schema.optional(TrimmedString),
    content: Schema.String,
    tags: Schema.optional(Schema.Array(TrimmedNonEmptyString)),
    sourceFiles: Schema.optional(Schema.Array(TrimmedString)),
    rationale: Schema.optional(TrimmedString),
  }),
  success: KnowledgeProposal,
  failure: KnowledgeToolFailure,
  failureMode: "return",
  dependencies,
})
  .annotate(Tool.Title, "Propose promoting knowledge to project or global")
  .annotate(Tool.Readonly, false)
  .annotate(Tool.Destructive, false)
  .annotate(Tool.Idempotent, false)
  .annotate(Tool.OpenWorld, false);

const KnowledgeDeleteTool = Tool.make("knowledge_delete", {
  description:
    "Delete an entry from THIS task's shared blackboard. Project and global entries cannot be deleted by agents.",
  parameters: Schema.Struct({
    entryId: KnowledgeEntryId,
  }),
  success: KnowledgeDeleteResult,
  failure: KnowledgeToolFailure,
  failureMode: "return",
  dependencies,
})
  .annotate(Tool.Title, "Delete task blackboard entry")
  .annotate(Tool.Readonly, false)
  .annotate(Tool.Destructive, true)
  .annotate(Tool.Idempotent, true)
  .annotate(Tool.OpenWorld, false);

export const KnowledgeToolkit = Toolkit.make(
  KnowledgeIndexTool,
  KnowledgeReadTool,
  KnowledgeWriteTool,
  KnowledgeProposePromoteTool,
  KnowledgeDeleteTool,
);
