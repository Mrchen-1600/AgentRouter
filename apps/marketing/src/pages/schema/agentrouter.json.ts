import type { APIRoute } from "astro";

import { buildAgentRouterProjectFileJsonSchema } from "@agentrouter/shared/agentrouterProjectFile";

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(buildAgentRouterProjectFileJsonSchema(), null, 2)}\n`, {
    headers: { "Content-Type": "application/json" },
  });
