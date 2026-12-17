# AgentRouter

**English** · [简体中文](README.zh-CN.md)

AgentRouter is a local workspace for running and reviewing agent tasks, built on [T3 Code](https://github.com/pingdotgg/t3code). Open a local folder as a project, choose a model provider, and give an agent a task. You can follow its work, inspect the files it produces, and decide whether to accept the result.

## What you can do

- **Agent Trace (GitTree).** Follow a task through messages, tool calls, and file changes. Select a node to see its details, then select an associated file to open it in **Files**. [Activity log guide](docs/user/activity-log.md)
- **Versioned deliverables.** Submit a workspace file or a finished assistant reply for review. Accept or return the submitted version, then submit a revision under the same delivery to keep its review history. Ordinary threads, scheduled tasks, and webhooks share this review flow. [Delivery guide](docs/user/thread-sidebar.md#submit-and-review-a-deliverable)
- **Multi-agent collaboration.** A main agent can delegate work to a child agent with an available provider and model. On web and desktop, choose **Develop and review** in a new thread to fill in an editable prompt for development, independent review, and fixes. Check the model requirements in the [template](agentrouter-development-review-prompt.md) before sending it.
- **Recoverable task graphs.** Open **任务图** in the message composer to assign roles and define dependencies before any agent starts. Independent nodes can run in parallel; a downstream node waits for all its prerequisites. The server keeps the plan and node progress across restarts. Reopen the graph in the parent thread to inspect results, cancel a node, or retry an interrupted one. On web and desktop, the graph shows dependencies as arrows between nodes. [Try a task graph](#try-a-task-graph)
- **Git worktree integration.** In a Git project, agents can develop in separate worktrees. Choose which uncommitted files to include in each result, then review the combined changes at a fixed Git revision in a separate worktree. Applying that revision requires your approval and a clean parent checkout on the original branch and commit.
- **Project roles and permissions.** Choose from eight built-in roles, including frontend development, backend development, code review, and testing. In **Settings → Projects → 项目 Agent 角色** on web and desktop, customize prompts with project and node variables, set default and allowed models, and define a permission ceiling per role. Preview what each agent will receive before starting. A node must also stay within the parent thread's permissions.
- **Shared knowledge.** The main agent and its child agents share a task blackboard, including when they work in separate Git worktrees on the same host. Agents can write findings to the blackboard for handoffs. Project and global knowledge are available for reuse across tasks.

## Try a task graph

In a Git project, open **任务图** in the composer and enter a goal and the project background. Give frontend and backend nodes separate assignments and worktrees, with no prerequisites. Add a code review node that depends on both developers and uses **集成前置代码** (integrate prerequisite changes). Preview each node's prompt and start the graph. If a developer leaves uncommitted files, confirm which ones to include so the review can start. When the review finishes, inspect the combined diff before approving it for the parent checkout.

## Try it with sample data

In the [product listing review example](examples/product-claims-review/README.md), an agent compares draft product claims with fictional source records and writes a report with proposed edits, supporting quotes, and questions for the reviewer. The example includes an offline checker and a [completed sample report](examples/product-claims-review/sample-review.json).

## Run locally

### Install `vp`

Install [Vite+](https://viteplus.dev/guide/), then clone and run the project:

```sh
git clone https://github.com/Mrchen-1600/AgentRouter.git
cd AgentRouter
vp i
vp run dev
```

Open the pairing URL printed in the terminal. Before starting your first task, configure and sign in to a [model provider](docs/user/install.md#providers), such as Codex, Claude Code, or OpenCode.

For Electron, run `vp run dev:desktop` instead. For native iOS or Android development, see the [mobile guide](apps/mobile/README.md). The development launchers keep runtime state in `.agentrouter-runtime` inside this checkout. A hosted model provider can receive workspace content the agent reads.

See the [user documentation](docs/README.md) and [development guide](docs/operations/development.md) for more.

## Public test fixtures

Provider replay data, some evaluation templates, and a desktop test database are omitted from the public snapshot. The app and the product listing example run without them. To restore them for the relevant tests, use Python 3.9 or later:

```sh
python3 scripts/restore-public-fixtures.py
```

The script restores verified fixtures from a pinned public T3 Code commit. To use an offline checkout, pass `--upstream /path/to/checkout`.

## License

AgentRouter builds on [T3 Code](https://github.com/pingdotgg/t3code) and is distributed under the [MIT License](LICENSE).
