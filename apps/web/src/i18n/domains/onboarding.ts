import type { MessageCatalog } from "../types";

export const onboardingMessages = {
  "action.close": { en: "Close", "zh-CN": "关闭" },
  "action.continue": { en: "Continue", "zh-CN": "继续" },
  "action.reload": { en: "Reload", "zh-CN": "重新加载" },
  "action.reloadApp": { en: "Reload app", "zh-CN": "重新加载应用" },
  "action.retry": { en: "Retry", "zh-CN": "重试" },
  "action.signIn": { en: "Sign in", "zh-CN": "登录" },
  "action.tryAgain": { en: "Try again", "zh-CN": "重试" },

  "pairing.pendingTitle": {
    en: "Pairing with this environment",
    "zh-CN": "正在与此环境配对",
  },
  "pairing.pendingDescription": {
    en: "Validating the pairing link and preparing your session.",
    "zh-CN": "正在验证配对链接并准备你的会话。",
  },
  "pairing.title": {
    en: "Pair with this environment",
    "zh-CN": "与此环境配对",
  },
  "pairing.gateDesktop": {
    en: "This environment expects a trusted pairing credential before the app can connect.",
    "zh-CN": "此环境需要先提供受信任的配对凭据，应用才能建立连接。",
  },
  "pairing.gateToken": {
    en: "Enter a pairing token to start a session with this environment.",
    "zh-CN": "请输入配对令牌以开始与此环境的会话。",
  },
  "pairing.tokenLabel": {
    en: "Pairing token",
    "zh-CN": "配对令牌",
  },
  "pairing.tokenPlaceholder": {
    en: "Paste a one-time token or pairing secret",
    "zh-CN": "粘贴一次性令牌或配对密钥",
  },
  "pairing.submitting": {
    en: "Pairing...",
    "zh-CN": "配对中...",
  },
  "pairing.methodsBoth": {
    en: "Desktop-managed pairing and one-time pairing tokens are both accepted for this environment.",
    "zh-CN": "此环境同时支持桌面端托管配对和一次性配对令牌。",
  },
  "pairing.methodsDesktop": {
    en: "This environment is desktop-managed. Open it from the desktop app or paste a bootstrap credential if one was issued explicitly.",
    "zh-CN": "此环境由桌面端托管。请从桌面应用打开，或在明确签发引导凭据时直接粘贴。",
  },
  "pairing.methodsToken": {
    en: "This environment accepts one-time pairing tokens. Pairing links can open this page directly, or you can paste the token here.",
    "zh-CN": "此环境接受一次性配对令牌。你可以直接通过配对链接打开此页面，或在此处粘贴令牌。",
  },
  "pairing.authFailed": {
    en: "Authentication failed.",
    "zh-CN": "身份认证失败。",
  },
  "pairing.hostedTitlePaired": {
    en: "Backend paired",
    "zh-CN": "后端已配对",
  },
  "pairing.hostedTitleFailed": {
    en: "Pairing failed",
    "zh-CN": "配对失败",
  },
  "pairing.hostedTitlePairing": {
    en: "Pairing backend",
    "zh-CN": "正在配对后端",
  },
  "pairing.hostedConnecting": {
    en: "Connecting to this backend.",
    "zh-CN": "正在连接到此后端。",
  },
  "pairing.hostedMissing": {
    en: "This pairing link is missing its backend host or token.",
    "zh-CN": "此配对链接缺少后端主机或令牌。",
  },
  "pairing.hostedAlreadySubmitted": {
    en: "This one-time pairing token was already submitted. Request a new pairing link.",
    "zh-CN": "此一次性配对令牌已提交过，请重新获取配对链接。",
  },
  "pairing.hostedDefaultEnv": {
    en: "The environment",
    "zh-CN": "该环境",
  },
  "pairing.hostedSaved": {
    en: "{label} is saved in this browser.",
    "zh-CN": "{label} 已保存在此浏览器中。",
  },
  "pairing.hostedRetryHint": {
    en: "{error} If the backend accepted this one-time token, request a new pairing link before retrying.",
    "zh-CN": "{error} 如果后端已接受此一次性令牌，请在重试前重新获取配对链接。",
  },
  "pairing.hostedHostPrefix": {
    en: "Host: ",
    "zh-CN": "主机：",
  },
  "pairing.hostedErrorHelp": {
    en: "Verify the backend is reachable from this browser, supports CORS for hosted clients, and is served over HTTPS when opening this page from HTTPS.",
    "zh-CN":
      "请确认此浏览器可以访问该后端、后端支持托管客户端的 CORS 请求，且在通过 HTTPS 打开此页面时后端也通过 HTTPS 提供服务。",
  },
  "pairing.openApp": {
    en: "Open app",
    "zh-CN": "打开应用",
  },

  "connectAgent.context": {
    en: "Agent sign-in",
    "zh-CN": "Agent 登录",
  },
  "connectAgent.unreachable": {
    en: "Could not reach this environment. Try again.",
    "zh-CN": "无法连接到此环境，请重试。",
  },
  "connectAgent.signInFailed": {
    en: "The sign-in could not continue.",
    "zh-CN": "无法继续登录。",
  },
  "connectAgent.checkingTitle": {
    en: "Checking the sign-in request",
    "zh-CN": "正在验证登录请求",
  },
  "connectAgent.checkingDescription": {
    en: "One moment while this environment verifies the agent's request.",
    "zh-CN": "请稍候，此环境正在验证该 Agent 的请求。",
  },
  "connectAgent.invalidTitle": {
    en: "This sign-in cannot continue",
    "zh-CN": "此登录无法继续",
  },
  "connectAgent.invalidHint": {
    en: "Close this page and start the sign-in again from your agent.",
    "zh-CN": "请关闭此页面，并从你的 Agent 重新发起登录。",
  },
  "connectAgent.connectTitle": {
    en: "Connect {clientName}",
    "zh-CN": "连接 {clientName}",
  },
  "connectAgent.descriptionPrefix": {
    en: "This agent wants to use the threads in every project on ",
    "zh-CN": "此 Agent 希望访问 ",
  },
  "connectAgent.descriptionSuffix": {
    en: ".",
    "zh-CN": " 上所有项目中的会话。",
  },
  "connectAgent.redirectLocalNotice": {
    en: "The name is chosen by the agent. Approval returns to {redirectHost} on the computer that opened this page. Only approve a sign-in you just started.",
    "zh-CN":
      "该名称由 Agent 自行提供。批准后将返回到打开此页面的电脑上的 {redirectHost}。请仅批准你刚刚发起的登录。",
  },
  "connectAgent.redirectRemotePrefix": {
    en: "The name is chosen by the agent. Approval gives access to whoever runs ",
    "zh-CN": "该名称由 Agent 自行提供。批准后将把访问权限授予运行 ",
  },
  "connectAgent.redirectRemoteSuffix": {
    en: ". Only approve a sign-in you just started there.",
    "zh-CN": " 的一方。请仅批准你刚刚在那里发起的登录。",
  },
  "connectAgent.accessLabel": {
    en: "What it may do",
    "zh-CN": "允许执行的操作",
  },
  "connectAgent.accessHint": {
    en: "Beyond read only, it can start, message and stop threads, and none of them can run with more than the mode you pick.",
    "zh-CN":
      "除只读模式外，它可以启动、发送消息和停止会话，且所有会话的运行权限都不会超过你选择的模式。",
  },
  "connectAgent.access.readOnly.label": {
    en: "Read only",
    "zh-CN": "只读",
  },
  "connectAgent.access.readOnly.description": {
    en: "Read projects and threads. Cannot start, message or change anything.",
    "zh-CN": "仅可查看项目和会话，无法启动、发送消息或修改任何内容。",
  },
  "connectAgent.access.approvalRequired.label": {
    en: "Supervised",
    "zh-CN": "受监管",
  },
  "connectAgent.access.approvalRequired.description": {
    en: "Ask before commands and file changes.",
    "zh-CN": "执行命令和修改文件前先征求确认。",
  },
  "connectAgent.access.autoAcceptEdits.label": {
    en: "Auto-accept edits",
    "zh-CN": "自动接受编辑",
  },
  "connectAgent.access.autoAcceptEdits.description": {
    en: "Auto-approve edits, ask before other actions.",
    "zh-CN": "自动批准文件编辑，其他操作前先征求确认。",
  },
  "connectAgent.access.auto.label": {
    en: "Auto",
    "zh-CN": "自动",
  },
  "connectAgent.access.auto.description": {
    en: "Supported providers approve routine actions; others still ask.",
    "zh-CN": "支持的 Provider 会自动批准常规操作，其余操作仍会询问。",
  },
  "connectAgent.access.fullAccess.label": {
    en: "Full access",
    "zh-CN": "完全访问",
  },
  "connectAgent.access.fullAccess.description": {
    en: "Allow commands and edits without prompts.",
    "zh-CN": "无需确认即可执行命令和编辑文件。",
  },
  "connectAgent.pairingCodeLabel": {
    en: "Pairing code",
    "zh-CN": "配对码",
  },
  "connectAgent.pairingCodePlaceholder": {
    en: "Paste a one-time pairing code",
    "zh-CN": "粘贴一次性配对码",
  },
  "connectAgent.pairingCodeHelpPrefix": {
    en: "Create one in Settings → Sharing & access, or run ",
    "zh-CN": "在“设置 → 共享与访问”中创建一个，或在此设备上运行 ",
  },
  "connectAgent.pairingCodeHelpSuffix": {
    en: " on this machine.",
    "zh-CN": "。",
  },
  "connectAgent.approving": {
    en: "Approving…",
    "zh-CN": "批准中…",
  },
  "connectAgent.approve": {
    en: "Approve",
    "zh-CN": "批准",
  },
  "connectAgent.denying": {
    en: "Denying…",
    "zh-CN": "拒绝中…",
  },
  "connectAgent.deny": {
    en: "Deny",
    "zh-CN": "拒绝",
  },

  "firstRun.settingsReadFailedTitle": {
    en: "Could not read settings",
    "zh-CN": "无法读取设置",
  },
  "firstRun.stillConnectingTitle": {
    en: "Still connecting",
    "zh-CN": "仍在连接",
  },
  "firstRun.settingsReadFailedDescription": {
    en: "Your saved settings could not be loaded.",
    "zh-CN": "无法加载你已保存的设置。",
  },
  "firstRun.stillConnectingDescription": {
    en: "AgentRouter could not confirm this workspace.",
    "zh-CN": "AgentRouter 无法确认此工作区状态。",
  },

  "noProjects.homeAreaLabel": {
    en: "Home",
    "zh-CN": "首页",
  },
  "noProjects.title": {
    en: "What should we work on?",
    "zh-CN": "接下来要做什么？",
  },
  "noProjects.descriptionAddOnly": {
    en: "Add a project to start your first thread.",
    "zh-CN": "添加一个项目以开始你的第一个会话。",
  },
  "noProjects.descriptionWithScratch": {
    en: "Add a project, or start without one.",
    "zh-CN": "添加一个项目，或不关联项目直接开始。",
  },
  "noProjects.addProject": {
    en: "Add project",
    "zh-CN": "添加项目",
  },
  "noProjects.startWithoutProject": {
    en: "Start without a project",
    "zh-CN": "不关联项目直接开始",
  },

  "noActiveThread.header": {
    en: "No active thread",
    "zh-CN": "暂无活跃会话",
  },
  "noActiveThread.title": {
    en: "Pick a thread to continue",
    "zh-CN": "选择一个会话以继续",
  },
  "noActiveThread.description": {
    en: "Select an existing thread or create a new one to get started.",
    "zh-CN": "选择已有会话或新建会话以开始使用。",
  },

  "hostedEmpty.localOffTitle": {
    en: "This computer is off",
    "zh-CN": "此电脑已关闭",
  },
  "hostedEmpty.noComputerTitle": {
    en: "No computer connected",
    "zh-CN": "未连接任何电脑",
  },
  "hostedEmpty.localOffDescription": {
    en: "Turn it back on, or connect a different computer.",
    "zh-CN": "重新开启它，或连接另一台电脑。",
  },
  "hostedEmpty.cloudDescription": {
    en: "Your agents run on your computer.",
    "zh-CN": "你的 Agent 运行在你的电脑上。",
  },
  "hostedEmpty.pairingDescription": {
    en: "Your agents run on your computer. Start AgentRouter there first.",
    "zh-CN": "你的 Agent 运行在你的电脑上，请先在那里启动 AgentRouter。",
  },
  "hostedEmpty.openEnvironments": {
    en: "Open Environments",
    "zh-CN": "打开环境设置",
  },
  "hostedEmpty.signedIn": {
    en: "Signed in",
    "zh-CN": "已登录",
  },
  "hostedEmpty.waitingForComputer": {
    en: "Waiting for your computer…",
    "zh-CN": "正在等待你的电脑连接…",
  },
  "hostedEmpty.addPairingLink": {
    en: "Add pairing link",
    "zh-CN": "添加配对链接",
  },
  "hostedEmpty.runOnComputer": {
    en: "Run on your computer:",
    "zh-CN": "在你的电脑上运行：",
  },
  "hostedEmpty.githubLink": {
    en: "AgentRouter project on GitHub",
    "zh-CN": "GitHub 上的 AgentRouter 项目",
  },

  "wizard.headerTitle": {
    en: "Set up AgentRouter",
    "zh-CN": "设置 AgentRouter",
  },
  "wizard.stageConnect": {
    en: "Connect",
    "zh-CN": "连接",
  },
  "wizard.stageAgents": {
    en: "Agents",
    "zh-CN": "Agent",
  },
  "wizard.stageProjects": {
    en: "Projects",
    "zh-CN": "项目",
  },
  "wizard.computerFallback": {
    en: "Computer",
    "zh-CN": "电脑",
  },
  "wizard.toast.partialImportTitle": {
    en: "Some history was not imported",
    "zh-CN": "部分历史记录未导入",
  },
  "wizard.toast.importedThreadSingular": {
    en: "Imported {count} thread",
    "zh-CN": "已导入 {count} 个会话",
  },
  "wizard.toast.importedThreadPlural": {
    en: "Imported {count} threads",
    "zh-CN": "已导入 {count} 个会话",
  },
  "wizard.toast.finishErrorTitle": {
    en: "Could not finish setup",
    "zh-CN": "无法完成设置",
  },
  "wizard.toast.finishErrorDescription": {
    en: "Your settings could not be saved. Try again.",
    "zh-CN": "无法保存你的设置，请重试。",
  },
  "wizard.connection.title": {
    en: "Connect your computers",
    "zh-CN": "连接你的电脑",
  },
  "wizard.connection.description": {
    en: "Choose one or more computers. We’ll set up agents and projects on each.",
    "zh-CN": "选择一台或多台电脑，我们将在每台电脑上配置 Agent 和项目。",
  },
  "wizard.connection.computersLegend": {
    en: "Computers to set up",
    "zh-CN": "待配置的电脑",
  },
  "wizard.connection.statusOff": {
    en: "Off",
    "zh-CN": "已关闭",
  },
  "wizard.connection.phase.connected": {
    en: "Connected",
    "zh-CN": "已连接",
  },
  "wizard.connection.phase.connecting": {
    en: "Connecting…",
    "zh-CN": "连接中…",
  },
  "wizard.connection.phase.reconnecting": {
    en: "Reconnecting…",
    "zh-CN": "重连中…",
  },
  "wizard.connection.phase.unsupported": {
    en: "Client not supported",
    "zh-CN": "客户端不受支持",
  },
  "wizard.connection.phase.error": {
    en: "Connection failed",
    "zh-CN": "连接失败",
  },
  "wizard.connection.phase.offline": {
    en: "Offline",
    "zh-CN": "离线",
  },
  "wizard.connection.phase.available": {
    en: "Not connected",
    "zh-CN": "未连接",
  },
  "wizard.connection.addComputer": {
    en: "Add a computer",
    "zh-CN": "添加电脑",
  },
  "wizard.connection.skippedSingle": {
    en: "Not connected, so setup skips {labels}. You can set it up later from Settings.",
    "zh-CN": "由于未连接，引导将跳过 {labels}。你可以稍后在设置中进行配置。",
  },
  "wizard.connection.skippedPlural": {
    en: "Not connected, so setup skips {labels}. You can set them up later from Settings.",
    "zh-CN": "由于未连接，引导将跳过 {labels}。你可以稍后在设置中进行配置。",
  },
  "wizard.connection.privacyPrefix": {
    en: "If you use T3 Connect, see the hosted service’s ",
    "zh-CN": "如果使用 T3 Connect，请查看托管服务的",
  },
  "wizard.connection.privacyLink": {
    en: "privacy policy",
    "zh-CN": "隐私政策",
  },
  "wizard.connection.privacySuffix": {
    en: ".",
    "zh-CN": "。",
  },
  "wizard.account.loadingSignIn": {
    en: "Loading sign-in…",
    "zh-CN": "正在加载登录状态…",
  },
  "wizard.account.loadingComputers": {
    en: "Loading computers…",
    "zh-CN": "正在加载电脑列表…",
  },
  "wizard.account.noComputers": {
    en: "No computers linked yet.",
    "zh-CN": "尚未关联任何电脑。",
  },
  "wizard.account.runCommandHint": {
    en: "Run this on each computer you want to connect.",
    "zh-CN": "在每台要连接的电脑上运行此命令。",
  },
  "wizard.account.keepRunningHint": {
    en: "Keep AgentRouter running. Select the computers you want to set up above.",
    "zh-CN": "保持 AgentRouter 运行，并在上方选择要配置的电脑。",
  },
  "wizard.pairing.failed": {
    en: "Pairing failed.",
    "zh-CN": "配对失败。",
  },
  "wizard.pairing.linkLabel": {
    en: "Pairing link",
    "zh-CN": "配对链接",
  },
  "wizard.pairing.needLink": {
    en: "Need a pairing link?",
    "zh-CN": "需要配对链接？",
  },
  "wizard.pairing.pairButton": {
    en: "Pair",
    "zh-CN": "配对",
  },
  "wizard.pairing.onCodeComputer": {
    en: "On the computer with your code:",
    "zh-CN": "在存放代码的电脑上运行：",
  },
  "wizard.pairing.helpPart1": {
    en: "Start AgentRouter or run ",
    "zh-CN": "先在那里启动 AgentRouter 或运行 ",
  },
  "wizard.pairing.helpPart2": {
    en: " there before ",
    "zh-CN": "，然后再运行 ",
  },
  "wizard.pairing.helpPart3": {
    en: ". On a tailnet, run ",
    "zh-CN": "。如果在 tailnet 网络中，请改用 ",
  },
  "wizard.pairing.helpPart4": {
    en: " instead.",
    "zh-CN": "。",
  },
  "wizard.agents.title": {
    en: "Connect your agents",
    "zh-CN": "连接你的 Agent",
  },
  "wizard.agents.description": {
    en: "Choose an agent to start coding. You can add more later.",
    "zh-CN": "选择一个 Agent 开始编码，稍后可以随时添加更多。",
  },
  "wizard.agents.noTerminalAccess": {
    en: "This connection cannot control terminals.",
    "zh-CN": "此连接无权控制终端。",
  },
  "wizard.agents.connectAnotherChatGpt": {
    en: "Connect another ChatGPT account",
    "zh-CN": "连接另一个 ChatGPT 账号",
  },
  "wizard.agents.codexSetupSettings": {
    en: "Codex setup settings",
    "zh-CN": "Codex 配置设置",
  },
  "wizard.agents.readyToCode": {
    en: "Ready to code.",
    "zh-CN": "已就绪，可以开始编码。",
  },
  "wizard.agents.statusReady": {
    en: "Ready",
    "zh-CN": "已就绪",
  },
  "wizard.agents.statusChecking": {
    en: "Checking...",
    "zh-CN": "检查中...",
  },
  "wizard.agents.statusDisabled": {
    en: "Disabled",
    "zh-CN": "已禁用",
  },
  "wizard.agents.actionInstall": {
    en: "Install",
    "zh-CN": "安装",
  },
  "wizard.terminal.runCommandPrefix": {
    en: "Run ",
    "zh-CN": "请在此终端中运行 ",
  },
  "wizard.terminal.runCommandSuffix": {
    en: " in this terminal.",
    "zh-CN": "。",
  },
  "wizard.terminal.reviewAndEnter": {
    en: "Review the command, then press Enter to run it.",
    "zh-CN": "请检查命令，然后按 Enter 键运行。",
  },
  "wizard.terminal.openFailed": {
    en: "Could not open the setup terminal.",
    "zh-CN": "无法打开配置终端。",
  },
  "wizard.terminal.preparing": {
    en: "Preparing command...",
    "zh-CN": "正在准备命令...",
  },
  "wizard.terminal.installLabel": {
    en: "Install {driver}",
    "zh-CN": "安装 {driver}",
  },
  "wizard.import.noPermission": {
    en: "This connection cannot import projects or thread history.",
    "zh-CN": "此连接无权导入项目或会话历史。",
  },
  "wizard.import.scanLimit": {
    en: "Scan limit reached. Some projects or conversations may be missing.",
    "zh-CN": "已达到扫描上限，部分项目或对话可能未显示。",
  },
  "wizard.import.warningPartialSS": {
    en: "Imported {imported} thread. {skipped} thread could not be imported.",
    "zh-CN": "已导入 {imported} 个会话，另有 {skipped} 个会话未能导入。",
  },
  "wizard.import.warningPartialSP": {
    en: "Imported {imported} thread. {skipped} threads could not be imported.",
    "zh-CN": "已导入 {imported} 个会话，另有 {skipped} 个会话未能导入。",
  },
  "wizard.import.warningPartialPS": {
    en: "Imported {imported} threads. {skipped} thread could not be imported.",
    "zh-CN": "已导入 {imported} 个会话，另有 {skipped} 个会话未能导入。",
  },
  "wizard.import.warningPartialPP": {
    en: "Imported {imported} threads. {skipped} threads could not be imported.",
    "zh-CN": "已导入 {imported} 个会话，另有 {skipped} 个会话未能导入。",
  },
  "wizard.import.warningSkippedSingular": {
    en: "{count} thread could not be imported.",
    "zh-CN": "有 {count} 个会话未能导入。",
  },
  "wizard.import.warningSkippedPlural": {
    en: "{count} threads could not be imported.",
    "zh-CN": "有 {count} 个会话未能导入。",
  },
  "wizard.import.warningSomeFailedSingular": {
    en: "Imported {count} thread. Some thread history could not be imported.",
    "zh-CN": "已导入 {count} 个会话，部分会话历史未能导入。",
  },
  "wizard.import.warningSomeFailedPlural": {
    en: "Imported {count} threads. Some thread history could not be imported.",
    "zh-CN": "已导入 {count} 个会话，部分会话历史未能导入。",
  },
  "wizard.import.warningFailed": {
    en: "Could not import thread history.",
    "zh-CN": "无法导入会话历史。",
  },
  "wizard.import.loadingTitle": {
    en: "Your projects",
    "zh-CN": "你的项目",
  },
  "wizard.import.loadingDescription": {
    en: "Looking for projects from Claude Code and Codex…",
    "zh-CN": "正在查找 Claude Code 和 Codex 中的项目…",
  },
  "wizard.import.skipButton": {
    en: "Do not import projects",
    "zh-CN": "暂不导入项目",
  },
  "wizard.import.title": {
    en: "Import your projects",
    "zh-CN": "导入你的项目",
  },
  "wizard.import.description": {
    en: "Import projects and conversations from Claude Code and Codex on your selected computers.",
    "zh-CN": "从所选电脑上的 Claude Code 和 Codex 导入项目和对话。",
  },
  "wizard.import.selectedCount": {
    en: "{selected} of {total} selected",
    "zh-CN": "已选择 {selected} / {total} 项",
  },
  "wizard.import.selectAll": {
    en: "Select all",
    "zh-CN": "全选",
  },
  "wizard.import.selectNone": {
    en: "Select none",
    "zh-CN": "取消全选",
  },
  "wizard.import.scanning": {
    en: "Looking for projects…",
    "zh-CN": "正在查找项目…",
  },
  "wizard.import.scanError": {
    en: "Could not check projects. {error}",
    "zh-CN": "无法检查项目。{error}",
  },
  "wizard.import.noneFound": {
    en: "No existing Claude Code or Codex projects found.",
    "zh-CN": "未找到现有的 Claude Code 或 Codex 项目。",
  },
  "wizard.import.importing": {
    en: "Importing…",
    "zh-CN": "正在导入…",
  },
  "wizard.import.importButtonSingular": {
    en: "Import {count} project",
    "zh-CN": "导入 {count} 个项目",
  },
  "wizard.import.importButtonPlural": {
    en: "Import {count} projects",
    "zh-CN": "导入 {count} 个项目",
  },
  "wizard.import.otherFolders": {
    en: "Other folders",
    "zh-CN": "其他文件夹",
  },
  "wizard.import.folderCountSingular": {
    en: "{count} folder",
    "zh-CN": "{count} 个文件夹",
  },
  "wizard.import.folderCountPlural": {
    en: "{count} folders",
    "zh-CN": "{count} 个文件夹",
  },
  "wizard.import.timeNow": {
    en: "now",
    "zh-CN": "刚刚",
  },
  "wizard.cli.addedPrefix": {
    en: "Added to {file}. Open a new terminal to use ",
    "zh-CN": "已添加到 {file}。打开新终端即可使用 ",
  },
  "wizard.cli.addedSuffix": {
    en: ".",
    "zh-CN": "。",
  },
  "wizard.cli.notAddedPrefix": {
    en: "Use ",
    "zh-CN": "在任意终端中使用 ",
  },
  "wizard.cli.notAddedSuffix": {
    en: " from any terminal. Adds one line to {file}.",
    "zh-CN": "。这将在 {file} 中添加一行配置。",
  },
  "wizard.cli.addToPath": {
    en: "Add to PATH",
    "zh-CN": "添加到 PATH",
  },
} as const satisfies MessageCatalog;
