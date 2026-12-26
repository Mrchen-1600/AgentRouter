import {
  agentRoleTemplates,
  GraphError,
  graphPlanIssue,
  type AgentRoleId,
  type GraphNode,
  type GraphPlan,
  type ModelSelection,
  type ProjectAgentRole,
  type ProviderInstanceId,
  type RuntimeMode,
} from "@agentrouter/contracts";
import type { TaskGraphDraftGenerationResult } from "@agentrouter/provider-core/server/textGeneration";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";

const IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "out",
  ".next",
  ".nuxt",
  ".turbo",
  ".vite-plus",
  ".agentrouter-runtime",
  "target",
  "__pycache__",
  ".venv",
  "venv",
  ".idea",
  ".vscode",
]);

const SUBTREE_DIRS = new Set([
  "apps",
  "packages",
  "src",
  "server",
  "client",
  "web",
  "backend",
  "frontend",
  "services",
  "cmd",
  "internal",
  "lib",
]);

const CONTEXT_FILES = [
  "package.json",
  "pyproject.toml",
  "Cargo.toml",
  "go.mod",
  "README.zh-CN.md",
  "README.md",
  "AGENTS.md",
] as const;

const MAX_FILE_EXCERPT = 1_400;
const MAX_TOTAL_SNAPSHOT = 6_000;

export interface AvailablePlannerModel {
  readonly instanceId: ProviderInstanceId;
  readonly providerName: string;
  readonly slug: string;
  readonly name: string;
}

export const collectProjectSnapshot = Effect.fn("TaskGraphDraft.collectProjectSnapshot")(function* (
  cwd: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const sections: string[] = [];

  const rootEntries = yield* fs
    .readDirectory(cwd)
    .pipe(Effect.orElseSucceed((): ReadonlyArray<string> => []));
  const visible = rootEntries
    .filter((entry) => !IGNORED_DIRS.has(entry))
    .toSorted()
    .slice(0, 40);

  if (visible.length > 0) {
    const treeLines: string[] = [];
    for (const entry of visible) {
      const fullPath = path.join(cwd, entry);
      const stat = yield* fs.stat(fullPath).pipe(Effect.orElseSucceed(() => null));
      if (stat?.type === "Directory") {
        treeLines.push(`- ${entry}/`);
        if (SUBTREE_DIRS.has(entry)) {
          const children = yield* fs
            .readDirectory(fullPath)
            .pipe(Effect.orElseSucceed((): ReadonlyArray<string> => []));
          const childVisible = children
            .filter((child) => !IGNORED_DIRS.has(child))
            .toSorted()
            .slice(0, 20);
          if (childVisible.length > 0) {
            treeLines.push(`  (${childVisible.join(", ")})`);
          }
        }
      } else {
        treeLines.push(`- ${entry}`);
      }
    }
    sections.push(`Directory layout:\n${treeLines.join("\n")}`);
  }

  let budget = MAX_TOTAL_SNAPSHOT - sections.join("\n\n").length;
  for (const filename of CONTEXT_FILES) {
    if (budget <= 200) break;
    const fullPath = path.join(cwd, filename);
    const stat = yield* fs.stat(fullPath).pipe(Effect.orElseSucceed(() => null));
    if (!stat || stat.type !== "File") continue;
    const content = yield* fs.readFileString(fullPath).pipe(Effect.orElseSucceed(() => ""));
    const trimmed = content.trim();
    if (!trimmed) continue;
    const excerpt = trimmed.slice(0, Math.min(MAX_FILE_EXCERPT, budget - 80));
    sections.push(`${filename}:\n${excerpt}`);
    budget -= excerpt.length + filename.length + 4;
  }

  return sections.join("\n\n") || "(Empty workspace)";
});

export function availableGraphRoles(
  configured: readonly ProjectAgentRole[] | undefined,
): readonly ProjectAgentRole[] {
  const merged = new Map<string, ProjectAgentRole>();
  for (const id of Object.keys(agentRoleTemplates) as (keyof typeof agentRoleTemplates)[]) {
    merged.set(id, { id, ...agentRoleTemplates[id] });
  }
  for (const role of configured ?? []) {
    merged.set(role.id, role);
  }
  return [...merged.values()].filter((role) => !role.readOnly);
}

export function buildTaskGraphDraftPrompt(input: {
  readonly userPrompt: string;
  readonly projectTitle: string;
  readonly projectSnapshot: string;
  readonly savedProjectContext?: string | undefined;
  readonly roles: readonly ProjectAgentRole[];
  readonly models: readonly AvailablePlannerModel[];
  readonly defaultModel: ModelSelection;
  readonly isScratchProject: boolean;
}): string {
  const roleLines = input.roles.map((role) => {
    const summary =
      role.prompt
        .split("\n")
        .find((line) => line.trim() && !line.includes("{{"))
        ?.trim() ?? role.label;
    return `- ${role.id} (${role.label}): ${summary.slice(0, 120)}`;
  });

  const modelLines = input.models.map(
    (model) =>
      `- instanceId="${model.instanceId}", slug="${model.slug}" (${model.providerName} / ${model.name})`,
  );

  return [
    "You are an expert technical lead designing a multi-agent Task Graph (DAG) draft for AgentRouter.",
    "Given the user's natural-language requirement and the real project context below, design a practical, right-sized execution plan.",
    "Return ONLY a JSON object with keys: goal, projectContext, nodes.",
    "",
    "Each node in nodes MUST have these exact keys:",
    "- id: short unique ASCII slug matching ^[a-zA-Z0-9_-]{1,64}$ (e.g. research, design, backend, frontend, test, review)",
    "- title: concise human-readable node title (<= 80 chars)",
    "- task: concrete, actionable instructions tailored to this repository's actual modules/directories and acceptance criteria",
    "- role: MUST be one of the available role ids listed below",
    "- after: array of prerequisite node ids (must be a valid acyclic DAG)",
    '- workspace: one of "shared", "worktree", "integrated"',
    '- modelInstanceId: one of the available model instanceIds below (or "" to inherit default)',
    '- modelSlug: matching model slug for modelInstanceId (or "" to inherit default)',
    "",
    "Planning rules:",
    "- Respond in the same language as the user's requirement (use Chinese when the user writes Chinese).",
    "- goal: clearly summarize the overall deliverable and acceptance outcome.",
    "- projectContext: concise project background grounded in the real project snapshot (tech stack, layout, conventions).",
    "- Design 2 to 6 cohesive nodes (or 1 if truly trivial). Split independent parallel tracks (e.g. backend + frontend) only when the project structure and requirement genuinely benefit from parallelism.",
    "- Include a design/research node first when the user asks for designing a solution or the task has architectural choices.",
    input.isScratchProject
      ? '- This is a scratch non-Git project: every node MUST use workspace="shared".'
      : '- Workspace choices: use "shared" for read-only research/design; use "worktree" for independent implementation/test nodes that edit code; use "integrated" for a final review/verification node ONLY when at least one prerequisite node uses "worktree" or "integrated".',
    "- Choose the most suitable available model for each node's role from the available models list. If multiple providers/models are available, pick stronger reasoning models for design/review and capable coding models for implementation.",
    "- Every model in Available models has already been verified as enabled and within quota. Only choose from this list (or leave empty to inherit Default model); never invent or pick unlisted models.",
    "",
    `Project: ${input.projectTitle}`,
    ...(input.savedProjectContext?.trim()
      ? ["", "Saved project background:", input.savedProjectContext.trim().slice(0, 2000)]
      : []),
    "",
    "Workspace snapshot:",
    input.projectSnapshot,
    "",
    "Available roles:",
    ...roleLines,
    "",
    `Default model: instanceId="${input.defaultModel.instanceId}", slug="${input.defaultModel.model}"`,
    "Available models:",
    ...(modelLines.length > 0
      ? modelLines
      : [`- instanceId="${input.defaultModel.instanceId}", slug="${input.defaultModel.model}"`]),
    "",
    "User requirement:",
    input.userPrompt.trim(),
  ].join("\n");
}

function sanitizeNodeId(raw: string, used: Set<string>, index: number): string {
  const cleaned = raw
    .trim()
    .replaceAll(/[^a-zA-Z0-9_-]+/g, "_")
    .replaceAll(/^_+|_+$/g, "")
    .slice(0, 48);
  const base = cleaned || `node_${index + 1}`;
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}_${suffix++}`;
  }
  used.add(candidate);
  return candidate;
}

function hasPath(edges: ReadonlyMap<string, readonly string[]>, start: string, target: string) {
  const visited = new Set<string>();
  const stack = [start];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === target) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const next of edges.get(current) ?? []) stack.push(next);
  }
  return false;
}

export function normalizeGeneratedTaskGraphPlan(
  raw: TaskGraphDraftGenerationResult,
  options: {
    readonly userPrompt: string;
    readonly defaultModel: ModelSelection;
    readonly mode: RuntimeMode;
    readonly roles: readonly ProjectAgentRole[];
    readonly models: readonly AvailablePlannerModel[];
    readonly isScratchProject: boolean;
  },
): Effect.Effect<GraphPlan, GraphError> {
  const roleById = new Map(options.roles.map((role) => [role.id, role]));
  const fallbackRoleId: AgentRoleId =
    (roleById.has("implementation")
      ? "implementation"
      : roleById.has("general")
        ? "general"
        : options.roles[0]?.id) ?? "implementation";
  const modelLookup = new Map(
    options.models.map((model) => [`${model.instanceId}\0${model.slug}`, model]),
  );

  const rawNodes = raw.nodes.slice(0, 16);
  if (rawNodes.length === 0) {
    return Effect.fail(new GraphError({ message: "模型未生成任何任务节点，请重试或换一个模型。" }));
  }

  const usedIds = new Set<string>();
  const idMap = new Map<string, string>();
  const intermediate = rawNodes.map((node, index) => {
    const id = sanitizeNodeId(node.id, usedIds, index);
    if (node.id.trim()) idMap.set(node.id.trim(), id);
    idMap.set(id, id);
    return { raw: node, id };
  });

  // Build acyclic dependency lists, preferring forward edges in plan order over backward edges.
  const indexById = new Map(intermediate.map((item, idx) => [item.id, idx]));
  const depsByNode = new Map<string, string[]>(intermediate.map((item) => [item.id, []]));
  const addEdges = (forwardOnly: boolean) => {
    for (const item of intermediate) {
      const targetIndex = indexById.get(item.id)!;
      const validAfter = depsByNode.get(item.id)!;
      for (const dep of item.raw.after) {
        const mapped = idMap.get(dep.trim());
        if (!mapped || mapped === item.id || validAfter.includes(mapped)) continue;
        const isForward = (indexById.get(mapped) ?? 0) < targetIndex;
        if (forwardOnly !== isForward) continue;
        if (hasPath(depsByNode, mapped, item.id)) continue;
        validAfter.push(mapped);
      }
    }
  };
  addEdges(true);
  addEdges(false);

  const workspaceById = new Map<string, GraphNode["workspace"]>();
  for (const item of intermediate) {
    const requested = item.raw.workspace;
    const workspace: GraphNode["workspace"] = options.isScratchProject
      ? "shared"
      : requested === "shared" || requested === "worktree" || requested === "integrated"
        ? requested
        : "worktree";
    workspaceById.set(item.id, workspace);
  }

  // Ensure every integrated node actually has at least one code-producing prerequisite.
  for (const item of intermediate) {
    if (workspaceById.get(item.id) !== "integrated") continue;
    const after = depsByNode.get(item.id) ?? [];
    const hasCodeParent = after.some((parentId) => {
      const parentWorkspace = workspaceById.get(parentId);
      return parentWorkspace === "worktree" || parentWorkspace === "integrated";
    });
    if (!hasCodeParent) {
      workspaceById.set(item.id, options.isScratchProject ? "shared" : "worktree");
    }
  }

  const isAvailableModel = (selection: ModelSelection | undefined) =>
    selection !== undefined && modelLookup.has(`${selection.instanceId}\0${selection.model}`);

  const nodes: GraphNode[] = intermediate.map((item, index) => {
    const rawRole = item.raw.role.trim();
    const role = roleById.get(rawRole as AgentRoleId) ?? roleById.get(fallbackRoleId);
    const roleId = role?.id ?? fallbackRoleId;
    const workspace = workspaceById.get(item.id) ?? "worktree";
    const roleAllows = (selection: ModelSelection) =>
      !role?.allowedModels ||
      role.allowedModels.some(
        (allowed) =>
          allowed.instanceId === selection.instanceId && allowed.model === selection.model,
      );
    const candidateModel =
      item.raw.modelInstanceId.trim() && item.raw.modelSlug.trim()
        ? modelLookup.get(`${item.raw.modelInstanceId.trim()}\0${item.raw.modelSlug.trim()}`)
        : undefined;
    const candidateSelection =
      candidateModel !== undefined
        ? { instanceId: candidateModel.instanceId, model: candidateModel.slug }
        : undefined;
    const allowedByRole = candidateSelection !== undefined && roleAllows(candidateSelection);
    // Pin an available model when the role's default model is unavailable or quota-exhausted.
    const fallbackNodeModel: ModelSelection | undefined =
      role?.defaultModel && !isAvailableModel(role.defaultModel)
        ? isAvailableModel(options.defaultModel) && roleAllows(options.defaultModel)
          ? options.defaultModel
          : options.models
              .map((model) => ({ instanceId: model.instanceId, model: model.slug }))
              .find(roleAllows)
        : undefined;
    const resolvedModel = allowedByRole ? candidateSelection : fallbackNodeModel;
    const title = item.raw.title.trim().slice(0, 160) || `节点 ${index + 1}`;
    const task = item.raw.task.trim().slice(0, 8000) || options.userPrompt.trim();

    return {
      id: item.id,
      title,
      task,
      role: roleId,
      after: depsByNode.get(item.id) ?? [],
      workspace,
      ...(workspace === "worktree" ? { autoCapture: true } : {}),
      ...(resolvedModel ? { model: resolvedModel } : {}),
    };
  });

  const projectContext = raw.projectContext.trim().slice(0, 8000);
  const plan: GraphPlan = {
    goal: raw.goal.trim().slice(0, 8000) || options.userPrompt.trim().slice(0, 8000),
    ...(projectContext ? { projectContext } : {}),
    model: options.defaultModel,
    mode: options.mode,
    nodes,
  };

  const issue = graphPlanIssue(plan);
  if (issue) {
    return Effect.fail(new GraphError({ message: `生成的任务图草稿未通过校验：${issue}` }));
  }
  return Effect.succeed(plan);
}
