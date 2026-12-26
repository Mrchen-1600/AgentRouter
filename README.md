<img width="1267" height="569" alt="消耗可视化" src="https://github.com/user-attachments/assets/a4d5a449-352d-49da-b332-2bcca2fceed1" /><img width="1272" height="568" alt="任务共享黑板" src="https://github.com/user-attachments/assets/51958c85-735e-4763-96c8-2dd2529e9f07" /><img width="1280" height="571" alt="遇到待裁决明确提示" src="https://github.com/user-attachments/assets/0f0960c8-828c-40d1-9acc-ef672a1fa4c2" /><img width="1276" height="572" alt="完整trace" src="https://github.com/user-attachments/assets/11b4f35c-bbde-4029-81a4-305c5aba80cf" /><img width="1021" height="572" alt="任务图" src="https://github.com/user-attachments/assets/62929103-3138-4ff9-be6c-9d6461f98871" /><img width="2544" height="1143" alt="首页" src="https://github.com/user-attachments/assets/ae55b3b3-d455-4318-9b37-1a81a1fce8e8" /><div align="center">

<img src="assets/prod/logo.svg" width="92" height="92" alt="AgentRouter Logo" />

# AgentRouter

**把你常用的 AI 编程助手汇聚在一个本地工作台里——让多个 AI 分工并行干活、互不踩踏代码、全程透明可控。**

<p>
  <strong>简体中文</strong> · <a href="README.en.md">English</a>
</p>

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3B49DF?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Local--First-代码与密钥留在本机-0284C7?style=flat-square" alt="Local-First" />
  <img src="https://img.shields.io/badge/Clients-Web%20%7C%20Desktop%20%7C%20iOS%20%7C%20Android-6D28D9?style=flat-square" alt="Cross Platform" />
  <img src="https://img.shields.io/badge/Agents-10%2B%20主流编程%20AI-0F766E?style=flat-square" alt="Multi-Agent" />
</p>

<p>
  <a href="#为什么需要-agentrouter">为什么用它</a> ·
  <a href="#核心亮点">核心亮点</a> ·
  <a href="#系统全景架构">系统架构</a> ·
  <a href="#快速启动">快速启动</a> ·
  <a href="#支持的-ai-助手">支持的 AI</a> ·
  <a href="#项目结构">项目结构</a> ·
  <a href="#更多文档">更多文档</a>
</p>

</div>

---

## 为什么需要 AgentRouter？

如今优秀的 AI 编程工具越来越多（Claude Code、Codex、Cursor、OpenCode……），但真正用来做复杂项目时，很容易遇到几个现实痛点：

| 以前用 AI 写代码的痛点                                          | 用 AgentRouter 之后                                                                      |
| :-------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| 开一堆终端窗口切换不同 AI 工具，会话记录四散丢失                | **一个工作台统管 10+ AI 助手**，所有任务记录、文件改动与终端输出集中可查                 |
| 单个 AI 写大需求容易顾此失彼，同时开多个 AI 又会互相覆盖代码    | **可视化「任务图」+ 独立代码沙盒**：前端、后端并行开发互不干扰，写完自动汇合审查         |
| 每次开新对话都要重新交代项目背景，AI 踩过的坑下次继续踩         | **三层共享知识库**：任务内实时共享黑板，结束后自动提炼项目经验，越用越懂你的代码库       |
| AI 执行过程像黑盒，一不小心改坏文件、跑死循环或半夜撞上限额卡死 | **全程可视化轨迹 + 隐形快照 + 安全护栏**：随时一键撤回、超时自动叫停、限额自动切备用模型 |
| 只能在主力电脑前盯着，离开工位就看不到进度、批不了操作          | **本地优先 + 全端远程操控**：代码和密钥永远留在你自己的机器，手机/平板也能随时远程指挥   |

---

## 核心亮点

### 1. 可视化「任务图」：让多个 AI 像真实研发团队一样协同

面对复杂需求，点击输入框底部的「任务图」即可打开协作画布，不再只靠一个对话框硬扛：

- **AI 先帮你拆解计划**：只需写明目标，系统会自动扫描当前项目结构，生成带分工和前后顺序的任务草稿，你微调确认后即可一键启动。
- **无依赖并发跑，有依赖自动等**：前端开发和后端开发可以同时推进；代码审查与测试验证会自动等上游全部完成后再接棒，画布上用清晰连线展示进度。
- **9 种内置专家角色 + 项目级自定义**：开箱即用开发、前端、后端、排查修复、代码审查、测试验证、方案设计、代码调研、通用 9 种角色，每个角色可单独设定提示词模板、变量、默认模型、只读保护与权限上限；发车前可完整预览每个 AI 实际收到的指令。
- **不怕重启，自动自愈**：任务计划和节点状态持久化在本地。哪怕关闭应用、电脑重启或中途异常，回来就能一键**断点续跑**；遇到服务报错、限额或超时，还可按策略自动重试或切换备用模型。

```mermaid
flowchart LR
    A["1. 提出需求<br/>AI 扫描项目生成任务草稿"] --> B["2. 分配角色与沙盒<br/>确认分工、模型与权限"]

    subgraph Parallel ["3. 并行隔离开发（互不干扰）"]
        direction TB
        C1["前端开发 AI<br/>独立沙盒 A"]
        C2["后端开发 AI<br/>独立沙盒 B"]
        BB[("任务共享黑板<br/>实时同步接口与发现")]
        C1 <--> BB
        C2 <--> BB
    end

    B --> C1
    B --> C2

    C1 --> D["4. 自动汇合代码<br/>生成独立集成审查沙盒"]
    C2 --> D

    D --> E["5. 独立审查与验证<br/>代码审查 AI + 测试 AI 把关"]
    E --> F{"6. 你的最终裁决<br/>查看完整差异 Diff"}
    F -- "满意 · 批准合入" --> G["安全合并回主工作区"]
    F -- "发现问题 · 打回修订" --> C1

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

### 2. 独立代码沙盒与隐形快照：放心放手，随时可撤回

- **基于 Git Worktree 的隔离沙盒**：每个并行任务都在独立的工作目录和分支里运行，你的主分支始终保持干净。若开发节点留下未提交改动，你可以明确勾选要纳入成果的文件，再交给下游集成审查；最终合入主工作区必须经过你亲自批准。
- **自动隐形快照**：日常对话中 AI 的每一轮改动都会自动保存状态快照，**不会污染你的 Git 提交记录**。改偏了随时一键恢复到任意一轮之前。
- **深度 GitHub / GitLab 工作流**：支持直接查看与审阅 PR、AI 生成分步「审阅导览（Review Guide）」、批量合并/变基 PR 栈，甚至让 AI 自动值守 PR（盯 CI 检查、响应评论、处理冲突）。

---

### 3. 统一接入 10+ AI 编程助手，支持多模型并行 PK 与故障切换

- **不绑定单一厂商**：同一项目里可以自由混搭不同模型——例如用擅长规划的模型做方案设计、擅长写代码的模型做实现、换另一个模型做独立审查，避免“既当运动员又当裁判”。
- **同题多模型对比**：在 Git 项目里新建任务时，按住 `Shift` 同时勾选多个模型，系统会自动为每个模型开辟独立沙盒并派发相同需求，直观对比各自产出。
- **多账号与容灾续跑**：同一助手支持配置多个账号或自定义 API 地址；遇到额度耗尽或接口波动时，可自动切换备用模型，或在额度恢复时间自动续跑任务。

---

### 4. 越用越聪明的「三层共享知识库」

告别“每次新对话都要从头解释架构”以及“子 Agent 各自为战信息不互通”：

- **任务黑板（当前任务内）**：主 Agent 与所有子 Agent（哪怕分处不同的隔离沙盒）共享同一块实时黑板，接口约定、排查结论随时交接。
- **项目知识库（当前仓库内）**：自动挂载仓库里的 `AGENTS.md` / `CLAUDE.md`，并支持上传资料附件与手动沉淀规则。
- **全局知识库（跨项目复用）**：沉淀你的个人编码风格、常用工具链习惯和通用排错手册。
- **自动提炼与过时提醒**：每轮有价值的对话结束后，系统会自动评估并生成知识入库建议；一旦关联的源代码文件被修改，系统还会自动标记对应知识“可能已过时”并触发刷新。

```mermaid
flowchart LR
    subgraph Runtime ["任务执行中"]
        M["主 Agent & 子 Agent"] <--> T["任务黑板<br/>跨沙盒实时同步发现"]
    end

    T -->|"任务结束后自动评估提炼"| P["知识入库提案<br/>审核确认 / 自动沉淀"]

    subgraph Assets ["可复用长期知识"]
        direction TB
        PK["项目知识库<br/>自动挂载 AGENTS.md / 业务规范"]
        GK["全局知识库<br/>跨项目个人偏好与通用经验"]
    end

    P --> PK
    P --> GK

    Code["源码文件发生变更"] -.->|"自动检测过期并触发刷新"| PK
    PK -->|"新任务启动时自动注入索引"| Next["下次新任务<br/>AI 一上手就懂你的项目"]
    GK -->|"新任务启动时自动注入索引"| Next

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

### 5. 全过程可观测、防失控护栏与自动化钩子

- **任务轨迹树（GitTree）与精准代码跳转**：把冗长对话中的命令执行、工具调用、文件改动整理成清晰的操作树。任务总结中提到的文件路径和行号点击即可在右侧文件面板直接打开并高亮定位。
- **4 级权限模式**：可按任务随时切换 **步步审批（Supervised）**、**自动放行改文件（Auto-accept edits）**、**智能自动审查（Auto）** 或 **全权放行（Full access）**。
- **防失控安全护栏**：支持按项目设置单任务最大执行轮数、最长运行时间、子 Agent 最大嵌套层数与最大并发数量，超限自动中止，防止死循环空烧费用。
- **后置自动化 + 定时任务 + Webhook 提醒**：
  - 每次 AI 改完代码或整张任务图完成后，自动触发本地脚本（如运行单测、格式化、静态检查）；
  - 支持按计划定时运行巡检/清理任务；
  - 需要你审批、任务出错、触发限额或任务图卡住时，自动向你的通知地址推送带签名的 Webhook 告警。

---

### 6. 本地优先、全端一致，离开电脑也能随时控场

- **数据完全自主**：核心服务跑在你自己的电脑或开发机上，项目代码、Git 凭证和工具登录态绝不经过强制第三方中转（调用云端模型时，仅按所选模型提供方的正常对话方式传输内容）。
- **全平台客户端**：提供清爽极简的 **Web 工作台**、**Electron 桌面端**（macOS / Windows / Linux）和 **iOS / Android 原生移动端**。
- **多方式安全远程连接**：支持局域网直连、**Tailscale HTTPS** 以及桌面端一键 **SSH 托管连接**；支持在手机或另一台电脑上实时查看并接管主机上的**内置共享浏览器**；连接多台机器时还支持自动负载均衡与跨机器派发任务。
- **开放的外部集成**：对外提供基于 OAuth 鉴权的 **MCP 服务**与本地命令行工具，外部 AI 或自动化脚本都能直接发起和追踪任务。

```mermaid
flowchart LR
    subgraph Devices ["你身边的任意设备"]
        direction TB
        D1["桌面端 / 浏览器<br/>macOS · Windows · Linux"]
        D2["原生移动端<br/>iOS · Android"]
        D3["外部工具 / 脚本<br/>MCP OAuth · CLI"]
    end

    subgraph Network ["安全直连通道（无强制云端中转）"]
        direction TB
        N1["本地回环 / 局域网"]
        N2["Tailscale HTTPS"]
        N3["SSH 安全隧道"]
    end

    subgraph Host ["你的主力电脑 / 自有开发服务器"]
        direction TB
        S["AgentRouter 本地核心服务"]
        R["本地代码仓库 · Git · 凭证 · 共享浏览器"]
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

## 系统全景架构

AgentRouter 采用**“本地核心引擎 + 瘦客户端 + 插件化模型适配”**架构：所有实际执行（AI 进程、终端、Git、文件读写、内置浏览器）严格留在代码所在机器，各端客户端通过统一的强类型实时通信协议同步状态。

```mermaid
flowchart TB
    subgraph L1 ["多端交互层"]
        direction LR
        Web["Web 工作台<br/>React + Vite"]
        Desktop["桌面端<br/>Electron"]
        Mobile["移动端<br/>iOS / Android"]
        Ext["外部接入<br/>MCP 服务 / CLI"]
    end

    subgraph L2 ["AgentRouter 本地核心引擎（apps/server）"]
        direction LR
        Orch["可靠任务编排器<br/>持久化状态 · 断点续跑"]
        Graph["任务图引擎<br/>AI 拆解 · 依赖编排 · 自愈"]
        KB["三层共享知识库<br/>黑板 · 项目 · 全局"]
        Guard["护栏与自动化<br/>限流保护 · 后置钩子 · Webhook"]
        Trace["轨迹与快照<br/>GitTree · 隐形代码快照"]
    end

    subgraph L3 ["隔离执行与研发基础设施"]
        direction LR
        WT["Git Worktree 隔离沙盒"]
        Term["持久化终端 & 内置共享浏览器"]
        SCM["GitHub / GitLab PR 集成"]
    end

    subgraph L4 ["统一 AI 模型适配层（按需启用）"]
        direction LR
        P1["Claude Code"]
        P2["OpenAI Codex"]
        P3["Cursor / OpenCode"]
        P4["Grok / Kiro / Antigravity"]
        P5["Pi / Muse / fx / 通用 ACP"]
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

## 快速启动

<a id="install-vp"></a>

### 环境准备

1. **安装 [Vite+ (`vp`)](https://viteplus.dev/guide/)**：它会自动管理项目所需的 Node.js 版本（Node 26），无需手动配置多版本 Node。
2. **安装 Git**：用于体验独立沙盒开发、隐形快照与差异对比。
3. **准备任意一个 AI 编程助手**（可选）：例如 Claude Code、Codex 或 OpenCode。
   > 💡 **只想先免费体验界面和流程？** 开发模式内置了零成本的本地回放助手 **`Replay (dev)`**，无需登录任何付费账号也能完整体验任务流转与工作台交互！

### 三步跑起来（Web 工作台）

```bash
# 1. 克隆项目
git clone https://github.com/Mrchen-1600/AgentRouter.git
cd AgentRouter

# 2. 安装依赖
vp i

# 3. 启动本地服务与 Web 工作台
vp run dev
```

启动完成后，终端会打印一条**配对链接（Pairing URL）**，直接在浏览器打开即可登录使用。

> ℹ️ 开发模式的运行状态与数据库都会自动保存在项目目录内的 `.agentrouter-runtime` 文件夹中，干净隔离，不污染你的日常环境。配对链接带有本地访问凭证，请勿分享给他人。

### 其他启动与构建方式

| 使用场景                        | 运行命令                                    | 说明                                               |
| :------------------------------ | :------------------------------------------ | :------------------------------------------------- |
| **桌面端开发（Electron）**      | `vp run dev:desktop`                        | 启动带内置本地服务的桌面应用                       |
| **仅启动后端 / 仅启动前端**     | `vp run dev:server` / `vp run dev:web`      | 分别调试服务端或 Web 页面                          |
| **移动端开发（iOS / Android）** | `vp run mobile:install ios`（或 `android`） | 详细步骤见 [移动端开发指南](apps/mobile/README.md) |
| **打包桌面安装包**              | `vp run dist:desktop:dmg` / `win` / `linux` | 生成本地安装包至 `release/` 目录                   |

### 3 分钟快速上手体验

1. **启用 AI 助手**：进入右上角 **设置 → 模型提供方（Providers）**，勾选并登录你本机已安装的助手（或直接用自带的 `Replay (dev)` 试玩）。
2. **添加项目**：把本地任意一个文件夹（推荐 Git 仓库）添加为项目。
3. **体验多 Agent 任务图**：
   - 在底部输入框点击「任务图」图标，输入你想实现的功能目标；
   - 点击 **AI 生成草稿**，或手动创建「前端开发」「后端开发」两个无依赖节点（勾选独立沙盒 / Git Worktree），再加一个依赖它们的「代码审查」节点（选择 **集成前置代码**）；
   - 预览每个角色将收到的指令后点击启动，等待并行开发与自动审查完成后，查看汇总差异并决定是否一键合入主工作区。
4. **用内置示例零风险试跑**：项目附带了一套完全虚构的[商品文案核查示例](examples/product-claims-review/README.md)（含离线校验脚本和[完整样例报告](examples/product-claims-review/sample-review.json)），跟着说明几分钟就能走完「AI 核查 → 轨迹查看 → 文件验收」全流程。

---

## 支持的 AI 助手

AgentRouter 通过统一适配层接入以下主流 AI 编程工具。你只需在运行 AgentRouter 的机器上安装并登录即可，支持同一助手添加多个账号实例：

| AI 助手           | 安装与登录方式                                                                                         | 详细配置指南                                           |
| :---------------- | :----------------------------------------------------------------------------------------------------- | :----------------------------------------------------- |
| **Claude Code**   | 安装 [Claude Code](https://claude.com/product/claude-code)，运行 `claude auth login`                   | [Claude 指南](docs/user/providers-claude.md)           |
| **OpenAI Codex**  | 在设置中连接 ChatGPT，或安装 [Codex CLI](https://developers.openai.com/codex/cli) 后运行 `codex login` | [Codex 指南](docs/user/providers-codex.md)             |
| **Cursor**        | 安装 [Cursor CLI](https://cursor.com/cli)，运行 `agent login`                                          | [Cursor 指南](docs/user/cursor.md)                     |
| **OpenCode**      | 安装 [OpenCode](https://opencode.ai)，运行 `opencode auth login`                                       | [OpenCode 指南](docs/user/providers-opencode.md)       |
| **Grok Build**    | 安装 [Grok Build CLI](https://x.ai/cli)，运行 `grok login`                                             | [安装说明](docs/user/install.md#providers)             |
| **Kiro**          | 安装 [Kiro CLI](https://kiro.dev/docs/cli/)，运行 `kiro-cli login`                                     | [Kiro 指南](docs/user/providers-kiro.md)               |
| **Antigravity**   | 在 AgentRouter 设置页面直接安装并使用 Google 账号登录                                                  | [Antigravity 指南](docs/user/providers-antigravity.md) |
| **Pi**            | 安装 Pi 后运行 `pi` 并执行 `/login`                                                                    | [Pi 指南](docs/user/providers-pi.md)                   |
| **Muse Code**     | 安装 [Muse Code](https://dev.meta.ai/docs/muse-code)，运行 `muse login`                                | [Muse 指南](docs/user/providers-muse.md)               |
| **fx**            | 安装 [fx](https://fx.sh)，运行 `fx login`                                                              | [fx 指南](docs/user/providers-fx.md)                   |
| **其他 ACP 助手** | 支持所有遵循通用开放协议（ACP）的本地编程助手                                                          | [ACP 指南](docs/user/providers-acp.md)                 |

---

## 内置专家角色一览

在 **设置 → 项目 → 项目 Agent 角色** 中，可基于以下 9 种内置角色调整提示词模板、变量、模型白名单与权限上限，也可以按项目需求新建专属角色：

| 角色                            | 典型职责                                         | 建议权限             |
| :------------------------------ | :----------------------------------------------- | :------------------- |
| **方案设计 (`design`)**         | 分析约束、输出架构取舍与接口契约，供下游直接落地 | 默认只读，不改代码   |
| **代码调研 (`research`)**       | 沿源码、测试与文档核实事实与证据                 | 默认只读，不改代码   |
| **开发 (`implementation`)**     | 通用功能实现、检查调用方与测试                   | 独立沙盒读写         |
| **前端开发 (`frontend`)**       | 按接口契约实现页面交互、加载/错误态与键盘体验    | 独立沙盒读写         |
| **后端开发 (`backend`)**        | 实现服务逻辑、输入校验、权限与数据读写           | 独立沙盒读写         |
| **问题排查与修复 (`debugger`)** | 复现根因、先补失败测试、做最小修复并回归验证     | 独立沙盒读写         |
| **代码审查 (`review`)**         | 独立审查集成版本，仅报告有证据的阻塞问题         | 默认只读，不代为修改 |
| **测试验证 (`test`)**           | 推导验收路径与边界场景，执行验证并报告复现条件   | 按需执行测试         |
| **通用 (`general`)**            | 处理文档整理、数据分析等各类自定义任务           | 按需配置             |

---

## 项目结构

```text
AgentRouter/
├── apps/
│   ├── server/          # 本地核心服务（任务编排、任务图、知识库、自动化、Git 快照、MCP）
│   ├── web/             # Web 工作台界面（React + Vite）
│   ├── desktop/         # 跨平台桌面应用（Electron，内置本地服务）
│   └── mobile/          # 原生移动端应用（React Native / Expo，支持 iOS & Android）
├── packages/
│   ├── contracts/       # 前后端共享的强类型通信契约与数据模型
│   ├── client-runtime/  # Web、桌面与移动端共用的连接与状态管理层
│   ├── provider-*/      # 各 AI 编程助手的统一适配插件（Codex / Claude / Cursor / OpenCode 等）
│   ├── source-control-*/# GitHub 与 GitLab 深度集成模块
│   ├── ssh/ & tailscale/# 安全远程直连与跨设备组网支持
│   └── shared/          # 通用工具库
├── examples/            # 可离线试跑的示例工作流（商品文案核查等）
└── docs/                # 用户使用文档、架构说明与开发运维手册
```

---

## 核心功能页面预览

<img width="2544" height="1143" alt="应用首页" src="https://github.com/user-attachments/assets/cef925fc-255a-4c50-89a3-2cfc87492643" />
<img width="1021" height="572" alt="任务图页面" src="https://github.com/user-attachments/assets/3afc1162-263e-4f85-b693-61b85c49745f" />
<img width="1015" height="575" alt="一句话需求自动生成任务图草稿" src="https://github.com/user-attachments/assets/f83ba418-bdbd-4951-9a77-719c60392890" />
<img width="1040" height="572" alt="任务图启动" src="https://github.com/user-attachments/assets/eb97c9d1-ace4-4c12-af9f-7424801c12c1" />
<img width="1276" height="572" alt="完整 Trace" src="https://github.com/user-attachments/assets/f5f48d46-2d56-44cd-bbe7-9090b25f92a7" />
<img width="1280" height="571" alt="遇到待裁决项明确提示" src="https://github.com/user-attachments/assets/b199d113-c24a-480c-aae8-4cebd1ba5b0d" />
<img width="1267" height="569" alt="任务消耗可视化" src="https://github.com/user-attachments/assets/03afa091-cc64-443a-bb16-1873d7f82748" />
<img width="1272" height="568" alt="任务共享黑板" src="https://github.com/user-attachments/assets/965f4749-8fd1-4057-a0df-901af287eb01" />


---

## 更多文档

- 📖 **完整文档目录**：[docs/README.md](docs/README.md)
- 🛠️ **安装与模型配置**：[docs/user/install.md](docs/user/install.md)
- 🌲 **任务轨迹（GitTree）与文件查看**：[docs/user/activity-log.md](docs/user/activity-log.md)
- 🔐 **权限模式说明**：[docs/user/permission-modes.md](docs/user/permission-modes.md)
- 🔀 **Git、PR 审阅与分支管理**：[docs/user/source-control.md](docs/user/source-control.md)
- 📱 **远程访问、Tailscale 与 SSH 连接**：[docs/user/remote-access.md](docs/user/remote-access.md)
- 🔌 **外部 AI（MCP）与命令行调用**：[docs/user/outside-agents.md](docs/user/outside-agents.md)
- 💻 **开发者构建与测试指南**：[docs/operations/development.md](docs/operations/development.md)

---

## 许可证

本项目基于 [MIT License](LICENSE) 开源。
