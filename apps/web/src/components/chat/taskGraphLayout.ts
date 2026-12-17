import type { GraphNode } from "@agentrouter/contracts";

const NODE_WIDTH = 164;
const NODE_HEIGHT = 108;
const COLUMN_GAP = 32;
const ROW_GAP = 24;
const INSET = 12;
const BYPASS_SPACE = 40;

export function taskGraphLayout(nodes: readonly GraphNode[]) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const levels = new Map<string, number>();
  const remaining = new Set(byId.keys());
  const columns: GraphNode[][] = [];
  while (remaining.size) {
    const ready = Array.from(remaining).filter((id) =>
      byId.get(id)!.after.every((parent) => !byId.has(parent) || levels.has(parent)),
    );
    if (!ready.length) break;
    for (const id of ready) {
      const node = byId.get(id)!;
      const level = 1 + Math.max(-1, ...node.after.map((parent) => levels.get(parent) ?? -1));
      levels.set(id, level);
      remaining.delete(id);
      (columns[level] ??= []).push(node);
    }
  }
  if (remaining.size) columns.push(nodes.filter((node) => remaining.has(node.id)));

  const rows = Math.max(1, ...columns.map((column) => column.length));
  const bodyHeight = rows * NODE_HEIGHT + (rows - 1) * ROW_GAP;
  const hasBypass = nodes.some((node) =>
    node.after.some(
      (parent) => levels.has(parent) && (levels.get(node.id) ?? 0) - levels.get(parent)! > 1,
    ),
  );
  const top = INSET + (hasBypass ? BYPASS_SPACE : 0);
  const placed = columns.flatMap((column, level) =>
    column.map((node, row) => ({
      node,
      level,
      x: INSET + level * (NODE_WIDTH + COLUMN_GAP),
      y: top + (row + (rows - column.length) / 2) * (NODE_HEIGHT + ROW_GAP),
    })),
  );
  const cards = new Map(placed.map((card) => [card.node.id, card]));
  let bypass = 0;
  const edges = placed.flatMap((target) =>
    target.node.after.flatMap((id) => {
      const source = cards.get(id);
      if (!source || !levels.has(target.node.id) || source.level >= target.level) return [];
      const x1 = source.x + NODE_WIDTH;
      const y1 = source.y + NODE_HEIGHT / 2;
      const x2 = target.x;
      const y2 = target.y + NODE_HEIGHT / 2;
      const mid = (x1 + x2) / 2;
      const lane = INSET + (bypass % 4) * 8;
      const adjacent = target.level === source.level + 1;
      if (!adjacent) bypass += 1;
      return [
        {
          from: id,
          to: target.node.id,
          d: adjacent
            ? `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2 - 3} ${y2}`
            : `M${x1} ${y1} H${x1 + 12} V${lane} H${x2 - 12} V${y2} H${x2 - 3}`,
          arrow: `M${x2 - 8} ${y2 - 4} L${x2 - 2} ${y2} L${x2 - 8} ${y2 + 4} Z`,
        },
      ];
    }),
  );
  return {
    width: INSET * 2 + NODE_WIDTH + Math.max(0, columns.length - 1) * (NODE_WIDTH + COLUMN_GAP),
    height: top + bodyHeight + INSET,
    cardWidth: NODE_WIDTH,
    cardHeight: NODE_HEIGHT,
    cards: placed,
    edges,
    hasCycle: remaining.size > 0,
  };
}

export function graphDependents(nodes: readonly GraphNode[], source: string) {
  const found = new Set([source]);
  for (const id of found) for (const node of nodes) if (node.after.includes(id)) found.add(node.id);
  found.delete(source);
  return found;
}
