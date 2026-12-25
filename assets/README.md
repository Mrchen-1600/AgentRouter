# AgentRouter application artwork

The full-color launcher and browser icons use the [AgentRouter artwork](agentrouter/icon.jpg). The supplied JPEG has SHA-256 `f207ead35cfeb6f9cfabdf9b6c8f0ea5e7f01b3af495e717f3f638f79425ab20`. The monochrome mark used by Android notifications and the iOS widget is in [the mobile assets](../apps/mobile/assets/widget/AgentRouterMark.svg).

Run `vp run icons:export` to regenerate the desktop, mobile and web renditions. Run `vp run icons:check` to compare all generated files with their sources. Both commands use the repository's pinned sharp dependency. The existing channel-specific file paths support the packaging tools. All AgentRouter channels share the same artwork.
