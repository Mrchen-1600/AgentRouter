import type { VercelConfig } from "@vercel/config/v1";

export const config: VercelConfig = {
  git: { deploymentEnabled: false },
  installCommand: "npm install -g vite-plus && vp install --filter '@agentrouter/marketing...'",
  buildCommand: "vp run --filter @agentrouter/marketing build",
  outputDirectory: "dist",
  trailingSlash: false,
};
