// @effect-diagnostics nodeBuiltinImport:off - Snapshot keys hash small, bounded inputs synchronously.
import * as NodeCrypto from "node:crypto";
import type { ThreadId } from "@agentrouter/contracts";
import type * as Path from "effect/Path";

export const taskDeliveryDigest = (value: Uint8Array | string) =>
  NodeCrypto.createHash("sha256").update(value).digest("hex");

export const taskDeliveryStorage = (path: Path.Path, secretsDir: string, threadId: ThreadId) =>
  path.join(secretsDir, "task-delivery", taskDeliveryDigest(threadId));
