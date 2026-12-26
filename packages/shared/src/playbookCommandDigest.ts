import { sha256 } from "@noble/hashes/sha2";

export interface DigestiblePlaybookCommand {
  readonly nodeId: string;
  readonly nodeKind: string;
  readonly command: string;
  readonly args?: readonly string[] | undefined;
}

export function playbookCommandDigest(commands: readonly DigestiblePlaybookCommand[]): string {
  const canonical = commands
    .map((entry) => [entry.nodeId, entry.nodeKind, entry.command, entry.args ?? null] as const)
    .sort((left, right) => left[0].localeCompare(right[0]));
  return Array.from(sha256(new TextEncoder().encode(JSON.stringify(canonical))), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
