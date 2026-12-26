import { ProjectId, SourceControlProviderKind } from "@agentrouter/contracts";
import { describe, expect, it } from "vite-plus/test";

import { pullRequestSyncKey } from "./pullRequestSyncKey.ts";

describe("pullRequestSyncKey", () => {
  const reference = { projectId: ProjectId.make("project"), repository: "acme/web", number: 7 };
  it("resolves hostless references against the checkout host", () => {
    const canonicalKey = "github.com/acme/web";
    const identity = {
      canonicalKey,
      provider: SourceControlProviderKind.make("github"),
      name: "web",
      displayName: "acme/web",
      locator: {
        source: "git-remote" as const,
        remoteName: "origin",
        remoteUrl: `https://${canonicalKey}`,
      },
    };
    const expected = { host: "github.com", repository: "acme/web", number: 7 };
    expect(pullRequestSyncKey(reference, identity)).toEqual(expected);
    expect(pullRequestSyncKey({ ...reference, host: "github.com" }, identity)).toEqual(expected);
  });
  it("normalizes explicit hosts without requiring a checkout", () => {
    expect(
      pullRequestSyncKey({ ...reference, host: "github.com", repository: "acme/web" }),
    ).toEqual({ host: "github.com", repository: "acme/web", number: 7 });
    expect(pullRequestSyncKey(reference)).toBeNull();
  });
});
