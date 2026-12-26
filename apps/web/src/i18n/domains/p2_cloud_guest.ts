import type { MessageCatalog } from "../types";

export const p2CloudGuestMessages = {
  "common.back": { en: "Back", "zh-CN": "返回" },
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.continue": { en: "Continue", "zh-CN": "继续" },
  "common.dismiss": { en: "Dismiss", "zh-CN": "忽略" },
  "common.done": { en: "Done", "zh-CN": "完成" },
  "common.retry": { en: "Retry", "zh-CN": "重试" },
  "common.tryAgain": { en: "Try again", "zh-CN": "重试" },

  "sshPrompt.failed": {
    en: "SSH verification prompt failed.",
    "zh-CN": "SSH 验证请求失败。",
  },
  "sshPrompt.expiredMessage": {
    en: "This SSH verification prompt expired. Try connecting again.",
    "zh-CN": "此 SSH 验证请求已过期，请重新尝试连接。",
  },
  "sshPrompt.title": { en: "SSH verification required", "zh-CN": "需要 SSH 验证" },
  "sshPrompt.descriptionPrefix": {
    en: "Enter the password or verification code required by ",
    "zh-CN": "请输入 ",
  },
  "sshPrompt.descriptionSuffix": {
    en: ". AgentRouter passes your response to the local SSH process and keeps it in memory to reuse for this host. AgentRouter does not write it to disk.",
    "zh-CN":
      " 所需的密码或验证码。AgentRouter 会将你的输入传递给本地 SSH 进程，并仅在内存中保留以便复用于该主机，不会写入磁盘。",
  },
  "sshPrompt.expiredBadge": { en: "Expired", "zh-CN": "已过期" },
  "sshPrompt.keyHint": {
    en: "SSH keys may replace a password, but your server can still require a verification code.",
    "zh-CN": "SSH 密钥可以替代密码，但你的服务器仍可能要求输入验证码。",
  },

  "promptLink.couldNotOpenTitle": { en: "Could not open the link", "zh-CN": "无法打开此链接" },
  "promptLanding.openPromptTitle": { en: "Open this prompt", "zh-CN": "打开此提示词" },
  "promptLanding.openPromptDescription": {
    en: "It opens as a draft. Nothing runs until you press Send.",
    "zh-CN": "它将作为草稿打开，在你点击发送前不会执行任何操作。",
  },
  "promptLanding.openThreadTitle": { en: "Open this thread", "zh-CN": "打开此会话" },
  "promptLanding.openThreadDescription": {
    en: "It opens in AgentRouter if you're connected to the machine it runs on.",
    "zh-CN": "如果你已连接到运行该会话的机器，它将在 AgentRouter 中打开。",
  },
  "promptLanding.opensYourThread": {
    en: "Opens one of your threads.",
    "zh-CN": "将打开你的一个会话。",
  },
  "promptLanding.pullRequestDetail": {
    en: "Pull request {owner}/{name}#{number}",
    "zh-CN": "PR {owner}/{name}#{number}",
  },
  "promptLanding.repositoryDetail": {
    en: "Repository {owner}/{name}",
    "zh-CN": "仓库 {owner}/{name}",
  },
  "promptLanding.noProject": { en: "No project", "zh-CN": "无项目" },
  "promptLanding.modelDetail": { en: "Model {model}", "zh-CN": "模型 {model}" },
  "promptLanding.hiddenCharsTitle": {
    en: "This prompt had hidden characters, it may be malicious",
    "zh-CN": "此提示词包含隐藏字符，可能存在恶意内容",
  },
  "promptLanding.hiddenCharsDescriptionOne": {
    en: "AgentRouter removed 1 hidden character. Read the prompt before you send it.",
    "zh-CN": "AgentRouter 已移除 1 个隐藏字符。发送前请仔细检查提示词内容。",
  },
  "promptLanding.hiddenCharsDescriptionMany": {
    en: "AgentRouter removed {count} hidden characters. Read the prompt before you send it.",
    "zh-CN": "AgentRouter 已移除 {count} 个隐藏字符。发送前请仔细检查提示词内容。",
  },
  "promptLanding.openInApp": { en: "Open in app", "zh-CN": "在应用中打开" },
  "promptLanding.openInDesktopApp": { en: "Open in desktop app", "zh-CN": "在桌面应用中打开" },
  "promptLanding.continueHere": { en: "Continue here", "zh-CN": "在此继续" },
  "promptLanding.agentrouterProject": { en: "AgentRouter project", "zh-CN": "AgentRouter 项目" },
  "promptLanding.rememberChoice": { en: "Remember my choice", "zh-CN": "记住我的选择" },

  "newThreadLink.openThreadFailed": {
    en: "AgentRouter could not open a new thread.",
    "zh-CN": "AgentRouter 无法打开新会话。",
  },
  "newThreadLink.providerNotSetup": {
    en: "The link asked for {provider}, which is not set up here, so your default model is used.",
    "zh-CN": "该链接请求使用 {provider}，但此处尚未配置，因此已改用你的默认模型。",
  },
  "newThreadLink.modelNotOffered": {
    en: "The link asked for {model}, which {provider} does not offer here, so its default model is used.",
    "zh-CN": "该链接请求使用 {model}，但 {provider} 在此处未提供该模型，因此已改用其默认模型。",
  },
  "newThreadLink.noScratchMachine": {
    en: "None of your machines can start a thread without a project right now.",
    "zh-CN": "目前没有设备可以在不选择项目的情况下开启会话。",
  },
  "newThreadLink.cannotCloneFromLink": {
    en: "This machine cannot clone from a link. Update AgentRouter on it, or clone the repository from the command palette.",
    "zh-CN": "当前设备无法通过链接克隆仓库。请更新该设备上的 AgentRouter，或通过命令面板克隆仓库。",
  },
  "newThreadLink.cloneFailedTitle": { en: "Clone failed", "zh-CN": "克隆失败" },
  "newThreadLink.genericError": { en: "An error occurred.", "zh-CN": "发生了错误。" },
  "newThreadLink.cloneProjectMissing": {
    en: "The clone started, but its project did not appear.",
    "zh-CN": "克隆已开始，但对应的项目未出现。",
  },
  "newThreadLink.cloningTitle": {
    en: "Cloning {owner}/{name}",
    "zh-CN": "正在克隆 {owner}/{name}",
  },
  "newThreadLink.cloningMessage": {
    en: "Open this link again when the clone finishes.",
    "zh-CN": "请在克隆完成后重新打开此链接。",
  },
  "newThreadLink.openingTitle": { en: "Opening the link...", "zh-CN": "正在打开链接…" },
  "newThreadLink.openedTitle": { en: "This link is open", "zh-CN": "此链接已打开" },
  "newThreadLink.openAgain": { en: "Open it again", "zh-CN": "重新打开" },
  "newThreadLink.missingRepoTitle": {
    en: "You don't have {name}",
    "zh-CN": "你尚未拥有 {name}",
  },
  "newThreadLink.missingRepoDescription": {
    en: "Clone it to work on it here, or start without a project.",
    "zh-CN": "你可以克隆该仓库以在此处开展工作，或在无项目状态下开始。",
  },
  "newThreadLink.cloneRepoButton": { en: "Clone {name}", "zh-CN": "克隆 {name}" },
  "newThreadLink.useWithoutProject": {
    en: "Use without project",
    "zh-CN": "无项目直接开始",
  },
  "newThreadLink.checkoutPrTitle": {
    en: "Check out {owner}/{name}#{number}?",
    "zh-CN": "是否检出 {owner}/{name}#{number}？",
  },
  "newThreadLink.checkoutPrDescription": {
    en: "This puts the pull request's code in a new worktree and runs your project's setup script on it.",
    "zh-CN": "这会将该 PR 的代码检出到新的 Worktree，并运行项目的初始化脚本。",
  },
  "newThreadLink.checkingOut": { en: "Checking out...", "zh-CN": "正在检出…" },
  "newThreadLink.checkOut": { en: "Check out", "zh-CN": "检出" },

  "contentSearch.emptyAria": { en: "Search project contents", "zh-CN": "搜索项目内容" },
  "contentSearch.openFile": { en: "Open file", "zh-CN": "打开文件" },
  "contentSearch.emptyPlaceholder": { en: "Search project contents…", "zh-CN": "搜索项目内容…" },
  "contentSearch.emptyMessage": {
    en: "Open a project to search its files.",
    "zh-CN": "请先打开一个项目以搜索其文件。",
  },
  "contentSearch.ariaInProject": {
    en: "Search file contents in {projectName}",
    "zh-CN": "在 {projectName} 中搜索文件内容",
  },
  "contentSearch.matchCase": { en: "Match case", "zh-CN": "区分大小写" },
  "contentSearch.matchWholeWord": { en: "Match whole word", "zh-CN": "全字匹配" },
  "contentSearch.useRegex": { en: "Use regular expression", "zh-CN": "使用正则表达式" },
  "contentSearch.placeholderInProject": {
    en: "Search in {projectName}",
    "zh-CN": "在 {projectName} 中搜索",
  },
  "contentSearch.searching": { en: "Searching…", "zh-CN": "正在搜索…" },
  "contentSearch.invalidRegex": {
    en: "Invalid regular expression",
    "zh-CN": "无效的正则表达式",
  },
  "contentSearch.resultsSummary": {
    en: "{count} results in {files} files",
    "zh-CN": "在 {files} 个文件中找到 {count} 条结果",
  },
  "contentSearch.checkingAccess": {
    en: "Checking file access…",
    "zh-CN": "正在检查文件访问权限…",
  },
  "contentSearch.noResults": { en: "No results found.", "zh-CN": "未找到匹配结果。" },
  "contentSearch.typeToSearch": {
    en: "Type to search across your project.",
    "zh-CN": "输入关键词以搜索整个项目。",
  },

  "update.thisApp": { en: "This app", "zh-CN": "当前应用" },
  "updateCapsule.restartsIn": { en: "restarts in {seconds}s", "zh-CN": "{seconds} 秒后重启" },
  "updateCapsule.restarting": { en: "restarting", "zh-CN": "正在重启" },
  "updateCapsule.downloading": { en: "downloading", "zh-CN": "正在下载" },
  "updateCapsule.downloadingPercent": {
    en: "downloading {percent}%",
    "zh-CN": "正在下载 {percent}%",
  },
  "updateCapsule.restartsAfterServers": {
    en: "restarts after the servers",
    "zh-CN": "待服务器完成后重启",
  },
  "updateCapsule.later": { en: "Later", "zh-CN": "稍后" },
  "updateCapsule.restartToUpdate": { en: "Restart to update", "zh-CN": "重启以更新" },
  "updateCapsule.statusProviders": { en: "updating providers", "zh-CN": "正在更新 Provider" },
  "updateCapsule.statusWaiting": { en: "waiting", "zh-CN": "等待中" },
  "updateCapsule.statusDownloading": { en: "downloading", "zh-CN": "正在下载" },
  "updateCapsule.statusRestarting": { en: "restarting", "zh-CN": "正在重启" },
  "updateCapsule.statusDone": { en: "done", "zh-CN": "已完成" },
  "updateCapsule.statusFailed": { en: "failed", "zh-CN": "失败" },

  "updateDialog.appServer": { en: "Server", "zh-CN": "服务器" },
  "updateDialog.appDesktop": { en: "Desktop app", "zh-CN": "桌面应用" },
  "updateDialog.confirm": { en: "Update", "zh-CN": "更新" },
  "updateDialog.runningThreadOne": {
    en: "{count} running thread",
    "zh-CN": "{count} 个运行中的会话",
  },
  "updateDialog.runningThreadMany": {
    en: "{count} running threads",
    "zh-CN": "{count} 个运行中的会话",
  },
  "updateDialog.interruptedAllResume": {
    en: "{threads} will be interrupted and can resume after the restart.",
    "zh-CN": "{threads}将被中断，并可在重启后恢复。",
  },
  "updateDialog.interruptedNoneResume": {
    en: "{threads} will be interrupted.",
    "zh-CN": "{threads}将被中断。",
  },
  "updateDialog.interruptedSomeResume": {
    en: "{threads} will be interrupted. {continuing} can resume after the restart.",
    "zh-CN": "{threads}将被中断，其中 {continuing} 个可在重启后恢复。",
  },
  "updateDialog.titleOne": { en: "Update {count} machine?", "zh-CN": "更新 {count} 台设备？" },
  "updateDialog.titleMany": { en: "Update {count} machines?", "zh-CN": "更新 {count} 台设备？" },
  "updateDialog.providerUpdateOne": {
    en: "{count} provider update",
    "zh-CN": "{count} 个 Provider 更新",
  },
  "updateDialog.providerUpdateMany": {
    en: "{count} provider updates",
    "zh-CN": "{count} 个 Provider 更新",
  },
  "updateDialog.columnMachine": { en: "Machine", "zh-CN": "设备" },
  "updateDialog.columnProviders": { en: "Providers", "zh-CN": "Provider" },
  "updateDialog.skipped": { en: "Skipped", "zh-CN": "已跳过" },
  "updateDialog.restartsLast": { en: "restarts last", "zh-CN": "最后重启" },
  "updateDialog.skippedCount": { en: "{count} skipped", "zh-CN": "已跳过 {count} 项" },
  "updateDialog.runningCount": { en: "{count} running", "zh-CN": "{count} 个运行中" },
} as const satisfies MessageCatalog;
