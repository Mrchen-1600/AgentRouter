import type { MessageCatalog } from "../types";

export const p2CloudGuestMessages = {
  "common.back": { en: "Back", "zh-CN": "返回" },
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.continue": { en: "Continue", "zh-CN": "继续" },
  "common.dismiss": { en: "Dismiss", "zh-CN": "忽略" },
  "common.done": { en: "Done", "zh-CN": "完成" },
  "common.retry": { en: "Retry", "zh-CN": "重试" },
  "common.tryAgain": { en: "Try again", "zh-CN": "重试" },

  "mobileClients.statusBadge": { en: "{label}: {status}", "zh-CN": "{label}：{status}" },
  "mobileClients.statusOn": { en: "On", "zh-CN": "开启" },
  "mobileClients.statusOff": { en: "Off", "zh-CN": "关闭" },
  "mobileClients.pushNotifications": { en: "Push notifications", "zh-CN": "推送通知" },
  "mobileClients.liveActivities": { en: "Live Activities", "zh-CN": "实时活动" },
  "mobileClients.loadingAria": { en: "Loading mobile clients", "zh-CN": "正在加载移动客户端" },
  "mobileClients.emptyTitle": { en: "No mobile clients", "zh-CN": "暂无移动客户端" },
  "mobileClients.emptyDescription": {
    en: "Open the mobile client on your phone and sign in to T3 Connect to get push notifications and Live Activities.",
    "zh-CN": "在手机上打开移动客户端并登录 T3 Connect，即可接收推送通知与实时活动。",
  },
  "mobileClients.title": { en: "Mobile clients", "zh-CN": "移动客户端" },
  "mobileClients.description": {
    en: "Mobile devices that get notifications from your environments.",
    "zh-CN": "从你的环境接收通知的移动设备。",
  },
  "mobileClients.loadErrorTitle": {
    en: "Could not load mobile clients",
    "zh-CN": "无法加载移动客户端",
  },

  "removeEnv.t3ConnectSettings": { en: "T3 Connect settings", "zh-CN": "T3 Connect 设置" },
  "removeEnv.title": {
    en: "Remove {label} from this device?",
    "zh-CN": "从当前设备移除 {label}？",
  },
  "removeEnv.description": {
    en: "This forgets its pairing, credentials, and cached threads here.",
    "zh-CN": "这将清除当前设备上的配对信息、凭据和缓存的会话。",
  },
  "removeEnv.registeredPrefix": {
    en: "It stays on your T3 Connect account and keeps its host space. Deregister it in ",
    "zh-CN": "该环境仍保留在你的 T3 Connect 账户中并占用主机名额。请在",
  },
  "removeEnv.registeredSuffix": {
    en: " to free it.",
    "zh-CN": "中注销以释放名额。",
  },
  "removeEnv.unregistered": {
    en: "It's no longer on your T3 Connect account.",
    "zh-CN": "该环境已不在你的 T3 Connect 账户中。",
  },
  "removeEnv.unknownPrefix": {
    en: "This doesn't change your T3 Connect account. To deregister it there, use ",
    "zh-CN": "这不会更改你的 T3 Connect 账户。如需从账户中注销，请前往",
  },
  "removeEnv.unknownSuffix": { en: ".", "zh-CN": "。" },
  "removeEnv.confirm": { en: "Remove from this device", "zh-CN": "从当前设备移除" },

  "t3Chat.upgradeLink": { en: "Upgrade on T3 Chat", "zh-CN": "在 T3 Chat 升级" },
  "t3Chat.planPremier": {
    en: "Premier · up to {limit} tunnels",
    "zh-CN": "Premier · 最多 {limit} 条隧道",
  },
  "t3Chat.planProPrefix": {
    en: "Pro · up to {limit} tunnels. ",
    "zh-CN": "Pro · 最多 {limit} 条隧道。",
  },
  "t3Chat.planProSuffix": {
    en: " to Premier for {premierLimit}.",
    "zh-CN": "至 Premier 即可支持 {premierLimit} 条。",
  },
  "t3Chat.planFreeSuffix": {
    en: " for more tunnels",
    "zh-CN": "以获取更多隧道",
  },
  "t3Chat.description": {
    en: "Link a paid T3 Chat account for more T3 Connect tunnels: up to {pro} with Pro, {premier} with Premier.",
    "zh-CN":
      "关联付费 T3 Chat 账户以获取更多 T3 Connect 隧道：Pro 最多 {pro} 条，Premier 最多 {premier} 条。",
  },
  "t3Chat.loadErrorTitle": {
    en: "Could not load T3 Chat link",
    "zh-CN": "无法加载 T3 Chat 关联状态",
  },
  "t3Chat.unsupported": {
    en: "This T3 Connect server does not support T3 Chat linking.",
    "zh-CN": "当前 T3 Connect 服务器不支持关联 T3 Chat。",
  },
  "t3Chat.notLinked": { en: "Not linked", "zh-CN": "未关联" },
  "t3Chat.confirmOnPrefix": { en: "Confirm on ", "zh-CN": "请在 " },
  "t3Chat.confirmOnSuffix": {
    en: ", then select Refresh.",
    "zh-CN": " 上确认，然后点击刷新。",
  },
  "t3Chat.confirmHint": {
    en: "You confirm the link on t3.chat.",
    "zh-CN": "你需要在 t3.chat 上确认关联。",
  },
  "t3Chat.unlinking": { en: "Unlinking…", "zh-CN": "正在取消关联…" },
  "t3Chat.unlink": { en: "Unlink", "zh-CN": "取消关联" },
  "t3Chat.opening": { en: "Opening…", "zh-CN": "正在打开…" },
  "t3Chat.linkAction": { en: "Link T3 Chat", "zh-CN": "关联 T3 Chat" },

  "sidebarSignIn.signIn": { en: "Sign in to T3 Connect", "zh-CN": "登录 T3 Connect" },

  "t3ConnectProfile.linkDateUnavailable": {
    en: "Link date unavailable",
    "zh-CN": "关联日期不可用",
  },
  "t3ConnectProfile.linkedAt": { en: "Linked {date}", "zh-CN": "关联于 {date}" },
  "t3ConnectProfile.endpointManagedTunnel": { en: "Managed tunnel", "zh-CN": "托管隧道" },
  "t3ConnectProfile.endpointActivityOnly": {
    en: "Activity publishing only",
    "zh-CN": "仅发布活动状态",
  },
  "t3ConnectProfile.deregister": { en: "Deregister", "zh-CN": "注销" },
  "t3ConnectProfile.deregistering": { en: "Deregistering…", "zh-CN": "正在注销…" },
  "t3ConnectProfile.confirmDeregisterAria": {
    en: "Confirm deregistration of {label}",
    "zh-CN": "确认注销 {label}",
  },
  "t3ConnectProfile.deregisterServerTitle": { en: "Deregister server", "zh-CN": "注销服务器" },
  "t3ConnectProfile.deregisterServerLead": {
    en: "“{label}” will be removed from this account.",
    "zh-CN": "“{label}”将从当前账户中移除。",
  },
  "t3ConnectProfile.deregisterServerBody": {
    en: "T3 Connect access will be revoked, any managed tunnel will be removed, and a host space will become available. Local connections on your devices are not changed.",
    "zh-CN":
      "T3 Connect 访问权限将被撤销，所有托管隧道将被移除，同时会释放一个主机名额。你设备上的本地连接不会受影响。",
  },
  "t3ConnectProfile.deregisterSuccessTitle": { en: "Server deregistered", "zh-CN": "服务器已注销" },
  "t3ConnectProfile.deregisterSuccessDescription": {
    en: "T3 Connect access was revoked and a host space is now available.",
    "zh-CN": "T3 Connect 访问权限已撤销，现已释放一个主机名额。",
  },
  "t3ConnectProfile.deregisterFallbackError": {
    en: "Could not deregister the server.",
    "zh-CN": "无法注销该服务器。",
  },
  "t3ConnectProfile.deregisterErrorTitle": {
    en: "Could not deregister server",
    "zh-CN": "无法注销服务器",
  },
  "t3ConnectProfile.copyTraceId": { en: "Copy trace ID", "zh-CN": "复制追踪 ID" },
  "t3ConnectProfile.description": {
    en: "Environments registered to your account. Connections on this device are managed in Settings.",
    "zh-CN": "已注册到你账户的环境。当前设备上的连接可在设置中管理。",
  },
  "t3ConnectProfile.loadErrorTitle": {
    en: "Could not load T3 Connect environments",
    "zh-CN": "无法加载 T3 Connect 环境",
  },
  "t3ConnectProfile.loadingEnvironments": {
    en: "Loading environments…",
    "zh-CN": "正在加载环境…",
  },
  "t3ConnectProfile.emptyTitle": {
    en: "No T3 Connect environments",
    "zh-CN": "暂无 T3 Connect 环境",
  },
  "t3ConnectProfile.emptyDescription": {
    en: "Link an environment from its local Settings to make it available through T3 Connect.",
    "zh-CN": "在环境的本地设置中进行关联，即可通过 T3 Connect 访问它。",
  },

  "cliAuth.invalidContext": { en: "Authorization request", "zh-CN": "授权请求" },
  "cliAuth.invalidTitle": { en: "This connect link is incomplete", "zh-CN": "此连接链接不完整" },
  "cliAuth.invalidDescription": {
    en: "The link is missing its authorization request. Re-run `agentrouter connect` in your terminal and open the freshly printed URL.",
    "zh-CN":
      "该链接缺少授权请求信息。请在终端中重新运行 `agentrouter connect`，并打开新输出的 URL。",
  },
  "cliAuth.browserContext": { en: "Browser authorization", "zh-CN": "浏览器授权" },
  "cliAuth.connectingTitle": { en: "Connecting your terminal", "zh-CN": "正在连接你的终端" },
  "cliAuth.redirectingDescription": {
    en: "Redirecting to authorize T3 Connect for your CLI…",
    "zh-CN": "正在跳转以为你的 CLI 授权 T3 Connect…",
  },
  "cliAuth.signInDescription": {
    en: "Sign in to continue authorizing T3 Connect for your CLI.",
    "zh-CN": "请登录以继续为你的 CLI 授权 T3 Connect。",
  },
  "cliAuth.signInButton": { en: "Sign in", "zh-CN": "登录" },

  "onboarding.enabledTitle": { en: "T3 Connect enabled", "zh-CN": "已启用 T3 Connect" },
  "onboarding.enabledExposeDescription": {
    en: "This environment is available to your other devices through T3 Connect.",
    "zh-CN": "现在你可以通过 T3 Connect 在其他设备上访问此环境。",
  },
  "onboarding.enabledPublishDescription": {
    en: "This environment publishes agent activity to your mobile clients.",
    "zh-CN": "此环境会将智能体活动发布到你的移动客户端。",
  },
  "onboarding.title": { en: "Set up T3 Connect", "zh-CN": "配置 T3 Connect" },
  "onboarding.description": {
    en: "Mesh your devices together. Publish this environment and connect the rest, all in one place.",
    "zh-CN": "将你的设备互联起来。在此一站式发布当前环境并连接其他设备。",
  },
  "onboarding.stepPublish": { en: "Publish", "zh-CN": "发布" },
  "onboarding.stepDevices": { en: "Connect devices", "zh-CN": "连接设备" },
  "onboarding.dontShowAgain": { en: "Don't show this again", "zh-CN": "不再显示" },
  "onboarding.notNow": { en: "Not now", "zh-CN": "暂不" },
  "onboarding.enabling": { en: "Enabling…", "zh-CN": "正在启用…" },
  "onboarding.publishEnvironmentTitle": {
    en: "Publish this environment",
    "zh-CN": "发布此环境",
  },
  "onboarding.publishEnvironmentDescription": {
    en: "Make this environment available to your other devices through T3 Connect.",
    "zh-CN": "允许你的其他设备通过 T3 Connect 访问此环境。",
  },
  "onboarding.publishActivityTitle": {
    en: "Publish agent activity",
    "zh-CN": "发布智能体活动",
  },
  "onboarding.publishActivityDescription": {
    en: "Send activity from this environment to your mobile clients for push notifications and Live Activities.",
    "zh-CN": "将此环境的活动发送到你的移动客户端，以支持推送通知与实时活动。",
  },
  "onboarding.noOtherEnvironments": {
    en: "No other environments are published to your account yet. Publish one from another device and it will show up here.",
    "zh-CN": "你的账户尚未发布其他环境。在其他设备上发布环境后，它会显示在这里。",
  },

  "relayInstall.stepChecking": {
    en: "Checking current installation",
    "zh-CN": "正在检查当前安装",
  },
  "relayInstall.stepWaitingForLock": {
    en: "Waiting for installer",
    "zh-CN": "正在等待安装程序",
  },
  "relayInstall.stepDownloading": {
    en: "Downloading relay client",
    "zh-CN": "正在下载中继客户端",
  },
  "relayInstall.stepVerifying": { en: "Verifying download", "zh-CN": "正在校验下载文件" },
  "relayInstall.stepInstalling": {
    en: "Installing relay client",
    "zh-CN": "正在安装中继客户端",
  },
  "relayInstall.stepValidating": {
    en: "Validating executable",
    "zh-CN": "正在验证可执行文件",
  },
  "relayInstall.stepActivating": { en: "Activating installation", "zh-CN": "正在激活安装" },
  "relayInstall.titleInstalling": {
    en: "Installing relay client",
    "zh-CN": "正在安装中继客户端",
  },
  "relayInstall.titleConfirm": { en: "Install relay client?", "zh-CN": "是否安装中继客户端？" },
  "relayInstall.descriptionInstalling": {
    en: "AgentRouter is preparing this environment for secure access through T3 Connect.",
    "zh-CN": "AgentRouter 正在为此环境准备通过 T3 Connect 进行安全访问。",
  },
  "relayInstall.descriptionConfirm": {
    en: "AgentRouter needs the relay client to make this environment available through T3 Connect.",
    "zh-CN": "AgentRouter 需要安装中继客户端，才能通过 T3 Connect 访问此环境。",
  },
  "relayInstall.stepProgress": { en: "{current} of {total}", "zh-CN": "第 {current} / {total} 步" },
  "relayInstall.progressAria": {
    en: "Relay client installation progress",
    "zh-CN": "中继客户端安装进度",
  },
  "relayInstall.keepOpenHint": {
    en: "Keep AgentRouter open while the relay client is installed.",
    "zh-CN": "安装中继客户端期间请保持 AgentRouter 处于打开状态。",
  },
  "relayInstall.managedClientTitle": { en: "Managed relay client", "zh-CN": "托管中继客户端" },
  "relayInstall.managedClientDescription": {
    en: "AgentRouter will download and install version {version} locally.",
    "zh-CN": "AgentRouter 将在本地下载并安装 {version} 版本。",
  },
  "relayInstall.downloadAndInstall": { en: "Download and install", "zh-CN": "下载并安装" },

  "tunnelUsage.upgradeLink": {
    en: "Link T3 Chat Pro for up to {pro} tunnels, or Premier for up to {premier}.",
    "zh-CN": "关联 T3 Chat Pro 最多可使用 {pro} 条隧道，关联 Premier 最多可使用 {premier} 条。",
  },
  "tunnelUsage.upgradePro": {
    en: "Upgrade to T3 Chat Pro for up to {pro} tunnels, or Premier for up to {premier}.",
    "zh-CN": "升级至 T3 Chat Pro 最多可使用 {pro} 条隧道，升级至 Premier 最多可使用 {premier} 条。",
  },
  "tunnelUsage.upgradePremier": {
    en: "Upgrade to T3 Chat Premier for up to {premier} tunnels.",
    "zh-CN": "升级至 T3 Chat Premier 最多可使用 {premier} 条隧道。",
  },
  "tunnelUsage.inUse": {
    en: "{used} of {limit} tunnels in use",
    "zh-CN": "已使用 {used} / {limit} 条隧道",
  },
  "tunnelUsage.meterAria": {
    en: "T3 Connect tunnels in use",
    "zh-CN": "T3 Connect 隧道使用情况",
  },
  "tunnelUsage.manageTunnels": { en: "Manage tunnels", "zh-CN": "管理隧道" },
  "tunnelUsage.limitTitle": {
    en: "You're out of tunnels (they cost us money).",
    "zh-CN": "你的隧道配额已用完（隧道会产生运营成本）。",
  },
  "tunnelUsage.limitLink": {
    en: "Switch to Tailscale or get more tunnels by linking your T3 Chat sub (sorry!)",
    "zh-CN": "请切换至 Tailscale，或关联你的 T3 Chat 订阅以获取更多隧道（抱歉！）。",
  },
  "tunnelUsage.limitUpgrade": {
    en: "Switch to Tailscale or get more tunnels by upgrading your T3 Chat sub (sorry!)",
    "zh-CN": "请切换至 Tailscale，或升级你的 T3 Chat 订阅以获取更多隧道（抱歉！）。",
  },
  "tunnelUsage.limitDeregister": {
    en: "Switch to Tailscale or deregister an environment you no longer use (sorry!)",
    "zh-CN": "请切换至 Tailscale，或注销一个不再使用的环境（抱歉！）。",
  },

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

  "guest.loadEarlierFailed": {
    en: "Could not load earlier turns. Try again.",
    "zh-CN": "无法加载更早的轮次，请重试。",
  },
  "guest.serverUnreachable": {
    en: "Could not reach the server.",
    "zh-CN": "无法连接到服务器。",
  },
  "guest.somethingWentWrong": {
    en: "Something went wrong. Try again.",
    "zh-CN": "出错了，请重试。",
  },
  "guest.statusPending": { en: "Waiting for approval", "zh-CN": "等待审批" },
  "guest.statusSent": { en: "Sent", "zh-CN": "已发送" },
  "guest.statusDismissed": { en: "Not sent", "zh-CN": "未发送" },
  "guest.connecting": { en: "Connecting...", "zh-CN": "正在连接…" },
  "guest.invalidLinkTitle": {
    en: "This link has ended or is not valid",
    "zh-CN": "此链接已失效或无效",
  },
  "guest.invalidLinkDetail": {
    en: "Ask the owner for a new link. Each link works in one browser.",
    "zh-CN": "请向所有者索取新链接。每个链接仅限在一个浏览器中使用。",
  },
  "guest.endedTitle": { en: "This link has ended", "zh-CN": "此链接已结束" },
  "guest.endedDetail": {
    en: "The owner stopped sharing this thread.",
    "zh-CN": "所有者已停止共享此会话。",
  },
  "guest.joinTitle": { en: "Join a shared thread", "zh-CN": "加入共享会话" },
  "guest.yourName": { en: "Your name", "zh-CN": "你的名字" },
  "guest.joinButton": { en: "Join", "zh-CN": "加入" },
  "guest.joinHint": {
    en: "The owner sees your name and approves each message before the agent gets it.",
    "zh-CN": "所有者会看到你的名字，并在每条消息发送给智能体前进行审批。",
  },
  "guest.you": { en: "You", "zh-CN": "你" },
  "guest.modelAria": { en: "Model: {model}", "zh-CN": "模型：{model}" },
  "guest.attachedFilesAria": { en: "Attached files", "zh-CN": "已附加的文件" },
  "guest.removeFileAria": { en: "Remove {name}", "zh-CN": "移除 {name}" },
  "guest.messagePlaceholder": { en: "Message", "zh-CN": "输入消息" },
  "guest.filesToAttachAria": { en: "Files to attach", "zh-CN": "要附加的文件" },
  "guest.attachFilesAria": { en: "Attach files", "zh-CN": "附加文件" },
  "guest.approvalNotice": {
    en: "The owner approves each message",
    "zh-CN": "每条消息均需所有者审批",
  },
  "guest.sendAria": { en: "Send", "zh-CN": "发送" },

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
