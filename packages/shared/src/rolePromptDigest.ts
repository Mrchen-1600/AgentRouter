import { sha256 } from "@noble/hashes/sha2";

export function rolePromptDigest(prompts: readonly (readonly [string, string])[]): string {
  return Array.from(sha256(new TextEncoder().encode(JSON.stringify(prompts))), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
