export type TurnDiffFileKind = "added" | "modified" | "deleted" | "renamed";

export interface TurnDiffFileSummary {
  readonly path: string;
  readonly previousPath?: string;
  readonly additions: number;
  readonly deletions: number;
}

export function parseTurnDiffFileKindsFromNameStatus(
  nameStatus: string,
): ReadonlyMap<string, TurnDiffFileKind> {
  const records = nameStatus.split("\0");
  const kinds = new Map<string, TurnDiffFileKind>();

  for (let index = 0; index < records.length; index += 1) {
    const status = records[index];
    if (!status) continue;
    const code = status[0];
    if (code === "R" || code === "C") {
      const nextPath = records[index + 2] ?? "";
      index += 2;
      if (nextPath.length === 0) continue;
      kinds.set(nextPath, code === "C" ? "added" : "renamed");
      continue;
    }
    const filePath = records[index + 1] ?? "";
    index += 1;
    if (filePath.length === 0) continue;
    if (code === "A") {
      kinds.set(filePath, "added");
    } else if (code === "D") {
      kinds.set(filePath, "deleted");
    } else {
      kinds.set(filePath, "modified");
    }
  }

  return kinds;
}

export function parseTurnDiffFilesFromNumstat(numstat: string): ReadonlyArray<TurnDiffFileSummary> {
  const records = numstat.split("\0");
  const files: TurnDiffFileSummary[] = [];

  for (let index = 0; index < records.length; index += 1) {
    const record = records[index]!;
    const counts = /^(\d+|-)\t(\d+|-)\t/.exec(record);
    if (!counts) continue;

    let path = record.slice(counts[0].length);
    let previousPath: string | undefined;
    if (path.length === 0) {
      previousPath = records[index + 1];
      path = records[index + 2] ?? "";
      index += 2;
    }
    if (path.length === 0) continue;

    files.push({
      path,
      ...(previousPath === undefined ? {} : { previousPath }),
      additions: counts[1] === "-" ? 0 : Number(counts[1]),
      deletions: counts[2] === "-" ? 0 : Number(counts[2]),
    });
  }

  return files.toSorted((left, right) => left.path.localeCompare(right.path));
}

export function isGitImport(
  file: TurnDiffFileSummary,
  authoredPaths: ReadonlySet<string> | null,
): boolean {
  return (
    authoredPaths !== null &&
    !authoredPaths.has(file.path) &&
    (file.previousPath === undefined || !authoredPaths.has(file.previousPath))
  );
}
