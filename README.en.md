<div align="center">

<img src="assets/prod/logo.svg" width="92" height="92" alt="AgentRouter Logo" />

# AgentRouter

**Bring all your favorite AI coding agents into one local-first workspace — orchestrate parallel teamwork in isolated sandboxes with full visibility and control.**

<p>
  <a href="README.md">简体中文</a> · <strong>English</strong>
</p>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3B49DF?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Local--First-Code%20%26%20Secrets%20Stay%20Local-0284C7?style=flat-square" alt="Local-First" />
  <img src="https://img.shields.io/badge/Clients-Web%20%7C%20Desktop%20%7C%20iOS%20%7C%20Android-6D28D9?style=flat-square" alt="Cross Platform" />
  <img src="https://img.shields.io/badge/Agents-10%2B%20Coding%20Agents-0F766E?style=flat-square" alt="Multi-Agent" />
</p>

<p>
  <a href="#why-agentrouter">Why AgentRouter</a> ·
  <a href="#key-highlights">Key Highlights</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#supported-ai-agents">Supported Agents</a> ·
  <a href="#project-structure">Project Structure</a> ·
  <a href="#documentation">Documentation</a>
</p>

</div>

---

## Why AgentRouter?

Great AI coding tools are everywhere today (Claude Code, Codex, Cursor, OpenCode, and more), yet using them on real-world projects quickly gets messy:

| Common Pain Points                                                                                | With AgentRouter                                                                                                                           |
| :------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------- |
| Juggling a dozen terminal tabs and scattered chat logs across different AI CLIs                   | **One workspace for 10+ AI agents** — unified history, live diffs, and persistent terminals                                                |
| One agent gets overwhelmed on big features; running several at once causes conflicting file edits | **Visual Task Graph + Isolated Sandboxes** — agents build in parallel without overwriting each other, then merge cleanly for review        |
| Repeating project conventions in every new chat; agents keep hitting the same pitfalls            | **3-Tier Shared Knowledge Base** — live task blackboard during runs plus automatic project knowledge distillation                          |
| Black-box execution that can break files, spin in loops, or stall overnight on rate limits        | **Visual Trace + Invisible Snapshots + Guardrails** — one-click rollback, automatic run limits, and model failover                         |
| Stuck at your main desk just to check progress or approve a single command                        | **Local-First, Controllable Anywhere** — code and credentials stay on your machine while you monitor and steer from desktop, web, or phone |

---

## Key Highlights

### 1. Visual Task Graph: Coordinate Multiple AI Agents Like a Real Engineering Team

For multi-step features, open the **Task Graph** studio right from the composer instead of cramming everything into one chat thread:

- **AI-Drafted Plans**: Describe your goal and let AgentRouter inspect your project layout to draft a structured task plan with roles and dependencies — refine anything before hitting start.
- **Parallel Where Possible, Ordered Where Needed**: Independent tasks (like frontend and backend) run concurrently, while downstream nodes (like code review and testing) automatically wait for every prerequisite to finish.
- **9 Built-in Specialist Roles + Custom Project Roles**: Ready-to-use templates for General Development, Frontend, Backend, Debugging, Code Review, Testing, Architecture Design, Code Research, and General tasks. Customize prompts, variables, allowed models, read-only guards, and permission ceilings per role — and preview the exact instructions each agent will receive before starting.
- **Crash-Proof & Self-Healing**: Plans and progress live safely on your local server. Close the app or restart your machine and pick up right where you left off. Transient errors, timeouts, and rate limits can automatically retry with backoff or fail over to a backup model.

```mermaid
flowchart LR
    A["1. Describe Goal<br/>AI scans project & drafts plan"] --> B["2. Assign Roles & Sandboxes<br/>Tune tasks, models & limits"]

    subgraph Parallel ["3. Parallel Isolated Development"]
        direction TB
        C1["Frontend Agent<br/>Isolated Sandbox A"]
        C2["Backend Agent<br/>Isolated Sandbox B"]
        BB[("Shared Task Blackboard<br/>Sync APIs & findings live")]
        C1 <--> BB
        C2 <--> BB
    end

    B --> C1
    B --> C2

    C1 --> D["4. Combine Changes<br/>Auto-build integration sandbox"]
    C2 --> D

    D --> E["5. Independent Verification<br/>Code Review + Testing Agents"]
    E --> F{"6. Your Final Approval<br/>Inspect combined diff"}
    F -- "Approve" --> G["Safely apply to main workspace"]
    F -- "Request fixes" --> C1

    classDef step fill:#eef2ff,stroke:#4f46e5,stroke-width:1.5px,color:#1e1b4b
    classDef worker fill:#e0f2fe,stroke:#0284c7,stroke-width:1.5px,color:#0c4a6e
    classDef board fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
    classDef decision fill:#f3e8ff,stroke:#7c3aed,stroke-width:1.5px,color:#4c1d95
    classDef success fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d

    class A,B,D,E step
    class C1,C2 worker
    class BB board
    class F decision
    class G success
```

---

### 2. Isolated Code Sandboxes & Invisible Snapshots

- **Git Worktree Isolation**: Parallel agents work in separate Git worktrees and branches so your main checkout stays untouched. You choose which uncommitted files to include from each developer node, review the combined result at a fixed Git revision, and only apply changes to your main branch after explicit approval.
- **Automatic Invisible Snapshots**: Every conversation turn automatically captures a lightweight snapshot without adding noise to your Git commit history. Roll back any step with a single click.
- **Deep GitHub & GitLab Integration**: Browse and review pull requests directly inside the app, generate step-by-step **AI Review Guides**, merge or rebase entire PR stacks, and let agents **watch PRs** automatically (tracking CI failures, review comments, and merge conflicts).

---

### 3. Unified Hub for 10+ AI Coding Agents with Side-by-Side Comparison & Failover

- **Zero Vendor Lock-in**: Mix and match the best models in one project — use one model to design the architecture, another to implement, and a third to perform an unbiased code review.
- **Side-by-Side Model Bake-Off**: In any Git project, `Shift+Click` multiple models in the picker to send the exact same prompt to separate isolated sandboxes simultaneously and compare their solutions side by side.
- **Multi-Account & Automatic Failover**: Configure multiple accounts or custom endpoints per provider. When a provider hits a usage limit or fails, automatically switch to a fallback model or schedule auto-resume right when the quota resets.

---

### 4. Self-Evolving 3-Tier Shared Knowledge Base

Stop repeating architecture context on every new thread and keep subagents aligned across isolated sandboxes:

- **Task Blackboard (Per Task)**: The lead agent and all child agents share one live blackboard — even across separate Git worktrees — making handoffs seamless.
- **Project Knowledge (Per Repository)**: Automatically mounts project docs like `AGENTS.md` / `CLAUDE.md`, plus your own notes and uploaded reference files.
- **Global Knowledge (Across Projects)**: Reusable personal preferences, engineering standards, and playbooks available everywhere.
- **Auto-Distillation & Staleness Alerts**: After substantive runs, AgentRouter automatically distills reusable learnings into reviewable knowledge proposals. When linked source files change, affected entries are automatically flagged as stale and refreshed.

```mermaid
flowchart LR
    subgraph Runtime ["During Execution"]
        M["Lead & Child Agents"] <--> T["Task Blackboard<br/>Live handoffs across sandboxes"]
    end

    T -->|"Auto-distill after runs"| P["Knowledge Proposals<br/>Review or auto-save"]

    subgraph Assets ["Long-Term Knowledge"]
        direction TB
        PK["Project Knowledge<br/>Auto-mounts AGENTS.md & rules"]
        GK["Global Knowledge<br/>Cross-project playbooks & style"]
    end

    P --> PK
    P --> GK

    Code["Linked source files change"] -.->|"Auto-detect staleness & refresh"| PK
    PK -->|"Injected into future tasks"| Next["New Tasks<br/>Agents know your repo on turn 1"]
    GK -->|"Injected into future tasks"| Next

    classDef active fill:#e0f2fe,stroke:#0284c7,stroke-width:1.5px,color:#0c4a6e
    classDef distill fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
    classDef store fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d
    classDef trigger fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,color:#1e293b

    class M,T active
    class P distill
    class PK,GK,Next store
    class Code trigger
```

---

### 5. Full Observability, Runaway Guardrails & Post-Run Automation

- **Visual Activity Tree (GitTree) & Exact Code Jumps**: Follow every message, shell command, tool call, and file edit in a structured tree instead of scrolling endless logs. File paths and line ranges cited in summaries jump straight to the exact highlighted lines in the built-in file viewer.
- **4 Permission Modes**: Choose between **Supervised** (approve every command and edit), **Auto-accept edits**, **Auto** (smart review), or **Full access** per thread or per role.
- **Runaway Protection Guardrails**: Cap maximum turns, wall-clock runtime, subagent nesting depth, and concurrent subagents per project to prevent infinite loops and runaway token spend.
- **Post-Run Hooks, Schedules & Webhook Alerts**:
  - Trigger local commands automatically after edits or completed task graphs (e.g., auto-format, lint, or run tests);
  - Schedule recurring agent tasks on a cron/interval basis;
  - Send signed webhook alerts (Slack, Feishu, DingTalk, or custom endpoints) whenever a task needs approval, hits a limit, or finishes.

---

### 6. Local-First Privacy with Seamless Multi-Device Control

- **Your Machine, Your Data**: The core engine runs directly on your own computer or dev server. Source code, Git credentials, and local sessions stay under your control without mandatory cloud relays.
- **Consistent Cross-Platform Clients**: Use the clean **Web workspace**, the native **Electron desktop app** (macOS / Windows / Linux), or the **iOS & Android mobile apps**.
- **Connect Securely from Anywhere**: Pair over LAN, **Tailscale HTTPS**, or **desktop-managed SSH**. Inspect and even take live interactive control of the host's **built-in shared browser** straight from your phone or laptop. Connect multiple machines for load balancing and cross-machine task delegation.
- **Open Ecosystem**: Expose your workspace safely via **OAuth MCP** and CLI commands so outside agents and scripts can start, steer, and monitor tasks.

```mermaid
flowchart LR
    subgraph Devices ["Your Devices Anywhere"]
        direction TB
        D1["Desktop / Browser<br/>macOS · Windows · Linux"]
        D2["Native Mobile App<br/>iOS · Android"]
        D3["External Tools<br/>MCP OAuth · CLI"]
    end

    subgraph Network ["Direct Encrypted Access"]
        direction TB
        N1["Localhost / LAN"]
        N2["Tailscale HTTPS"]
        N3["Managed SSH Tunnel"]
    end

    subgraph Host ["Your Workstation / Dev Server"]
        direction TB
        S["AgentRouter Local Engine"]
        R["Local Repos · Git · Credentials · Shared Browser"]
        S <--> R
    end

    D1 <--> N1
    D2 <--> N2
    D1 <--> N3
    D3 <--> N2

    N1 <--> S
    N2 <--> S
    N3 <--> S

    classDef client fill:#eef2ff,stroke:#4f46e5,stroke-width:1.5px,color:#1e1b4b
    classDef net fill:#f1f5f9,stroke:#475569,stroke-width:1.5px,color:#0f172a
    classDef host fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d

    class D1,D2,D3 client
    class N1,N2,N3 net
    class S,R host
```

---

## System Architecture

AgentRouter follows a **local core engine + thin multi-platform clients + pluggable agent adapters** design. All execution (agent CLIs, terminals, Git, files, headless browser) stays on the machine that owns the workspace, while web, desktop, and mobile clients stay in sync through typed real-time streams.

```mermaid
flowchart TB
    subgraph L1 ["Client Layer"]
        direction LR
        Web["Web Workspace<br/>React + Vite"]
        Desktop["Desktop App<br/>Electron"]
        Mobile["Mobile App<br/>iOS / Android"]
        Ext["External Clients<br/>MCP Server / CLI"]
    end

    subgraph L2 ["AgentRouter Local Engine (apps/server)"]
        direction LR
        Orch["Durable Orchestrator<br/>Crash-safe state & resume"]
        Graph["Task Graph Studio<br/>AI planner · Dependencies · Self-heal"]
        KB["3-Tier Knowledge<br/>Blackboard · Project · Global"]
        Guard["Guardrails & Hooks<br/>Limits · Post-run · Webhooks"]
        Trace["Trace & Snapshots<br/>GitTree · Invisible rollback"]
    end

    subgraph L3 ["Isolated Execution & Dev Infrastructure"]
        direction LR
        WT["Git Worktree Sandboxes"]
        Term["Persistent Terminals & Shared Browser"]
        SCM["GitHub / GitLab Integration"]
    end

    subgraph L4 ["Unified AI Agent Adapters"]
        direction LR
        P1["Claude Code"]
        P2["OpenAI Codex"]
        P3["Cursor / OpenCode"]
        P4["Grok / Kiro / Antigravity"]
        P5["Pi / Muse / fx / ACP"]
    end

    Web & Desktop & Mobile & Ext <--> Orch
    Orch <--> Graph
    Orch <--> KB
    Orch <--> Guard
    Orch <--> Trace

    Orch --> WT & Term & SCM
    Orch --> P1 & P2 & P3 & P4 & P5

    classDef ui fill:#eef2ff,stroke:#4f46e5,stroke-width:1.5px,color:#1e1b4b
    classDef core fill:#e0f2fe,stroke:#0284c7,stroke-width:1.5px,color:#0c4a6e
    classDef infra fill:#fef3c7,stroke:#d97706,stroke-width:1.5px,color:#78350f
    classDef provider fill:#dcfce7,stroke:#16a34a,stroke-width:1.5px,color:#14532d

    class Web,Desktop,Mobile,Ext ui
    class Orch,Graph,KB,Guard,Trace core
    class WT,Term,SCM infra
    class P1,P2,P3,P4,P5 provider
```

---

## Quick Start

<a id="install-vp"></a>

### Prerequisites

1. **Install [Vite+ (`vp`)](https://viteplus.dev/guide/)**: It automatically manages the pinned Node.js runtime (Node 26) — no manual Node version setup needed.
2. **Install Git**: Needed for isolated worktree sandboxes, snapshots, and diff inspection.
3. **Authenticate at least one AI coding agent** (optional): e.g. Claude Code, Codex, or OpenCode.
   > 💡 **Want to explore the UI with zero API cost first?** Development mode automatically registers a local **`Replay (dev)`** agent that streams realistic simulated runs without requiring any paid account.

### Launch in 3 Commands (Web Workspace)

```bash
# 1. Clone the repository
git clone https://github.com/Mrchen-1600/AgentRouter.git
cd AgentRouter

# 2. Install dependencies
vp i

# 3. Start the local server and web workspace
vp run dev
```

Open the **Pairing URL** printed in your terminal to sign in automatically.

> ℹ️ Development runs store all runtime data cleanly inside `.agentrouter-runtime` within this checkout. Treat pairing URLs like passwords and keep them private.

### Other Launch & Build Commands

| Goal                              | Command                                     | Notes                                                         |
| :-------------------------------- | :------------------------------------------ | :------------------------------------------------------------ |
| **Desktop App (Electron)**        | `vp run dev:desktop`                        | Launches desktop UI with bundled local server                 |
| **Server / Web Only**             | `vp run dev:server` / `vp run dev:web`      | Run backend or frontend independently                         |
| **Native Mobile (iOS / Android)** | `vp run mobile:install ios` (or `android`)  | See the [Mobile Guide](apps/mobile/README.md) for Metro setup |
| **Build Desktop Installers**      | `vp run dist:desktop:dmg` / `win` / `linux` | Outputs packages into `release/`                              |

### Your First 3 Minutes

1. **Enable an Agent**: Open **Settings → Providers** and enable/sign in to an installed coding CLI (or pick the built-in `Replay (dev)` provider to test immediately).
2. **Add a Project**: Add any local folder (ideally a Git repository) as a project.
3. **Run a Multi-Agent Task Graph**:
   - Click the **Task Graph** button in the composer and describe your goal;
   - Use **AI Draft** or add **Frontend** and **Backend** nodes in separate Git worktrees, plus a **Code Review** node depending on both with **Integrate prerequisite changes** enabled;
   - Preview each agent's rendered prompt, start the graph, and inspect the combined diff before approving it into your main checkout.
4. **Try the Safe Offline Example**: Walk through the [Product Claims Review example](examples/product-claims-review/README.md) (fictional records + offline verifier + [completed sample report](examples/product-claims-review/sample-review.json)) to test GitTree tracing and file inspection risk-free.

---

## Supported AI Agents

Install and authenticate any of the following tools on the machine running AgentRouter. Multiple accounts or custom API configurations per provider are supported:

| Agent             | Setup & Sign-in                                                                                                         | Guide                                                   |
| :---------------- | :---------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------ |
| **Claude Code**   | Install [Claude Code](https://claude.com/product/claude-code) and run `claude auth login`                               | [Claude Guide](docs/user/providers-claude.md)           |
| **OpenAI Codex**  | Connect with ChatGPT in Settings, or install [Codex CLI](https://developers.openai.com/codex/cli) and run `codex login` | [Codex Guide](docs/user/providers-codex.md)             |
| **Cursor**        | Install [Cursor CLI](https://cursor.com/cli) and run `agent login`                                                      | [Cursor Guide](docs/user/cursor.md)                     |
| **OpenCode**      | Install [OpenCode](https://opencode.ai) and run `opencode auth login`                                                   | [OpenCode Guide](docs/user/providers-opencode.md)       |
| **Grok Build**    | Install [Grok Build CLI](https://x.ai/cli) and run `grok login`                                                         | [Install Guide](docs/user/install.md#providers)         |
| **Kiro**          | Install [Kiro CLI](https://kiro.dev/docs/cli/) and run `kiro-cli login`                                                 | [Kiro Guide](docs/user/providers-kiro.md)               |
| **Antigravity**   | Install and sign in with Google directly in AgentRouter Settings                                                        | [Antigravity Guide](docs/user/providers-antigravity.md) |
| **Pi**            | Install Pi, then run `pi` and `/login`                                                                                  | [Pi Guide](docs/user/providers-pi.md)                   |
| **Muse Code**     | Install [Muse Code](https://dev.meta.ai/docs/muse-code) and run `muse login`                                            | [Muse Guide](docs/user/providers-muse.md)               |
| **fx**            | Install [fx](https://fx.sh) and run `fx login`                                                                          | [fx Guide](docs/user/providers-fx.md)                   |
| **Any ACP Agent** | Supports local agents implementing the Agent Client Protocol                                                            | [ACP Guide](docs/user/providers-acp.md)                 |

---

## Built-in Specialist Roles

Customize prompts, variables, allowed models, and permission ceilings under **Settings → Projects → Project Agent Roles**, or define your own project-specific roles:

| Role                                  | Responsibility                                                              | Typical Access         |
| :------------------------------------ | :-------------------------------------------------------------------------- | :--------------------- |
| **Design (`design`)**                 | Analyze constraints, evaluate trade-offs, and define clear API contracts    | Read-only by default   |
| **Research (`research`)**             | Trace code, tests, and docs to verify facts with line-level evidence        | Read-only by default   |
| **Implementation (`implementation`)** | Build assigned features while checking callers and existing tests           | Isolated sandbox write |
| **Frontend (`frontend`)**             | Implement UI flows, loading/error states, and keyboard accessibility        | Isolated sandbox write |
| **Backend (`backend`)**               | Implement server logic, input validation, auth, and persistence             | Isolated sandbox write |
| **Debugger (`debugger`)**             | Reproduce root causes, add failing regression tests, and ship minimal fixes | Isolated sandbox write |
| **Code Review (`review`)**            | Independently audit integrated revisions and flag evidence-backed blockers  | Read-only by default   |
| **Testing (`test`)**                  | Derive acceptance cases and edge paths, run checks, and report results      | Verification & tests   |
| **General (`general`)**               | Flexible generalist role for docs, analysis, and custom workflows           | Configurable           |

---

## Project Structure

```text
AgentRouter/
├── apps/
│   ├── server/          # Local core engine (orchestrator, task graph, knowledge, hooks, Git, MCP)
│   ├── web/             # Web workspace UI (React + Vite)
│   ├── desktop/         # Cross-platform desktop app (Electron with bundled local server)
│   └── mobile/          # Native mobile client (React Native / Expo for iOS & Android)
├── packages/
│   ├── contracts/       # Shared typed API schemas and data models
│   ├── client-runtime/  # Shared connection and state runtime for web, desktop, and mobile
│   ├── provider-*/      # Unified adapters for 10+ AI coding agents
│   ├── source-control-*/# GitHub and GitLab pull request integrations
│   ├── ssh/ & tailscale/# Secure remote host tunneling and multi-device networking
│   └── shared/          # Shared utility modules
├── examples/            # Offline sample workflows (e.g., product claims review)
└── docs/                # User guides, architecture notes, and development runbooks
```

---

## Documentation

- 📖 **Full Documentation Index**: [docs/README.md](docs/README.md)
- 🛠️ **Installation & Provider Setup**: [docs/user/install.md](docs/user/install.md)
- 🌲 **Activity Log (GitTree) & File Inspection**: [docs/user/activity-log.md](docs/user/activity-log.md)
- 🔐 **Permission Modes**: [docs/user/permission-modes.md](docs/user/permission-modes.md)
- 🔀 **Git, Pull Requests & Stacks**: [docs/user/source-control.md](docs/user/source-control.md)
- 📱 **Remote Access (LAN, Tailscale & SSH)**: [docs/user/remote-access.md](docs/user/remote-access.md)
- 🔌 **Outside Agents (MCP) & Host CLI**: [docs/user/outside-agents.md](docs/user/outside-agents.md)
- 💻 **Development & Build Guide**: [docs/operations/development.md](docs/operations/development.md)

---

## License

Distributed under the [MIT License](LICENSE).
