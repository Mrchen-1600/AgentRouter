import { useState } from "react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { cn } from "../../lib/utils";

interface ParsedDiffFile {
  readonly path: string;
  readonly added: number;
  readonly removed: number;
  readonly lines: readonly string[];
}

function parseUnifiedDiff(text: string): readonly ParsedDiffFile[] {
  const rawLines = text.split(/\r?\n/);
  const files: { path: string; added: number; removed: number; lines: string[] }[] = [];
  let current: { path: string; added: number; removed: number; lines: string[] } | null = null;

  for (const line of rawLines) {
    if (line.startsWith("diff --git ")) {
      const match = /^diff --git a\/(.+?) b\/(.+)$/.exec(line);
      current = { path: match?.[2] ?? line.slice(11), added: 0, removed: 0, lines: [] };
      files.push(current);
      continue;
    }
    if (!current) continue;
    if (
      line.startsWith("index ") ||
      line.startsWith("--- ") ||
      line.startsWith("+++ ") ||
      line.startsWith("new file mode") ||
      line.startsWith("deleted file mode")
    ) {
      continue;
    }
    if (line.startsWith("+") && !line.startsWith("+++")) current.added += 1;
    else if (line.startsWith("-") && !line.startsWith("---")) current.removed += 1;
    current.lines.push(line);
  }
  return files;
}

export function TaskGraphDiffView({
  base,
  sha,
  text,
  truncated,
}: {
  base: string;
  sha: string;
  text: string;
  truncated: boolean;
}) {
  const files = parseUnifiedDiff(text);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());

  const toggle = (path: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });

  return (
    <div className="min-w-0 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
        <span className="font-mono">
          {base.slice(0, 9)} → {sha.slice(0, 9)}
          {files.length > 0 ? ` · ${files.length} 个文件` : ""}
          {truncated ? " · 预览已截断" : ""}
        </span>
      </div>
      {!text.trim() ? (
        <p className="rounded-lg border border-border/75 bg-muted/25 px-3 py-2 text-muted-foreground">
          无文件差异
        </p>
      ) : files.length === 0 ? (
        <pre className="max-h-80 overflow-auto rounded-lg border border-border/75 bg-muted/40 p-3 font-mono text-2xs leading-relaxed">
          {text}
        </pre>
      ) : (
        <div className="space-y-2">
          {files.map((file) => {
            const isOpen = !collapsed.has(file.path);
            return (
              <div
                key={file.path}
                className="overflow-hidden rounded-lg border border-border/80 bg-background"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(file.path)}
                  className="flex w-full items-center justify-between gap-2 bg-muted/30 px-2.5 py-2 text-start font-mono text-2xs hover:bg-muted/50"
                >
                  <span className="flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                    {isOpen ? (
                      <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate">{file.path}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {file.added > 0 && (
                      <span className="text-success-foreground">+{file.added}</span>
                    )}
                    {file.removed > 0 && (
                      <span className="ms-1.5 text-destructive">-{file.removed}</span>
                    )}
                  </span>
                </button>
                {isOpen && (
                  <div className="max-h-72 overflow-auto border-t border-border/70 py-1 font-mono text-2xs leading-5">
                    {file.lines.map((line, index) => (
                      <div
                        // Diff hunk lines have no stable key beyond index within the file snapshot.
                        // oxlint-disable-next-line react/no-array-index-key
                        key={index}
                        className={cn(
                          "px-2.5 whitespace-pre",
                          line.startsWith("+") && "bg-success/10 text-success-foreground",
                          line.startsWith("-") && "bg-destructive/10 text-destructive",
                          line.startsWith("@@") && "bg-muted/50 text-muted-foreground",
                        )}
                      >
                        {line || " "}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
