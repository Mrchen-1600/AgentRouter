import type { MessageCatalog } from "../types";

export const p2Settings1Messages = {
  // Common actions
  "common.save": { en: "Save", "zh-CN": "保存" },
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.delete": { en: "Delete", "zh-CN": "删除" },
  "common.continue": { en: "Continue", "zh-CN": "继续" },
  "common.done": { en: "Done", "zh-CN": "完成" },
  "common.back": { en: "Back", "zh-CN": "返回" },
  "common.copy": { en: "Copy", "zh-CN": "复制" },
  "common.copied": { en: "Copied", "zh-CN": "已复制" },
  "common.signIn": { en: "Sign in", "zh-CN": "登录" },

  // AboutVersionTitle
  "aboutVersion.title": { en: "Version", "zh-CN": "版本" },
  "aboutVersion.copyAria": { en: "Copy version {version}", "zh-CN": "复制版本 {version}" },
  "aboutVersion.copyTooltip": { en: "Copy version", "zh-CN": "复制版本号" },
  "aboutVersion.copyError": { en: "Could not copy version", "zh-CN": "无法复制版本号" },

  // AddCodexAccountDialog
  "addCodex.title": { en: "Add ChatGPT account", "zh-CN": "添加 ChatGPT 账号" },
  "addCodex.description": {
    en: "Each account has its own Codex instance and sign-in. Choose the other account on the sign-in page.",
    "zh-CN": "每个账号都拥有独立的 Codex 实例和登录状态。请在登录页面选择另一个账号。",
  },
  "addCodex.runtimeTitle": { en: "Codex runtime", "zh-CN": "Codex 运行时" },
  "addCodex.runtimeDescription": {
    en: "Preparing managed setup.",
    "zh-CN": "正在准备托管安装配置。",
  },
  "addCodex.accountNameTitle": { en: "Account name", "zh-CN": "账号名称" },
  "addCodex.accountNameDescription": {
    en: "Shown in the provider list and model picker.",
    "zh-CN": "显示在 Provider 列表和模型选择器中。",
  },
  "addCodex.accountNamePlaceholder": {
    en: "e.g. Personal or Work",
    "zh-CN": "例如：个人或工作",
  },
  "addCodex.finishLater": { en: "Finish later", "zh-CN": "稍后完成" },
  "addCodex.addingAccount": { en: "Adding account…", "zh-CN": "正在添加账号…" },

  // ConnectionDiagnosisDetails
  "diag.hopFailed": { en: "Failed", "zh-CN": "失败" },
  "diag.hopUnchecked": { en: "Not checked", "zh-CN": "未检查" },
  "diag.retrying": { en: "retrying", "zh-CN": "正在重试" },
  "diag.retryingIn": { en: "retrying in {seconds}s", "zh-CN": "{seconds} 秒后重试" },
  "diag.attempt": { en: "attempt {attempt}", "zh-CN": "第 {attempt} 次尝试" },
  "diag.details": { en: "Details", "zh-CN": "详情" },
  "diag.copiedToast": { en: "Diagnostics copied", "zh-CN": "已复制诊断信息" },
  "diag.copyErrorToast": { en: "Could not copy diagnostics", "zh-CN": "无法复制诊断信息" },
  "diag.whatToTry": { en: "What to try", "zh-CN": "排查建议" },
  "diag.moreInfo": { en: "More info", "zh-CN": "了解更多" },
  "diag.retryNow": { en: "Retry now", "zh-CN": "立即重试" },
  "diag.copyDiagnostics": { en: "Copy diagnostics", "zh-CN": "复制诊断信息" },
  "diag.addDirectRoute": { en: "Add direct route", "zh-CN": "添加直连路由" },

  // CustomModelEditor
  "customModel.choiceValuePlaceholder": { en: "value", "zh-CN": "值" },
  "customModel.choiceValueAria": { en: "Choice value", "zh-CN": "可选项值" },
  "customModel.labelPlaceholder": { en: "Label", "zh-CN": "标签" },
  "customModel.choiceLabelAria": { en: "Choice label", "zh-CN": "可选项标签" },
  "customModel.defaultChoiceAria": { en: "Default choice", "zh-CN": "默认选项" },
  "customModel.default": { en: "Default", "zh-CN": "默认" },
  "customModel.removeChoiceAria": { en: "Remove choice", "zh-CN": "移除可选项" },
  "customModel.optionIndex": { en: "Option {index}", "zh-CN": "选项 {index}" },
  "customModel.optionIdAria": { en: "Option id", "zh-CN": "选项 ID" },
  "customModel.customOptionValue": { en: "Custom…", "zh-CN": "自定义…" },
  "customModel.optionLabelAria": { en: "Option label", "zh-CN": "选项标签" },
  "customModel.optionTypeAria": { en: "Option type", "zh-CN": "选项类型" },
  "customModel.typeToggle": { en: "Toggle", "zh-CN": "开关" },
  "customModel.typeChoices": { en: "Choices", "zh-CN": "选项列表" },
  "customModel.removeOptionAria": { en: "Remove option {index}", "zh-CN": "移除选项 {index}" },
  "customModel.addChoice": { en: "Add choice", "zh-CN": "添加可选项" },
  "customModel.displayName": { en: "Display name", "zh-CN": "显示名称" },
  "customModel.optionsHeading": {
    en: "Options shown in the composer",
    "zh-CN": "输入框中显示的选项",
  },
  "customModel.copyFromAria": {
    en: "Copy options from a built-in model",
    "zh-CN": "从内置模型复制选项",
  },
  "customModel.copyFrom": { en: "Copy from…", "zh-CN": "复制自…" },
  "customModel.noCustomOptions": {
    en: "No custom options. The composer uses the provider's default options.",
    "zh-CN": "暂无自定义选项。输入框将使用该 Provider 的默认选项。",
  },
  "customModel.customOptionButton": { en: "Custom option", "zh-CN": "自定义选项" },

  // LabsSettingsPanel
  "labs.betaTitle": { en: "Beta", "zh-CN": "实验性功能" },
  "labs.boringSidebarDesc": {
    en: "Group sidebar threads into project folders. Pinned threads stay on top, and Snoozed and Settled stay below the folders.",
    "zh-CN":
      "在侧边栏按项目文件夹对会话进行分组。置顶会话保持在顶部，延后和已处理的会话位于文件夹下方。",
  },
  "labs.boringSidebarAria": {
    en: "Boring sidebar (group by project)",
    "zh-CN": "经典侧边栏（按项目分组）",
  },
  "labs.boringSidebarMultilineDesc": {
    en: "Show folder threads on two lines: the title, then the branch, pull request, and agent.",
    "zh-CN": "以两行显示文件夹内的会话：第一行显示标题，第二行显示分支、PR 与智能体。",
  },
  "labs.boringSidebarMultilineAria": { en: "Two-line folder rows", "zh-CN": "文件夹双行显示" },
  "labs.guestLinksSignedOutDesc": {
    en: "Share a thread with a guest who watches it live in a browser and sends messages you approve. Sign in to T3 Connect to use guest links.",
    "zh-CN":
      "与访客共享会话，访客可在浏览器中实时观看并发送需经你审批的消息。登录 T3 Connect 以使用访客链接。",
  },
  "labs.guestLinksDescBefore": {
    en: "Share a thread with a guest who watches it live in a browser and sends messages you approve. Needs T3 Connect: sign in and link this machine in ",
    "zh-CN":
      "与访客共享会话，访客可在浏览器中实时观看并发送需经你审批的消息。需要 T3 Connect：请在",
  },
  "labs.sharingAndAccessLink": { en: "Sharing & access", "zh-CN": "共享与访问" },
  "labs.guestLinksDescAfter": {
    en: ". Turning it off stops every guest link.",
    "zh-CN": "中登录并关联此设备。关闭后将停止所有访客链接。",
  },
  "labs.guestLinksAria": { en: "Guest links", "zh-CN": "访客链接" },
  "labs.linkedEnvDescBefore": {
    en: "Let agents here work on your other machines, and theirs here. Turn it on for each machine, then link them in ",
    "zh-CN": "允许此处的智能体在你的其他设备上工作，反之亦然。请在每台设备上开启，然后前往",
  },
  "labs.connectionsLink": { en: "Connections", "zh-CN": "连接" },
  "labs.linkedEnvDescAfter": {
    en: ". While off, nothing new starts over a link; running tasks finish.",
    "zh-CN": "进行关联。关闭后，不会通过关联启动新任务，正在运行的任务会继续完成。",
  },
  "labs.linkedEnvAria": { en: "Linked environments", "zh-CN": "关联环境" },
  "labs.promptSuggestionsDesc": {
    en: "Show a predicted next message in the empty composer after a Claude or Codex turn. Tab uses it. Each is an extra cached request on your plan. Needs Codex 0.165+. Claude threads update on restart.",
    "zh-CN":
      "在 Claude 或 Codex 轮次结束后，在空白输入框中预测并提示下一条消息，按 Tab 键采纳。每次预测都会消耗套餐中的一次额外缓存请求。需要 Codex 0.165+，Claude 会话需重启后生效。",
  },
  "labs.promptSuggestionsAria": { en: "Suggest next prompt", "zh-CN": "预测下一条提示词" },
  "labs.simlockDescBefore": {
    en: "Let the Device panel lease simulators and emulators from your own ",
    "zh-CN": "允许设备面板从你自己的 ",
  },
  "labs.simlockDescMiddle": { en: " pool, added in ", "zh-CN": " 池中租用模拟器，可在" },
  "labs.devicesLink": { en: "Devices", "zh-CN": "设备" },
  "labs.simlockDescAfter": {
    en: ". An alpha that may change or break. AgentRouter never installs Simlock.",
    "zh-CN":
      "中添加。此功能处于 Alpha 阶段，可能随时变更或失效。AgentRouter 不会自动安装 Simlock。",
  },
  "labs.simlockAria": { en: "Simlock device hosts", "zh-CN": "Simlock 设备主机" },
  "labs.fastWorktreeDesc": {
    en: "On a Mac, clone new worktrees from a checkout cached in the AgentRouter data folder instead of writing every file. Uses Git’s normal checkout when it can’t. Turning it off deletes the cache.",
    "zh-CN":
      "在 Mac 上，从 AgentRouter 数据目录中缓存的检出直接克隆新 Worktree，而无需重新写入所有文件。不可用时将回退到 Git 常规检出。关闭后将删除缓存。",
  },
  "labs.fastWorktreeAria": { en: "Fast worktree checkout", "zh-CN": "快速 Worktree 检出" },

  // ProviderAuthenticationSection & ProviderWizardAuthenticationStep
  "providerAuth.connecting": { en: "Connecting…", "zh-CN": "正在连接…" },
  "providerAuth.startingSignIn": { en: "Starting sign-in…", "zh-CN": "正在启动登录…" },
  "providerAuth.checkingCredentials": {
    en: "Checking credentials and loading models…",
    "zh-CN": "正在校验凭据并加载模型…",
  },
  "providerAuth.checkingAccount": { en: "Checking your account…", "zh-CN": "正在检查你的账号…" },
  "providerAuth.completeInTerminal": {
    en: "Complete sign-in in the terminal below.",
    "zh-CN": "请在下方终端中完成登录。",
  },
  "providerAuth.enterCredentials": {
    en: "Enter your credentials below.",
    "zh-CN": "请在下方输入凭据。",
  },
  "providerAuth.finishInBrowser": {
    en: "Finish signing in in your browser.",
    "zh-CN": "请在浏览器中完成登录。",
  },
  "providerAuth.signedIn": { en: "Signed in.", "zh-CN": "已登录。" },
  "providerAuth.discoveringMethods": {
    en: "Discovering sign-in methods…",
    "zh-CN": "正在检测登录方式…",
  },
  "providerAuth.noInAppSignIn": {
    en: "No in-app sign-in advertised. Follow the provider's docs to finish setup.",
    "zh-CN": "该 Provider 未提供应用内登录。请按照其官方文档完成配置。",
  },
  "providerAuth.connectOnEnv": {
    en: "Connect on {environment} to load models.",
    "zh-CN": "在 {environment} 上连接以加载模型。",
  },
  "providerAuth.signInOnEnv": {
    en: "Sign in on {environment}.",
    "zh-CN": "在 {environment} 上登录。",
  },
  "providerAuth.signInFailed": {
    en: "Provider sign-in failed. Try again.",
    "zh-CN": "Provider 登录失败，请重试。",
  },
  "providerAuth.couldNotOpenSignIn": {
    en: "Could not open the sign-in page. Copy the link and open it in your browser.",
    "zh-CN": "无法打开登录页面。请复制链接并在浏览器中手动打开。",
  },
  "providerAuth.accountTitle": { en: "Account", "zh-CN": "账号" },
  "providerAuth.signedInAsPrefix": { en: "Signed in as ", "zh-CN": "已登录账号：" },
  "providerAuth.toggleEmailAria": {
    en: "Toggle account email visibility",
    "zh-CN": "切换账号邮箱可见性",
  },
  "providerAuth.revealEmailTooltip": { en: "Click to reveal email", "zh-CN": "点击显示邮箱" },
  "providerAuth.hideEmailTooltip": { en: "Click to hide email", "zh-CN": "点击隐藏邮箱" },
  "providerAuth.signInMethodAria": { en: "Sign-in method", "zh-CN": "登录方式" },
  "providerAuth.providerDefault": { en: "Provider default", "zh-CN": "Provider 默认" },
  "providerAuth.openBrowser": { en: "Open browser", "zh-CN": "打开浏览器" },
  "providerAuth.copySignInLink": { en: "Copy sign-in link", "zh-CN": "复制登录链接" },
  "providerAuth.couldNotCopyLink": {
    en: "Could not copy the sign-in link.",
    "zh-CN": "无法复制登录链接。",
  },
  "providerAuth.openDocs": { en: "Open docs", "zh-CN": "查看文档" },
  "providerAuth.cancelSignInAria": { en: "Cancel sign-in", "zh-CN": "取消登录" },
  "providerAuth.changeAccount": { en: "Change account", "zh-CN": "切换账号" },
  "providerAuth.retryConnection": { en: "Retry connection", "zh-CN": "重试连接" },
  "providerAuth.retrySignIn": { en: "Retry sign-in", "zh-CN": "重试登录" },
  "providerAuth.connect": { en: "Connect", "zh-CN": "连接" },
  "providerAuth.signOutConfirm": {
    en: "Sign out of {provider} on {environment}? This stops running threads that share this sign-in. Thread history is kept.",
    "zh-CN":
      "确定在 {environment} 上退出 {provider} 登录吗？这会停止共享此登录状态的运行中会话，会话历史将保留。",
  },
  "providerAuth.signOut": { en: "Sign out", "zh-CN": "退出登录" },
  "providerAuth.deviceCodeBefore": { en: "Enter code ", "zh-CN": "请在浏览器中输入验证码 " },
  "providerAuth.deviceCodeAfter": { en: " in your browser.", "zh-CN": "。" },
  "providerAuth.loadingTerminal": { en: "Loading sign-in terminal…", "zh-CN": "正在加载登录终端…" },
  "providerAuth.terminalUnavailable": {
    en: "The provider sign-in terminal is no longer available.",
    "zh-CN": "Provider 登录终端已不可用。",
  },
  "providerAuth.terminalSendError": {
    en: "Could not send input to the provider sign-in terminal.",
    "zh-CN": "无法向 Provider 登录终端发送输入。",
  },
  "providerAuth.callbackHint": {
    en: "If the final localhost page does not load, paste its full URL here.",
    "zh-CN": "如果最终的 localhost 页面未能加载，请将完整 URL 粘贴到此处。",
  },
  "providerWizard.skipForNow": { en: "Skip for now", "zh-CN": "暂时跳过" },

  // ProviderSetupSection
  "providerSetup.sectionAria": { en: "Antigravity setup", "zh-CN": "Antigravity 配置" },
  "providerSetup.envTitle": { en: "Environment", "zh-CN": "环境" },
  "providerSetup.envDescription": {
    en: "Device that runs this provider.",
    "zh-CN": "运行此 Provider 的设备。",
  },
  "providerSetup.enableAntigravity": { en: "Enable Antigravity", "zh-CN": "启用 Antigravity" },
  "providerSetup.setupUnavailableTitle": { en: "Setup unavailable", "zh-CN": "无法配置" },
  "providerSetup.setupUnavailableDesc": {
    en: "Provider setup is read-only.",
    "zh-CN": "Provider 配置当前为只读。",
  },
  "providerSetup.updateRequiredTitle": { en: "Update required", "zh-CN": "需要更新" },
  "providerSetup.updateRequiredDesc": {
    en: "Update this environment to manage Antigravity.",
    "zh-CN": "请更新此环境以管理 Antigravity。",
  },
  "providerSetup.statusChecking": {
    en: "Checking the Antigravity runtime.",
    "zh-CN": "正在检查 Antigravity 运行时。",
  },
  "providerSetup.statusDownloading": {
    en: "Downloading {downloaded} MB.",
    "zh-CN": "正在下载 {downloaded} MB。",
  },
  "providerSetup.statusDownloadingOf": {
    en: "Downloading {downloaded} MB of {total} MB.",
    "zh-CN": "正在下载 {downloaded} MB / {total} MB。",
  },
  "providerSetup.statusExtracting": {
    en: "Extracting Antigravity.",
    "zh-CN": "正在解压 Antigravity。",
  },
  "providerSetup.statusVerifying": {
    en: "Checking the downloaded runtime.",
    "zh-CN": "正在校验已下载的运行时。",
  },
  "providerSetup.statusInstalled": { en: "Installed.", "zh-CN": "已安装。" },
  "providerSetup.statusCustomUnavailable": {
    en: "The configured Antigravity runtime is unavailable.",
    "zh-CN": "已配置的 Antigravity 运行时不可用。",
  },
  "providerSetup.statusCustomUnchecked": {
    en: "The configured Antigravity runtime has not been checked.",
    "zh-CN": "尚未检查已配置的 Antigravity 运行时。",
  },
  "providerSetup.statusDownloadSize": { en: "{size} MB download.", "zh-CN": "需下载 {size} MB。" },
  "providerSetup.statusNotInstalled": { en: "Not installed.", "zh-CN": "未安装。" },
  "providerSetup.setupFailedRetry": {
    en: "Provider setup failed. Try again.",
    "zh-CN": "Provider 配置失败，请重试。",
  },
  "providerSetup.setupFailed": { en: "Provider setup failed.", "zh-CN": "Provider 配置失败。" },
  "providerSetup.removeRuntimeConfirm": {
    en: "Remove the downloaded Antigravity runtime from {environment}? Google sign-in and thread history are kept.",
    "zh-CN":
      "确定要从 {environment} 移除已下载的 Antigravity 运行时吗？Google 登录状态和会话历史将被保留。",
  },
  "providerSetup.removingRuntime": { en: "Removing runtime", "zh-CN": "正在移除运行时" },
  "providerSetup.liveStatus": { en: "{label}.", "zh-CN": "{label}。" },
  "providerSetup.runtimeTitle": { en: "Runtime", "zh-CN": "运行时" },
  "providerSetup.runtimeDesc": {
    en: "Install and manage Antigravity.",
    "zh-CN": "安装并管理 Antigravity。",
  },
  "providerSetup.customBinaryNote": {
    en: "Uses the custom binary path below. Installation keeps that path.",
    "zh-CN": "当前使用下方的自定义二进制文件路径。安装操作会保留该路径。",
  },
  "providerSetup.autoInstallUnavailable": {
    en: "Automatic installation unavailable. Set a binary path or use another environment.",
    "zh-CN": "当前无法自动安装。请设置二进制文件路径或使用其他环境。",
  },
  "providerSetup.downloadProgressAria": {
    en: "Antigravity download",
    "zh-CN": "Antigravity 下载进度",
  },
  "providerSetup.cancellingInstall": { en: "Cancelling installation", "zh-CN": "正在取消安装" },
  "providerSetup.cancelInstall": { en: "Cancel installation", "zh-CN": "取消安装" },
  "providerSetup.startingInstall": { en: "Starting installation", "zh-CN": "正在启动安装" },
  "providerSetup.updateAntigravity": { en: "Update Antigravity", "zh-CN": "更新 Antigravity" },
  "providerSetup.reinstallAntigravity": {
    en: "Reinstall Antigravity",
    "zh-CN": "重新安装 Antigravity",
  },
  "providerSetup.retryInstall": { en: "Retry installation", "zh-CN": "重试安装" },
  "providerSetup.installManagedRuntime": {
    en: "Install managed runtime",
    "zh-CN": "安装托管运行时",
  },
  "providerSetup.installAntigravity": { en: "Install Antigravity", "zh-CN": "安装 Antigravity" },
  "providerSetup.removeRuntime": {
    en: "Remove downloaded runtime",
    "zh-CN": "移除已下载的运行时",
  },
  "providerSetup.retrySetupStatus": { en: "Retry setup status", "zh-CN": "重试获取配置状态" },

  // SavedEnvironmentRows
  "savedEnv.statusOff": { en: "Off", "zh-CN": "已关闭" },
  "savedEnv.statusConnected": { en: "Connected", "zh-CN": "已连接" },
  "savedEnv.statusConnecting": { en: "Connecting", "zh-CN": "连接中" },
  "savedEnv.statusReconnectingError": { en: "Reconnecting: {error}", "zh-CN": "正在重连：{error}" },
  "savedEnv.statusReconnecting": { en: "Reconnecting", "zh-CN": "正在重连" },
  "savedEnv.statusClientUnsupported": { en: "Client not supported", "zh-CN": "客户端不受支持" },
  "savedEnv.statusFailedError": { en: "Connection failed: {error}", "zh-CN": "连接失败：{error}" },
  "savedEnv.statusFailed": { en: "Connection failed", "zh-CN": "连接失败" },
  "savedEnv.statusOffline": { en: "Offline", "zh-CN": "离线" },
  "savedEnv.statusNotConnected": { en: "Not connected", "zh-CN": "未连接" },
  "savedEnv.traceIdCopied": { en: "Trace ID copied", "zh-CN": "已复制 Trace ID" },
  "savedEnv.traceIdCopyFailed": { en: "Could not copy trace ID", "zh-CN": "无法复制 Trace ID" },
  "savedEnv.mcpUrlCopied": { en: "MCP URL copied", "zh-CN": "已复制 MCP URL" },
  "savedEnv.mcpUrlCopiedDesc": {
    en: "Add it to an agent, e.g. claude mcp add --transport http t3 {url}",
    "zh-CN": "可将其添加到智能体中，例如：claude mcp add --transport http t3 {url}",
  },
  "savedEnv.mcpUrlCopyFailed": { en: "Could not copy MCP URL", "zh-CN": "无法复制 MCP URL" },
  "savedEnv.statusRestarting": { en: "Restarting", "zh-CN": "正在重启" },
  "savedEnv.switchedOff": { en: "Switched off", "zh-CN": "已关闭" },
  "savedEnv.updateAvailableTooltip": {
    en: "\nUpdate available: {from} → {to}",
    "zh-CN": "\n有可用更新：{from} → {to}",
  },
  "savedEnv.routes": { en: "Routes", "zh-CN": "路由" },
  "savedEnv.routesCount": { en: "{count} routes", "zh-CN": "{count} 条路由" },
  "savedEnv.permissions": { en: "Permissions", "zh-CN": "权限" },
  "savedEnv.serverLabel": { en: "{label} server", "zh-CN": "{label} 服务器" },
  "savedEnv.retryUpdate": { en: "Retry update", "zh-CN": "重试更新" },
  "savedEnv.update": { en: "Update", "zh-CN": "更新" },
  "savedEnv.switchOffEnvAria": { en: "Switch off {label}", "zh-CN": "关闭 {label}" },
  "savedEnv.switchOnEnvAria": { en: "Switch on {label}", "zh-CN": "开启 {label}" },
  "savedEnv.switchOff": { en: "Switch off", "zh-CN": "关闭" },
  "savedEnv.switchOn": { en: "Switch on", "zh-CN": "开启" },
  "savedEnv.moreActionsAria": { en: "More actions for {label}", "zh-CN": "{label} 的更多操作" },
  "savedEnv.hideRoutes": { en: "Hide routes", "zh-CN": "隐藏路由" },
  "savedEnv.copyMcpUrl": { en: "Copy MCP URL", "zh-CN": "复制 MCP URL" },
  "savedEnv.copyTraceId": { en: "Copy trace ID", "zh-CN": "复制 Trace ID" },
  "savedEnv.removing": { en: "Removing…", "zh-CN": "正在移除…" },
  "savedEnv.removeFromDevice": { en: "Remove from this device…", "zh-CN": "从此设备移除…" },
  "savedEnv.enableT3ConnectAria": { en: "Enable T3 Connect", "zh-CN": "启用 T3 Connect" },
  "savedEnv.getMoreTunnels": { en: "Get more tunnels", "zh-CN": "获取更多隧道" },
  "savedEnv.noRelayPermission": {
    en: "Your session does not have permission to manage T3 Connect access.",
    "zh-CN": "当前会话没有管理 T3 Connect 访问权限的权限。",
  },
  "savedEnv.reachabilityFix": { en: "Fix: {fix}", "zh-CN": "修复建议：{fix}" },
  "savedEnv.t3ConnectLinked": { en: "T3 Connect linked", "zh-CN": "已关联 T3 Connect" },
  "savedEnv.t3ConnectTunnelDisabled": {
    en: "T3 Connect tunnel disabled",
    "zh-CN": "已禁用 T3 Connect 隧道",
  },
  "savedEnv.t3ConnectUnlinked": { en: "T3 Connect unlinked", "zh-CN": "已取消关联 T3 Connect" },
  "savedEnv.t3ConnectLinkedDesc": {
    en: "This environment is available through T3 Connect.",
    "zh-CN": "现已可通过 T3 Connect 访问此环境。",
  },
  "savedEnv.t3ConnectTunnelDisabledDesc": {
    en: "The managed tunnel was removed. Agent activity publishing stays on.",
    "zh-CN": "托管隧道已移除，智能体动态推送仍保持开启。",
  },
  "savedEnv.t3ConnectUnlinkedDesc": {
    en: "This environment is no longer available through T3 Connect.",
    "zh-CN": "此环境已无法通过 T3 Connect 访问。",
  },
  "savedEnv.agentActivityEnabled": {
    en: "Agent activity enabled",
    "zh-CN": "已启用智能体动态推送",
  },
  "savedEnv.agentActivityDisabled": {
    en: "Agent activity disabled",
    "zh-CN": "已禁用智能体动态推送",
  },
  "savedEnv.agentActivityEnabledDesc": {
    en: "This environment publishes agent activity to your mobile clients.",
    "zh-CN": "此环境会将智能体动态推送至你的移动端客户端。",
  },
  "savedEnv.agentActivityDisabledDesc": {
    en: "This environment will stop publishing agent activity.",
    "zh-CN": "此环境将停止推送智能体动态。",
  },
  "savedEnv.webhooksHeld": { en: "Webhooks held while offline", "zh-CN": "已开启离线暂存 Webhook" },
  "savedEnv.webhooksNotHeld": { en: "Webhooks no longer held", "zh-CN": "已关闭离线暂存 Webhook" },
  "savedEnv.webhooksHeldDesc": {
    en: "T3 Connect keeps webhook requests for up to 24 hours while this environment is offline.",
    "zh-CN": "当此环境离线时，T3 Connect 最多会暂存 Webhook 请求 24 小时。",
  },
  "savedEnv.webhooksNotHeldDesc": {
    en: "Requests to an offline environment now fail. Anything already held is still delivered.",
    "zh-CN": "发送到离线环境的请求将会失败，已暂存的请求仍会继续投递。",
  },
  "savedEnv.t3ConnectSignedOutDesc": {
    en: "Sign in to make this environment available to your other devices through T3 Connect.",
    "zh-CN": "登录后即可通过 T3 Connect 在其他设备上访问此环境。",
  },
  "savedEnv.t3ConnectRevokedDesc": {
    en: "This environment was removed from T3 Connect. Turn it on to link it again.",
    "zh-CN": "此环境已从 T3 Connect 移除。重新开启即可再次关联。",
  },
  "savedEnv.t3ConnectUnreachableDesc": {
    en: "T3 Connect is on, but other devices cannot reach this environment.",
    "zh-CN": "T3 Connect 已开启，但其他设备无法访问此环境。",
  },
  "savedEnv.t3ConnectReachableDesc": {
    en: "This environment is available to your other devices through T3 Connect.",
    "zh-CN": "你的其他设备现已可通过 T3 Connect 访问此环境。",
  },
  "savedEnv.t3ConnectUncheckedDesc": {
    en: "T3 Connect is on. Reachability has not been checked yet.",
    "zh-CN": "T3 Connect 已开启，尚未检查连通性。",
  },
  "savedEnv.t3ConnectOutOfSyncDesc": {
    en: "T3 Connect is out of sync. This environment is linked only to publish agent activity, so other devices cannot connect. Turn T3 Connect on to repair it.",
    "zh-CN":
      "T3 Connect 状态不同步。此环境当前仅关联了智能体动态推送，其他设备无法连接。请开启 T3 Connect 进行修复。",
  },
  "savedEnv.t3ConnectDefaultDesc": {
    en: "Make this environment available to your other devices through T3 Connect.",
    "zh-CN": "通过 T3 Connect 让你的其他设备也能访问此环境。",
  },
  "savedEnv.t3ConnectRevokedCliDesc": {
    en: "This environment was removed from T3 Connect. Run `agentrouter connect link` on the host to link it again.",
    "zh-CN": "此环境已从 T3 Connect 移除。请在主机上运行 `agentrouter connect link` 重新关联。",
  },
  "savedEnv.publishActivitySignedOutDesc": {
    en: "Sign in to send activity to mobile notifications and Live Activities.",
    "zh-CN": "登录后可将动态发送至移动端通知和实时活动。",
  },
  "savedEnv.publishActivityDesc": {
    en: "Send activity to mobile notifications and Live Activities without T3 Connect.",
    "zh-CN": "无需开启 T3 Connect 隧道，即可将动态发送至移动端通知和实时活动。",
  },
  "savedEnv.publishActivityAria": {
    en: "Publish agent activity to mobile clients",
    "zh-CN": "向移动端客户端推送智能体动态",
  },
  "savedEnv.holdWebhooksDesc": {
    en: "Keep webhook requests for up to 24 hours while this environment is offline, then deliver them. Off: T3 Connect only forwards requests and stores nothing.",
    "zh-CN":
      "当此环境离线时，最多暂存 Webhook 请求 24 小时并在恢复后投递。关闭后，T3 Connect 仅实时转发请求，不作存储。",
  },
  "savedEnv.holdWebhooksAria": {
    en: "Hold webhook requests while this environment is offline",
    "zh-CN": "在环境离线时暂存 Webhook 请求",
  },
  "savedEnv.cloudLinkNoReadDesc": {
    en: "To edit these settings, pair this connection with both View relay and Manage relay permissions.",
    "zh-CN": "要编辑这些设置，请使用同时包含“查看中继”和“管理中继”权限的连接进行配对。",
  },
  "savedEnv.emptyRemoteTitle": {
    en: "No saved remote environments",
    "zh-CN": "暂无已保存的远程环境",
  },
  "savedEnv.emptyRemoteDescCloud": {
    en: "Click “Add environment” to pair another environment, or connect one from T3 Connect.",
    "zh-CN": "点击“添加环境”配对其他环境，或通过 T3 Connect 连接。",
  },
  "savedEnv.emptyRemoteDescLocal": {
    en: "Click “Add environment” to pair another environment.",
    "zh-CN": "点击“添加环境”配对其他环境。",
  },

  // ScheduledTasksSettings
  "sched.weekdaySun": { en: "Sun", "zh-CN": "周日" },
  "sched.weekdayMon": { en: "Mon", "zh-CN": "周一" },
  "sched.weekdayTue": { en: "Tue", "zh-CN": "周二" },
  "sched.weekdayWed": { en: "Wed", "zh-CN": "周三" },
  "sched.weekdayThu": { en: "Thu", "zh-CN": "周四" },
  "sched.weekdayFri": { en: "Fri", "zh-CN": "周五" },
  "sched.weekdaySat": { en: "Sat", "zh-CN": "周六" },
  "sched.weekdayShortSun": { en: "Su", "zh-CN": "日" },
  "sched.weekdayShortMon": { en: "Mo", "zh-CN": "一" },
  "sched.weekdayShortTue": { en: "Tu", "zh-CN": "二" },
  "sched.weekdayShortWed": { en: "We", "zh-CN": "三" },
  "sched.weekdayShortThu": { en: "Th", "zh-CN": "四" },
  "sched.weekdayShortFri": { en: "Fr", "zh-CN": "五" },
  "sched.weekdayShortSat": { en: "Sa", "zh-CN": "六" },
  "sched.weekdayJoin": { en: ", ", "zh-CN": "、" },
  "sched.workspaceWorktree": { en: "Create a new worktree", "zh-CN": "创建新的 Worktree" },
  "sched.workspaceRoot": { en: "Use the project checkout", "zh-CN": "使用项目主工作目录" },
  "sched.workspaceExisting": { en: "Use a specific checkout", "zh-CN": "使用指定的工作目录" },
  "sched.filtersLabel": { en: "Filters", "zh-CN": "过滤条件" },
  "sched.filtersDesc": {
    en: "Run only when every filter matches. Other requests are logged as filtered. Separate “is one of” values with commas; a value can't contain a comma.",
    "zh-CN":
      "仅在所有过滤条件都匹配时触发运行，其余请求将被记录为已过滤。“属于以下之一”的多个值请用英文逗号分隔，且单个值中不能包含逗号。",
  },
  "sched.addFilter": { en: "Add filter", "zh-CN": "添加过滤条件" },
  "sched.filterPathAria": { en: "Filter {index} path", "zh-CN": "过滤条件 {index} 路径" },
  "sched.removeFilterAria": { en: "Remove filter {index}", "zh-CN": "移除过滤条件 {index}" },
  "sched.filterTestAria": { en: "Filter {index} test", "zh-CN": "过滤条件 {index} 匹配方式" },
  "sched.filterValueAria": { en: "Filter {index} value", "zh-CN": "过滤条件 {index} 值" },
  "sched.onWebhook": { en: "On webhook", "zh-CN": "Webhook 触发" },
  "sched.onceAt": { en: "Once, {time}", "zh-CN": "单次，{time}" },
  "sched.everyMinutes": { en: "Every {count} min", "zh-CN": "每 {count} 分钟" },
  "sched.everySeconds": { en: "Every {count} sec", "zh-CN": "每 {count} 秒" },
  "sched.daily": { en: "Daily", "zh-CN": "每天" },
  "sched.weekdays": { en: "Weekdays", "zh-CN": "工作日" },
  "sched.daysAtTime": { en: "{days} at {time}", "zh-CN": "{days} {time}" },
  "sched.notScheduled": { en: "Not scheduled", "zh-CN": "未排期" },
  "sched.inUnderAMinute": { en: "in under a minute", "zh-CN": "1 分钟内" },
  "sched.inMinutes": { en: "in {count}m", "zh-CN": "{count} 分钟后" },
  "sched.inHours": { en: "in {count}h", "zh-CN": "{count} 小时后" },
  "sched.inDays": { en: "in {count}d", "zh-CN": "{count} 天后" },
  "sched.pageTitle": { en: "Scheduled tasks", "zh-CN": "定时任务" },
  "sched.newTask": { en: "New task", "zh-CN": "新建任务" },
  "sched.unavailableSelection": { en: "Unavailable selection", "zh-CN": "当前选择不可用" },
  "sched.noEnvironmentsTitle": { en: "No environments available", "zh-CN": "暂无可用环境" },
  "sched.noEnvironmentsDesc": {
    en: "Connect an environment to manage scheduled tasks.",
    "zh-CN": "连接一个环境以管理定时任务。",
  },
  "sched.summaryNotConnected": { en: "Not connected:", "zh-CN": "未连接：" },
  "sched.summaryLoading": { en: "Loading scheduled tasks on", "zh-CN": "正在加载定时任务：" },
  "sched.summaryLoadFailed": {
    en: "Could not load scheduled tasks:",
    "zh-CN": "无法加载定时任务：",
  },
  "sched.summaryNoTasks": { en: "No tasks on", "zh-CN": "暂无任务：" },
  "sched.taskUnavailableTitle": { en: "Task unavailable", "zh-CN": "任务不可用" },
  "sched.taskUnavailableDesc": {
    en: "This task was deleted or belongs to a different project. Check your project filter.",
    "zh-CN": "此任务已被删除或属于其他项目，请检查项目筛选条件。",
  },
  "sched.noTasksTitle": { en: "No scheduled tasks", "zh-CN": "暂无定时任务" },
  "sched.noTasksDesc": {
    en: "No tasks match this environment and project selection.",
    "zh-CN": "当前环境与项目筛选条件下暂无匹配的任务。",
  },
  "sched.envDisconnectedTitle": { en: "Environment disconnected", "zh-CN": "环境已断开连接" },
  "sched.envDisconnectedDesc": {
    en: "Reconnect {label} to view its scheduled tasks.",
    "zh-CN": "请重新连接 {label} 以查看其定时任务。",
  },
  "sched.loadFailedTitle": { en: "Could not load scheduled tasks", "zh-CN": "无法加载定时任务" },
  "sched.loadingTasksTitle": { en: "Loading scheduled tasks…", "zh-CN": "正在加载定时任务…" },
  "sched.updateFailedToast": { en: "Could not update scheduled task", "zh-CN": "无法更新定时任务" },
  "sched.statusPaused": { en: "Paused", "zh-CN": "已暂停" },
  "sched.statusListening": { en: "Listening", "zh-CN": "监听中" },
  "sched.nextRunPrefix": { en: "Next run ", "zh-CN": "下次运行：" },
  "sched.runStatusRunning": { en: "running", "zh-CN": "运行中" },
  "sched.runStatusSucceeded": { en: "succeeded", "zh-CN": "成功" },
  "sched.runStatusFailed": { en: "failed", "zh-CN": "失败" },
  "sched.enableTaskAria": { en: "Enable {title}", "zh-CN": "启用 {title}" },
  "sched.taskActionsAria": { en: "Actions for {title}", "zh-CN": "{title} 的操作" },
  "sched.actionEdit": { en: "Edit", "zh-CN": "编辑" },
  "sched.actionDeliveries": { en: "Deliveries", "zh-CN": "投递记录" },
  "sched.actionRunNow": { en: "Run now", "zh-CN": "立即运行" },
  "sched.openThread": { en: "Open thread", "zh-CN": "打开会话" },
  "sched.deliveriesTitle": { en: "Deliveries · {title}", "zh-CN": "投递记录 · {title}" },
  "sched.deliveriesDesc": {
    en: "Recent requests to this task's webhook URL.",
    "zh-CN": "发送到此任务 Webhook URL 的近期请求。",
  },
  "sched.loadingDelivery": { en: "Loading delivery…", "zh-CN": "正在加载投递详情…" },
  "sched.signatureVerified": { en: "Signature verified", "zh-CN": "签名已验证" },
  "sched.deliveryScheduledRun": { en: "Scheduled run", "zh-CN": "已排期运行" },
  "sched.deliveryPromptSent": { en: "Prompt sent to the agent", "zh-CN": "发送给智能体的提示词" },
  "sched.deliveryPendingWindow": {
    en: "Run scheduled when the window closes; no run started yet.",
    "zh-CN": "将在合并窗口结束时运行，尚未开始执行。",
  },
  "sched.deliveryNoRun": {
    en: "No run was started for this request.",
    "zh-CN": "此请求未触发运行。",
  },
  "sched.emptyPlaceholders": { en: "Empty placeholders: {fields}", "zh-CN": "空占位符：{fields}" },
  "sched.deliveryHeaders": { en: "Headers", "zh-CN": "请求头" },
  "sched.deliveryQuery": { en: "Query", "zh-CN": "查询参数" },
  "sched.deliveryBodyTruncated": { en: "Body (truncated)", "zh-CN": "请求体（已截断）" },
  "sched.deliveryBody": { en: "Body", "zh-CN": "请求体" },
  "sched.deliveryEmptyBody": { en: "(empty)", "zh-CN": "（空）" },
  "sched.loadingDeliveries": { en: "Loading deliveries…", "zh-CN": "正在加载投递记录…" },
  "sched.noDeliveries": { en: "No requests yet.", "zh-CN": "暂无请求记录。" },
  "sched.emptyPlaceholderOne": { en: "{count} empty placeholder", "zh-CN": "{count} 个空占位符" },
  "sched.emptyPlaceholderMany": { en: "{count} empty placeholders", "zh-CN": "{count} 个空占位符" },
  "sched.refresh": { en: "Refresh", "zh-CN": "刷新" },
  "sched.webhookUrlAfterSave": {
    en: "The URL appears after you save.",
    "zh-CN": "保存后将生成 Webhook URL。",
  },
  "sched.rotateConfirmMultiline": {
    en: "Rotate this webhook URL?\nThe current URL stops working.",
    "zh-CN": "确定要轮换此 Webhook URL 吗？\n当前 URL 将立即失效。",
  },
  "sched.rotateConfirmInline": {
    en: "Rotate this webhook URL? The current URL stops working.",
    "zh-CN": "确定要轮换此 Webhook URL 吗？当前 URL 将立即失效。",
  },
  "sched.rotateFailedToast": {
    en: "Could not rotate webhook URL",
    "zh-CN": "无法轮换 Webhook URL",
  },
  "sched.webhookUrlAria": { en: "Webhook URL", "zh-CN": "Webhook URL" },
  "sched.rotate": { en: "Rotate", "zh-CN": "轮换" },
  "sched.deliveryModeHeld": {
    en: "Held for up to 24 hours while this environment is offline. ",
    "zh-CN": "此环境离线时最多暂存 24 小时。",
  },
  "sched.deliveryModeLive": {
    en: "Forwarded live. Requests fail while this environment is offline. ",
    "zh-CN": "实时转发；此环境离线时请求将失败。",
  },
  "sched.changeInSharingAccess": {
    en: "Change in Sharing & access",
    "zh-CN": "前往“共享与访问”修改",
  },
  "sched.threadModeNew": { en: "New thread each run", "zh-CN": "每次运行新建会话" },
  "sched.threadModeContinue": {
    en: "One thread, continuing the conversation",
    "zh-CN": "固定单个会话，延续上下文",
  },
  "sched.threadModeFresh": {
    en: "One thread, fresh session each run",
    "zh-CN": "固定单个会话，每次使用全新上下文",
  },
  "sched.threadFallbackLabel": { en: "Thread {id}", "zh-CN": "会话 {id}" },
  "sched.startedByFirstRun": { en: "Started by the first run", "zh-CN": "首次运行时自动创建" },
  "sched.destDetailNew": {
    en: "Each run starts a new thread with the workspace and model below.",
    "zh-CN": "每次运行都会使用下方的工作区和模型新建一个会话。",
  },
  "sched.destDetailFirstContinue": {
    en: "The first run starts a thread with the workspace and model below. Later runs continue that conversation.",
    "zh-CN": "首次运行将使用下方的工作区和模型创建会话，后续运行会继续该对话。",
  },
  "sched.destDetailFirstFresh": {
    en: "The first run starts a thread with the workspace and model below. Later runs post there, each in a fresh session without earlier runs' context.",
    "zh-CN":
      "首次运行将使用下方的工作区和模型创建会话，后续运行将发送到该会话，但每次都使用不带历史上下文的全新会话。",
  },
  "sched.destDetailContinue": {
    en: "Each run continues this conversation, in its workspace and with its current model.",
    "zh-CN": "每次运行都在其工作区中使用当前模型继续此对话。",
  },
  "sched.destDetailFresh": {
    en: "Each run starts a fresh session in this thread, without earlier runs' context.",
    "zh-CN": "每次运行都在此会话中开启全新上下文，不包含此前运行的记录。",
  },
  "sched.destinationLabel": { en: "Destination", "zh-CN": "目标会话" },
  "sched.destinationThreadAria": { en: "Destination thread", "zh-CN": "目标会话" },
  "sched.searchThreadsAria": { en: "Search threads", "zh-CN": "搜索会话" },
  "sched.searchThreadsPlaceholder": { en: "Search all threads...", "zh-CN": "搜索全部会话..." },
  "sched.noThreadsFound": { en: "No threads found.", "zh-CN": "未找到匹配的会话。" },
  "sched.untitledThread": { en: "Untitled thread", "zh-CN": "未命名会话" },
  "sched.deleteThreadDeletesTask": {
    en: "Deleting the thread also deletes this task.",
    "zh-CN": "删除该会话也会同时删除此任务。",
  },
  "sched.errIncompleteTitle": { en: "Scheduled task is incomplete", "zh-CN": "定时任务信息不完整" },
  "sched.errIncompleteDesc": {
    en: "Add a title, prompt, project, and model.",
    "zh-CN": "请填写名称、提示词，并选择项目与模型。",
  },
  "sched.errInvalidFilterTitle": { en: "Invalid filter", "zh-CN": "过滤条件无效" },
  "sched.errSecretRequiredTitle": { en: "Signing secret is required", "zh-CN": "需要填写签名密钥" },
  "sched.errSecretRequiredDesc": {
    en: "Enter the signature header and secret.",
    "zh-CN": "请输入签名请求头和密钥。",
  },
  "sched.errInvalidIntervalTitle": { en: "Invalid interval", "zh-CN": "间隔时间无效" },
  "sched.errInvalidIntervalDesc": {
    en: "Enter an interval of at least one minute.",
    "zh-CN": "请输入至少 1 分钟的间隔时间。",
  },
  "sched.errOnceUnavailableTitle": {
    en: "Once is not available here",
    "zh-CN": "此环境不支持单次任务",
  },
  "sched.errOnceUnavailableDesc": {
    en: "This environment runs an older AgentRouter. Update it to schedule a one-time task, or pick another schedule.",
    "zh-CN": "该环境运行的 AgentRouter 版本较旧。请先更新环境以支持单次任务，或选择其他调度方式。",
  },
  "sched.errCheckoutRequiredTitle": {
    en: "Checkout path is required",
    "zh-CN": "需要填写工作目录路径",
  },
  "sched.errCheckoutRequiredDesc": {
    en: "Enter the path of the checkout to run in.",
    "zh-CN": "请输入任务运行所在的工作目录路径。",
  },
  "sched.errSaveFailedTitle": { en: "Could not save scheduled task", "zh-CN": "无法保存定时任务" },
  "sched.editTask": { en: "Edit task", "zh-CN": "编辑任务" },
  "sched.editorDesc": {
    en: "Run a prompt automatically on an interval, at a fixed time, once at a set date, or when a webhook is called.",
    "zh-CN": "按固定间隔、指定时间、单次定时或在调用 Webhook 时自动执行提示词。",
  },
  "sched.reconnectBeforeSaving": {
    en: "Reconnect this environment before saving.",
    "zh-CN": "请先重新连接此环境后再保存。",
  },
  "sched.runsOnLabel": { en: "Runs on", "zh-CN": "运行环境" },
  "sched.unavailableEnvironment": { en: "Unavailable environment", "zh-CN": "不可用的环境" },
  "sched.taskNoLongerExists": {
    en: "This scheduled task no longer exists.",
    "zh-CN": "此定时任务已不存在。",
  },
  "sched.nameLabel": { en: "Name", "zh-CN": "名称" },
  "sched.namePlaceholder": {
    en: "e.g. Check for Sentry issues",
    "zh-CN": "例如：检查 Sentry 异常",
  },
  "sched.projectLabel": { en: "Project", "zh-CN": "项目" },
  "sched.selectProjectPlaceholder": { en: "Select a project", "zh-CN": "选择项目" },
  "sched.workspaceLabel": { en: "Workspace", "zh-CN": "工作区" },
  "sched.baseBranchLabel": { en: "Base branch", "zh-CN": "基准分支" },
  "sched.checkoutPathLabel": { en: "Checkout path", "zh-CN": "工作目录路径" },
  "sched.promptLabel": { en: "Prompt", "zh-CN": "提示词" },
  "sched.promptPlaceholder": {
    en: "What should the agent do each time this runs?",
    "zh-CN": "每次运行时，希望智能体执行什么任务？",
  },
  "sched.modelLabel": { en: "Model", "zh-CN": "模型" },
  "sched.legacyIntervalNotice": {
    en: "This task uses a legacy interval below one minute. Saving updates it to at least one minute.",
    "zh-CN": "此任务使用了低于 1 分钟的旧版间隔。保存后将自动调整为至少 1 分钟。",
  },
  "sched.scheduleLabel": { en: "Schedule", "zh-CN": "调度方式" },
  "sched.scheduleTypeAria": { en: "Schedule type", "zh-CN": "调度类型" },
  "sched.modeFixed": { en: "At a time", "zh-CN": "定时" },
  "sched.modeOnce": { en: "Once", "zh-CN": "单次" },
  "sched.modeInterval": { en: "Every interval", "zh-CN": "按间隔" },
  "sched.webhookDenialSuffix": {
    en: "{denial} Switch this task to a time or an interval, or turn it off, to save it.",
    "zh-CN": "{denial} 请将此任务切换为定时或按间隔执行，或将其关闭后再保存。",
  },
  "sched.webhookPromptHint": {
    en: "Each request runs the prompt. Use {{body.path}}, {{headers.name}}, {{query.name}}, {{body}} or {{request}} in the prompt; only what it names reaches the agent.",
    "zh-CN":
      "每次请求都会执行此提示词。可在提示词中使用 {{body.path}}、{{headers.name}}、{{query.name}}、{{body}} 或 {{request}}；只有显式引用的字段才会传递给智能体。",
  },
  "sched.maxAgeLabel": { en: "Skip requests older than", "zh-CN": "跳过超过此时长的请求" },
  "sched.maxAgeHint": { en: "minutes, optional", "zh-CN": "分钟，可选" },
  "sched.maxAgePlaceholder": { en: "Run every request", "zh-CN": "执行所有请求" },
  "sched.replayKeyLabel": { en: "Duplicate request key", "zh-CN": "重复请求去重键" },
  "sched.templateOptionalHint": { en: "template, optional", "zh-CN": "模板，可选" },
  "sched.replayKeyDesc": {
    en: "Requests with the same key run only once within 7 days.",
    "zh-CN": "具有相同去重键的请求在 7 天内仅运行一次。",
  },
  "sched.coalesceKeyLabel": { en: "Coalesce key", "zh-CN": "合并键" },
  "sched.coalesceWindowLabel": { en: "Coalesce window", "zh-CN": "合并窗口" },
  "sched.coalesceWindowHint": { en: "seconds, 10–3600", "zh-CN": "秒，10–3600" },
  "sched.coalesceDesc": {
    en: "Coalescing runs the latest payload once when the window from the first delivery closes. Empty keys run normally.",
    "zh-CN":
      "开启合并后，将在首次投递触发的时间窗口结束时，仅使用最新的请求内容运行一次。合并键为空时正常执行。",
  },
  "sched.requireSignatureLabel": { en: "Require signature", "zh-CN": "要求签名验证" },
  "sched.requireSignatureDesc": {
    en: "Reject requests without a valid HMAC-SHA256 signature of the body.",
    "zh-CN": "拒绝未附带有效请求体 HMAC-SHA256 签名的请求。",
  },
  "sched.signatureHeaderLabel": { en: "Header", "zh-CN": "请求头" },
  "sched.signaturePrefixLabel": { en: "Prefix", "zh-CN": "前缀" },
  "sched.signaturePrefixPlaceholder": { en: "None", "zh-CN": "无" },
  "sched.signatureEncodingLabel": { en: "Encoding", "zh-CN": "编码方式" },
  "sched.signatureSecretLabel": { en: "Secret", "zh-CN": "密钥" },
  "sched.secretUnchangedPlaceholder": { en: "Unchanged", "zh-CN": "未更改" },
  "sched.secretSharedPlaceholder": { en: "Shared secret", "zh-CN": "共享密钥" },
  "sched.runOnLabel": { en: "Run on", "zh-CN": "运行日期" },
  "sched.runAtLabel": { en: "Run at", "zh-CN": "运行时间" },
  "sched.runAtOn": { en: "on", "zh-CN": "于" },
  "sched.daysToRunAria": { en: "Days to run", "zh-CN": "运行星期" },
  "sched.runEveryLabel": { en: "Run every", "zh-CN": "每隔" },
  "sched.minutesUnit": { en: "minutes", "zh-CN": "分钟" },
  "sched.enabledLabel": { en: "Enabled", "zh-CN": "已启用" },
  "sched.enabledDesc": {
    en: "Disabled tasks stay saved but do not run.",
    "zh-CN": "禁用的任务会保留配置，但不会执行。",
  },
  "sched.saveTask": { en: "Save task", "zh-CN": "保存任务" },
  "sched.createTask": { en: "Create task", "zh-CN": "创建任务" },

  // SnapShotSettings
  "snapshot.errCheckSetup": {
    en: "Couldn't check capture setup",
    "zh-CN": "无法检查截图捕获配置",
  },
  "snapshot.soundOff": { en: "Off", "zh-CN": "关闭" },
  "snapshot.soundWhooshDefault": { en: "Whoosh (Default)", "zh-CN": "轻拂声（默认）" },
  "snapshot.soundWhoosh": { en: "Whoosh", "zh-CN": "轻拂声" },
  "snapshot.defaultTag": { en: "(Default)", "zh-CN": "（默认）" },
  "snapshot.soundClick": { en: "Click", "zh-CN": "快门声" },
  "snapshot.errShortcutPerms": {
    en: "Couldn't open shortcut permissions",
    "zh-CN": "无法打开快捷键权限设置",
  },
  "snapshot.errCompleteSetup": {
    en: "Couldn't complete capture setup",
    "zh-CN": "无法完成截图捕获配置",
  },
  "snapshot.errSaveSettings": {
    en: "Couldn't save capture settings",
    "zh-CN": "无法保存截图捕获设置",
  },
  "snapshot.errAllowAppText": {
    en: "Couldn't allow app text capture",
    "zh-CN": "无法启用应用文本捕获权限",
  },
  "snapshot.errCheckShortcut": {
    en: "Could not check this shortcut.",
    "zh-CN": "无法检查此快捷键。",
  },
  "snapshot.shortcutRecording": {
    en: "Press your shortcut. Esc cancels.",
    "zh-CN": "请按下快捷键，按 Esc 取消。",
  },
  "snapshot.shortcutConflict": {
    en: 'AgentRouter already uses this for "{command}".',
    "zh-CN": "AgentRouter 已将此快捷键用于“{command}”。",
  },
  "snapshot.shortcutChecking": { en: "Checking shortcut…", "zh-CN": "正在检查快捷键…" },
  "snapshot.shortcutReady": { en: "Ready to save.", "zh-CN": "可以保存。" },
  "snapshot.shortcutTryExample": {
    en: "Try a shortcut such as Ctrl+Shift+2.",
    "zh-CN": "请尝试类似 Ctrl+Shift+2 的快捷键。",
  },
  "snapshot.errVerifyAccess": {
    en: "Couldn't verify capture access",
    "zh-CN": "无法验证截图捕获权限",
  },
  "snapshot.errCloseSetup": {
    en: "Couldn't close capture setup",
    "zh-CN": "无法关闭截图捕获向导",
  },
  "snapshot.sectionTitle": { en: "SnapShots", "zh-CN": "SnapShots" },
  "snapshot.updatingSettings": {
    en: "Updating capture settings…",
    "zh-CN": "正在更新截图捕获设置…",
  },
  "snapshot.enableAria": { en: "Enable snapshots", "zh-CN": "启用 SnapShot" },
  "snapshot.accessibilityDesc": {
    en: "Include text and controls when the app makes them available.",
    "zh-CN": "在应用支持时一并捕获界面文本与控件信息。",
  },
  "snapshot.accessibilityAria": {
    en: "Include app text in snapshots",
    "zh-CN": "在 SnapShot 中包含应用文本",
  },
  "snapshot.shortcutDescPicker": {
    en: "Choose a window to capture from any app.",
    "zh-CN": "从任意应用中选择一个窗口进行捕获。",
  },
  "snapshot.shortcutDescDirect": {
    en: "Capture the window you're using without switching apps.",
    "zh-CN": "无需切换应用，直接捕获当前正在使用的窗口。",
  },
  "snapshot.changeShortcut": { en: "Change shortcut", "zh-CN": "更改快捷键" },
  "snapshot.saving": { en: "Saving…", "zh-CN": "保存中…" },
  "snapshot.shortcutPermissions": { en: "Shortcut permissions", "zh-CN": "快捷键权限" },
  "snapshot.soundDesc": {
    en: "Choose the sound played when capture starts.",
    "zh-CN": "选择开始捕获时播放的提示音。",
  },
  "snapshot.soundTriggerAria": {
    en: "Snapshot sound: {sound}",
    "zh-CN": "SnapShot 提示音：{sound}",
  },
  "snapshot.playWhooshAria": { en: "Play Whoosh", "zh-CN": "试听轻拂声" },
  "snapshot.playClickAria": { en: "Play Click", "zh-CN": "试听快门声" },
  "snapshot.flashDesc": {
    en: "Show a gentle cue on the captured window.",
    "zh-CN": "在被捕获的窗口上显示柔和的视觉提示。",
  },
  "snapshot.flashAria": { en: "Flash captured window", "zh-CN": "捕获窗口时闪烁提示" },
  "snapshot.animationsDesc": {
    en: "Animate captured windows into your draft.",
    "zh-CN": "以动画效果将捕获的窗口移入草稿中。",
  },
  "snapshot.animationsAria": { en: "Animate snapshots", "zh-CN": "启用 SnapShot 动画" },
} as const satisfies MessageCatalog;
