import { EnvironmentAuthInvalidError, EnvironmentScopeRequiredError } from "@agentrouter/contracts";
import { describe, expect, it } from "@effect/vitest";

import { mapRemoteEnvironmentError } from "./errors.ts";
import { RemoteEnvironmentAuthFetchError, RemoteEnvironmentAuthTimeoutError } from "../rpc/http.ts";

describe("mapRemoteEnvironmentError", () => {
  it("maps authentication and scope failures to blocked errors", () => {
    expect(
      mapRemoteEnvironmentError(
        new EnvironmentAuthInvalidError({
          code: "auth_invalid",
          reason: "invalid_credential",
          traceId: "trace-auth",
        }),
      ),
    ).toMatchObject({
      _tag: "ConnectionBlockedError",
      reason: "authentication",
      hop: "server",
      traceId: "trace-auth",
    });

    expect(
      mapRemoteEnvironmentError(
        new EnvironmentScopeRequiredError({
          code: "insufficient_scope",
          requiredScope: "orchestration:read",
          traceId: "trace-scope",
        }),
      ),
    ).toMatchObject({
      _tag: "ConnectionBlockedError",
      reason: "permission",
      hop: "server",
      traceId: "trace-scope",
    });
  });

  it.each([
    {
      error: new RemoteEnvironmentAuthFetchError({
        message: "Failed to fetch remote environment endpoint.",
        cause: new TypeError("Failed to fetch"),
      }),
      reason: "network",
    },
    {
      error: new RemoteEnvironmentAuthTimeoutError({
        requestUrl: "https://environment.example.test",
        timeoutMs: 10_000,
      }),
      reason: "timeout",
    },
  ])("maps transport failures to transient errors: $reason", ({ error, reason }) => {
    expect(mapRemoteEnvironmentError(error)).toMatchObject({
      _tag: "ConnectionTransientError",
      reason,
      detail: error.message,
      hop: "server",
    });
  });
});
