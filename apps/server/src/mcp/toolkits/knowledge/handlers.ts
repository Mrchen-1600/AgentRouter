import { OrchestratorMcpFailure, type ProjectId, type ThreadId } from "@agentrouter/contracts";
import * as Effect from "effect/Effect";

import * as KnowledgeService from "../../../knowledge/KnowledgeService.ts";
import * as McpInvocationContext from "../../McpInvocationContext.ts";
import * as McpToolAccess from "../../McpToolAccess.ts";
import { KnowledgeToolkit } from "./tools.ts";

const resolveCallerIdentity = Effect.gen(function* () {
  const scope = yield* McpInvocationContext.McpInvocationContext;
  const service = yield* KnowledgeService.KnowledgeService;
  const caller = scope.thread;
  if (!caller) {
    return {
      threadId: null as ThreadId | null,
      projectId: null as ProjectId | null,
      actor: {
        kind: "agent" as const,
        label: scope.client?.label ?? "MCP Client",
      },
    };
  }
  const callerContext = yield* service.resolveCallerContext(caller.threadId);
  const rolePrefix = caller.subagent ? "子代理" : "主控";
  const modelLabel = callerContext.modelName ?? caller.providerInstanceId;
  return {
    threadId: caller.threadId,
    projectId: callerContext.projectId,
    actor: {
      kind: "agent" as const,
      label: `${rolePrefix} · ${modelLabel}`,
    },
  };
});

const handlers = {
  knowledge_index: McpToolAccess.readsAsCaller((input) =>
    Effect.gen(function* () {
      const identity = yield* resolveCallerIdentity;
      if (
        identity.threadId !== null &&
        input.projectId !== undefined &&
        input.projectId !== identity.projectId
      ) {
        return yield* new OrchestratorMcpFailure({
          code: "capability_denied",
          message: "Agents can only index knowledge belonging to their own project.",
        });
      }
      const service = yield* KnowledgeService.KnowledgeService;
      return yield* service.list({
        scope: input.scope ?? "all",
        projectId: identity.threadId !== null ? identity.projectId : (input.projectId ?? null),
        threadId: identity.threadId,
        ...(input.query !== undefined ? { query: input.query } : {}),
        ...(input.paths !== undefined ? { paths: input.paths } : {}),
        ...(input.limit !== undefined ? { limit: input.limit } : {}),
      });
    }),
  ),

  knowledge_read: McpToolAccess.readsAsCaller((input) =>
    Effect.gen(function* () {
      const service = yield* KnowledgeService.KnowledgeService;
      const scope = yield* McpInvocationContext.McpInvocationContext;
      return yield* service.read(input, scope.thread?.threadId);
    }),
  ),

  knowledge_write: McpToolAccess.actsAsCaller((input) =>
    Effect.gen(function* () {
      const identity = yield* resolveCallerIdentity;
      if (!identity.threadId) {
        return yield* new OrchestratorMcpFailure({
          code: "invalid_request",
          message: "knowledge_write requires an active thread context.",
        });
      }
      const service = yield* KnowledgeService.KnowledgeService;
      return yield* service.upsert(
        {
          ...(input.entryId !== undefined ? { entryId: input.entryId } : {}),
          scope: "thread",
          projectId: identity.projectId,
          threadId: identity.threadId,
          title: input.title,
          ...(input.summary !== undefined ? { summary: input.summary } : {}),
          content: input.content,
          ...(input.tags !== undefined ? { tags: input.tags } : {}),
          sourceThreadId: identity.threadId,
          ...(input.sourceFiles !== undefined ? { sourceFiles: input.sourceFiles } : {}),
        },
        identity.actor,
      );
    }),
  ),

  knowledge_propose_promote: McpToolAccess.actsAsCaller((input) =>
    Effect.gen(function* () {
      const identity = yield* resolveCallerIdentity;
      const service = yield* KnowledgeService.KnowledgeService;
      return yield* service.proposePromote(
        {
          targetScope: input.targetScope,
          targetProjectId: input.targetScope === "project" ? identity.projectId : null,
          mode: input.mode,
          ...(input.targetEntryId !== undefined ? { targetEntryId: input.targetEntryId } : {}),
          sourceThreadId: identity.threadId,
          ...(input.sourceEntryId !== undefined ? { sourceEntryId: input.sourceEntryId } : {}),
          title: input.title,
          ...(input.summary !== undefined ? { summary: input.summary } : {}),
          content: input.content,
          ...(input.tags !== undefined ? { tags: input.tags } : {}),
          ...(input.sourceFiles !== undefined ? { sourceFiles: input.sourceFiles } : {}),
          ...(input.rationale !== undefined ? { rationale: input.rationale } : {}),
        },
        identity.actor,
      );
    }),
  ),

  knowledge_delete: McpToolAccess.actsAsCaller((input) =>
    Effect.gen(function* () {
      const identity = yield* resolveCallerIdentity;
      if (!identity.threadId) {
        return yield* new OrchestratorMcpFailure({
          code: "invalid_request",
          message: "knowledge_delete requires an active thread context.",
        });
      }
      const service = yield* KnowledgeService.KnowledgeService;
      return yield* service.delete(
        { entryId: input.entryId },
        { restrictToThreadId: identity.threadId },
      );
    }),
  ),
} satisfies McpToolAccess.Handlers<typeof KnowledgeToolkit.tools>;

export const layer = McpToolAccess.toLayer(KnowledgeToolkit, handlers);
