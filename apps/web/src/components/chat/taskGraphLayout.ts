import type { GraphNode } from "@agentrouter/contracts";

const NODE_WIDTH = 244;
const NODE_HEIGHT = 146;
const COLUMN_GAP = 60;
const ROW_GAP = 24;
const INSET = 24;
const STAGE_HEADER_HEIGHT = 28;
const BYPASS_LANE_STEP = 12;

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

  // Order each column by average parent row index to minimize edge crossings.
  const rowIndex = new Map<string, number>();
  columns[0]?.forEach((node, idx) => rowIndex.set(node.id, idx));
  for (let level = 1; level < columns.length; level += 1) {
    const column = columns[level]!;
    column.sort((left, right) => {
      const barycenter = (node: GraphNode) => {
        const parents = node.after.filter((id) => rowIndex.has(id));
        if (!parents.length) return Number.MAX_SAFE_INTEGER;
        return parents.reduce((sum, id) => sum + (rowIndex.get(id) ?? 0), 0) / parents.length;
      };
      return barycenter(left) - barycenter(right);
    });
    column.forEach((node, idx) => rowIndex.set(node.id, idx));
  }

  const bypassCount = nodes.reduce(
    (count, node) =>
      count +
      node.after.filter(
        (parent) => levels.has(parent) && (levels.get(node.id) ?? 0) - levels.get(parent)! > 1,
      ).length,
    0,
  );
  const bypassSpace = bypassCount > 0 ? Math.max(32, bypassCount * BYPASS_LANE_STEP + 16) : 0;
  const rows = Math.max(1, ...columns.map((column) => column.length));
  const bodyHeight = rows * NODE_HEIGHT + (rows - 1) * ROW_GAP;
  const top = INSET + STAGE_HEADER_HEIGHT + bypassSpace;
  const stages = columns.map((_, level) => ({
    level,
    x: INSET + level * (NODE_WIDTH + COLUMN_GAP),
  }));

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
      const adjacent = target.level === source.level + 1;
      const dx = Math.max(36, (x2 - x1) * 0.48);
      const lane = INSET + bypass * BYPASS_LANE_STEP;
      if (!adjacent) bypass += 1;
      return [
        {
          from: id,
          to: target.node.id,
          d: adjacent
            ? `M${x1} ${y1} C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2 - 4} ${y2}`
            : `M${x1} ${y1} H${x1 + 18} V${lane} H${x2 - 18} V${y2} H${x2 - 4}`,
          arrow: `M${x2 - 9} ${y2 - 4.5} L${x2 - 1} ${y2} L${x2 - 9} ${y2 + 4.5} Z`,
        },
      ];
    }),
  );

  const bottomBase = top + bodyHeight;
  let revisionLane = 0;
  const revisionEdges = placed.flatMap((source) => {
    const rev = source.node.revision;
    if (!rev) return [];
    const target = cards.get(rev.targetNodeId);
    if (!target) return [];
    const x1 = source.x + NODE_WIDTH / 2;
    const y1 = source.y + NODE_HEIGHT;
    const x2 = target.x + NODE_WIDTH / 2;
    const y2 = target.y + NODE_HEIGHT;
    const laneY = bottomBase + 26 + revisionLane * 24;
    revisionLane += 1;
    return [
      {
        from: source.node.id,
        to: target.node.id,
        maxRounds: rev.maxRounds,
        d: `M${x1} ${y1} V${laneY} H${x2} V${y2 + 4}`,
        arrow: `M${x2 - 4.5} ${y2 + 9} L${x2} ${y2 + 1} L${x2 + 4.5} ${y2 + 9} Z`,
        labelX: (x1 + x2) / 2,
        labelY: laneY - 5,
      },
    ];
  });
  const revisionSpace = revisionEdges.length > 0 ? 32 + revisionEdges.length * 24 : 0;

  return {
    width: INSET * 2 + NODE_WIDTH + Math.max(0, columns.length - 1) * (NODE_WIDTH + COLUMN_GAP),
    height: bottomBase + revisionSpace + INSET,
    cardWidth: NODE_WIDTH,
    cardHeight: NODE_HEIGHT,
    cards: placed,
    edges,
    revisionEdges,
    stages,
    hasCycle: remaining.size > 0,
  };
}

export function graphDependents(nodes: readonly GraphNode[], source: string) {
  const found = new Set([source]);
  for (const id of found) for (const node of nodes) if (node.after.includes(id)) found.add(node.id);
  found.delete(source);
  return found;
}

export function wouldCreateGraphCycle(
  nodes: readonly GraphNode[],
  fromId: string,
  toId: string,
): boolean {
  if (fromId === toId) return true;
  return graphDependents(nodes, toId).has(fromId);
}
