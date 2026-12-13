# AgentRouter

[English](README.md) · **简体中文**

AgentRouter 是基于 [T3 Code](https://github.com/pingdotgg/t3code) 的本地 Agent 工作台。把本地目录添加为项目，选好模型提供方，就能交给 Agent 一项任务。你可以查看任务过程、检查产出的文件，并决定是否验收结果。

## 能做什么

- **Agent Trace（GitTree）**：查看任务中的消息、工具调用和文件变更。点击节点展开详情，再选择关联文件，在「文件」面板中打开。[任务轨迹指南](docs/user/activity-log.md)
- **版本交付**：将工作区文件或已完成的助理回复提交验收。你可以通过或退回当前版本，修订后在同一交付下提交新版本，保留历史。普通会话、定时任务和 Webhook 共用这套验收流程。[交付指南](docs/user/thread-sidebar.md#submit-and-review-a-deliverable)
- **多 Agent 协作**：主 Agent 可以选择可用的 Provider 和模型来派发子任务。在 Web 或桌面端的新会话点击「开发与独立审查」，即可填入可编辑的提示词，组织开发、独立审查和修复。发送前请确认[模板](agentrouter-development-review-prompt.md)要求的模型可用。
- **共享知识库**：主 Agent 和子 Agent 共用任务黑板，即使它们使用同一主机上的不同 Git worktree。Agent 可以把发现写入黑板，供其他 Agent 接手；项目级和全局知识可以跨任务复用。

## 用示例数据试一试

在[商品文案审查示例](examples/product-claims-review/README.md)中，Agent 会根据虚构资料核对商品文案，输出修改建议、原文证据和待确认的问题。示例附带离线检查工具和一份[已完成的报告](examples/product-claims-review/sample-review.json)。

## 本地运行

### 安装 `vp`

安装 [Vite+](https://viteplus.dev/guide/)，然后克隆并启动项目：

```sh
git clone https://github.com/Mrchen-1600/AgentRouter.git
cd AgentRouter
vp i
vp run dev
```

打开终端输出的配对链接。开始第一个任务前，请配置并登录一个[模型提供方](docs/user/install.md#providers)，例如 Codex、Claude Code 或 OpenCode。

需要 Electron 桌面端时，改用 `vp run dev:desktop`。原生 iOS 或 Android 客户端请参考[移动端开发指南](apps/mobile/README.md)。开发启动器将运行状态保存在当前检出的 `.agentrouter-runtime` 目录；使用托管模型时，提供方可能收到 Agent 读取的工作区内容。

更多说明见[用户文档](docs/README.md)和[开发指南](docs/operations/development.md)。

## 公开测试数据

公开快照省略了 Provider 回放数据、部分评测模板和桌面端测试数据库。启动应用和运行商品文案审查示例不需要这些文件。如果要运行相关测试，可用 Python 3.9 或更新版本恢复：

```sh
python3 scripts/restore-public-fixtures.py
```

脚本从固定的 T3 Code 公开提交恢复并校验测试数据。如需使用离线检出目录，传入 `--upstream /path/to/checkout`。

## 许可证

AgentRouter 基于 [T3 Code](https://github.com/pingdotgg/t3code)，采用 [MIT 许可证](LICENSE)。
