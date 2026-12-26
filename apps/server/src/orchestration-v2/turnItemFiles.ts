import type { OrchestrationV2TurnItem } from "@agentrouter/contracts";

/** Returns paths from completed file changes and checkpoints, ignoring failed or denied edits. */
export function extractCompletedTurnItemFilePaths(
  item: OrchestrationV2TurnItem,
): ReadonlyArray<string> {
  if (item.type === "checkpoint") {
    return item.files.map((file) => file.path).filter((filePath) => filePath.trim().length > 0);
  }
  if (item.type !== "file_change" || item.status !== "completed") {
    return [];
  }
  const paths: string[] = [];
  if (item.changes && item.changes.length > 0) {
    for (const change of item.changes) {
      if (change.path.trim().length > 0) paths.push(change.path);
      if (change.oldPath && change.oldPath.trim().length > 0) paths.push(change.oldPath);
    }
  }
  if (paths.length === 0 && item.fileName.trim().length > 0) {
    paths.push(item.fileName);
  }
  return paths;
}
