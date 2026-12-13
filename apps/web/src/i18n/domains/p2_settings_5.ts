import type { MessageCatalog } from "../types";

export const p2Settings5Messages = {
  "acpRegistry.prepareFailed": {
    en: "The ACP could not be prepared.",
    "zh-CN": "无法准备该 ACP。",
  },
  "acpRegistry.heading": {
    en: "Choose an agent",
    "zh-CN": "选择 Agent",
  },
  "acpRegistry.searchAriaLabel": {
    en: "Search ACP Registry",
    "zh-CN": "搜索 ACP 注册表",
  },
  "acpRegistry.searchPlaceholder": {
    en: "Search agents…",
    "zh-CN": "搜索 Agent…",
  },
  "acpRegistry.enterManually": {
    en: "Enter manually",
    "zh-CN": "手动输入",
  },
  "acpRegistry.localCommand": {
    en: "Local ACP command",
    "zh-CN": "本地 ACP 命令",
  },
  "acpRegistry.statusSearching": {
    en: "Searching the ACP Registry.",
    "zh-CN": "正在搜索 ACP 注册表。",
  },
  "acpRegistry.statusRefreshing": {
    en: "Refreshing ACP Registry results.",
    "zh-CN": "正在刷新 ACP 注册表结果。",
  },
  "acpRegistry.statusFoundOne": {
    en: "{count} compatible agent found.",
    "zh-CN": "找到 {count} 个兼容的 Agent。",
  },
  "acpRegistry.statusFoundMany": {
    en: "{count} compatible agents found.",
    "zh-CN": "找到 {count} 个兼容的 Agent。",
  },
  "acpRegistry.searchingRegistry": {
    en: "Searching the registry...",
    "zh-CN": "正在搜索注册表...",
  },
  "acpRegistry.emptyTitle": {
    en: "No compatible agents found",
    "zh-CN": "未找到兼容的 Agent",
  },
  "acpRegistry.emptyDescription": {
    en: "Try a broader search.",
    "zh-CN": "请尝试更宽泛的搜索条件。",
  },
  "acpRegistry.downloading": {
    en: "Downloading",
    "zh-CN": "正在下载",
  },
  "acpRegistry.preparing": {
    en: "Preparing",
    "zh-CN": "正在准备",
  },
  "acpRegistry.aboutAgent": {
    en: "About {name}",
    "zh-CN": "关于 {name}",
  },
  "acpRegistry.ariaAlreadyAdded": {
    en: "Already added {name}",
    "zh-CN": "已添加 {name}",
  },
  "acpRegistry.ariaPreparing": {
    en: "{action} {name}",
    "zh-CN": "{action} {name}",
  },
  "acpRegistry.ariaAdd": {
    en: "Add {name}",
    "zh-CN": "添加 {name}",
  },
  "acpRegistry.added": {
    en: "Added",
    "zh-CN": "已添加",
  },
  "acpRegistry.add": {
    en: "Add",
    "zh-CN": "添加",
  },
  "authorizedClients.scopeCountOne": {
    en: "{count} scope",
    "zh-CN": "{count} 项权限",
  },
  "authorizedClients.scopeCountMany": {
    en: "{count} scopes",
    "zh-CN": "{count} 项权限",
  },
  "authorizedClients.showScopesAria": {
    en: "{label}: show {scopeCount}",
    "zh-CN": "{label}：查看 {scopeCount}",
  },
  "authorizedClients.grantedScopes": {
    en: "Granted scopes",
    "zh-CN": "已授予权限",
  },
  "authorizedClients.toastHostedLinkCopiedTitle": {
    en: "Hosted app link copied",
    "zh-CN": "已复制托管应用链接",
  },
  "authorizedClients.toastPairingUrlCopiedTitle": {
    en: "Pairing URL copied",
    "zh-CN": "已复制配对 URL",
  },
  "authorizedClients.toastPairingCodeCopiedTitle": {
    en: "Pairing code copied",
    "zh-CN": "已复制配对码",
  },
  "authorizedClients.toastHostedLinkCopiedDesc": {
    en: "Open it in the browser on the device you want to connect.",
    "zh-CN": "请在要连接的设备浏览器中打开。",
  },
  "authorizedClients.toastPairingUrlCopiedDesc": {
    en: "Open it in the client you want to pair to this environment.",
    "zh-CN": "请在要配到此环境的客户端中打开。",
  },
  "authorizedClients.toastPairingCodeCopiedDesc": {
    en: "Paste it into another client to finish pairing.",
    "zh-CN": "粘贴到另一个客户端即可完成配对。",
  },
  "authorizedClients.toastCopyHostedLinkFailedTitle": {
    en: "Could not copy hosted app link",
    "zh-CN": "无法复制托管应用链接",
  },
  "authorizedClients.toastCopyPairingUrlFailedTitle": {
    en: "Could not copy pairing URL",
    "zh-CN": "无法复制配对 URL",
  },
  "authorizedClients.toastCopyPairingCodeFailedTitle": {
    en: "Could not copy pairing code",
    "zh-CN": "无法复制配对码",
  },
  "authorizedClients.toastClipboardUnavailableTitle": {
    en: "Clipboard copy unavailable",
    "zh-CN": "无法使用剪贴板复制",
  },
  "authorizedClients.toastClipboardUnavailableDesc": {
    en: "Showing the full value instead.",
    "zh-CN": "已改为显示完整内容。",
  },
  "authorizedClients.pairingLink": {
    en: "Pairing link",
    "zh-CN": "配对链接",
  },
  "authorizedClients.linkCreatedAt": {
    en: "Link created at {timestamp}",
    "zh-CN": "链接创建于 {timestamp}",
  },
  "authorizedClients.pairingLinkScopes": {
    en: "Pairing link scopes",
    "zh-CN": "配对链接权限",
  },
  "authorizedClients.createNewLinkHint": {
    en: "Create a new link to share from this client.",
    "zh-CN": "请创建新链接以便从此客户端分享。",
  },
  "authorizedClients.copyTokenHint": {
    en: "Copy the token and pair from another client using this backend's reachable host.",
    "zh-CN": "复制令牌，并在另一个客户端中使用此后端的可访问主机地址进行配对。",
  },
  "authorizedClients.share": {
    en: "Share",
    "zh-CN": "分享",
  },
  "authorizedClients.copyCode": {
    en: "Copy code",
    "zh-CN": "复制配对码",
  },
  "authorizedClients.showLink": {
    en: "Show link",
    "zh-CN": "显示链接",
  },
  "authorizedClients.showCode": {
    en: "Show code",
    "zh-CN": "显示配对码",
  },
  "authorizedClients.hostedAppPairingLink": {
    en: "Hosted app pairing link",
    "zh-CN": "托管应用配对链接",
  },
  "authorizedClients.pairingCode": {
    en: "Pairing code",
    "zh-CN": "配对码",
  },
  "authorizedClients.revealHostedLinkDesc": {
    en: "Clipboard copy is unavailable here. Open or manually copy this hosted app link on the device you want to connect.",
    "zh-CN": "当前环境不支持剪贴板复制。请在要连接的设备上打开或手动复制此托管应用链接。",
  },
  "authorizedClients.revealPairingUrlDesc": {
    en: "Clipboard copy is unavailable here. Open or manually copy this full pairing URL on the device you want to connect.",
    "zh-CN": "当前环境不支持剪贴板复制。请在要连接的设备上打开或手动复制此完整配对 URL。",
  },
  "authorizedClients.revealPairingCodeDesc": {
    en: "Clipboard copy is unavailable here. Manually copy this code into another client.",
    "zh-CN": "当前环境不支持剪贴板复制。请手动将此配对码复制到另一个客户端。",
  },
  "authorizedClients.qrTitle": {
    en: "Pairing link. Scan to open on another device",
    "zh-CN": "配对链接。扫码以在其他设备上打开",
  },
  "authorizedClients.done": {
    en: "Done",
    "zh-CN": "完成",
  },
  "authorizedClients.revoking": {
    en: "Revoking…",
    "zh-CN": "正在撤销…",
  },
  "authorizedClients.revoke": {
    en: "Revoke",
    "zh-CN": "撤销",
  },
  "authorizedClients.qrEndpointAriaLabel": {
    en: "Endpoint the pairing QR code and URL use",
    "zh-CN": "配对二维码与 URL 使用的端点",
  },
  "authorizedClients.reachMachineVia": {
    en: "Reach this machine via",
    "zh-CN": "通过以下方式访问此设备",
  },
  "authorizedClients.copyLink": {
    en: "Copy link",
    "zh-CN": "复制链接",
  },
  "authorizedClients.copyCodeOnly": {
    en: "Copy code only",
    "zh-CN": "仅复制配对码",
  },
  "authorizedClients.noQrForEndpoint": {
    en: "No QR for this endpoint. Another device scanning a loopback link would dial itself; copy the URL for use on this machine instead.",
    "zh-CN": "此端点不提供二维码。其他设备扫描回环地址会连接到自身；如需在本机使用，请复制 URL。",
  },
  "authorizedClients.connectedFor": {
    en: "Connected for {duration}",
    "zh-CN": "已连接 {duration}",
  },
  "authorizedClients.connected": {
    en: "Connected",
    "zh-CN": "已连接",
  },
  "authorizedClients.lastConnectedAt": {
    en: "Last connected at {timestamp}",
    "zh-CN": "上次连接于 {timestamp}",
  },
  "authorizedClients.notConnectedYet": {
    en: "Not connected yet.",
    "zh-CN": "尚未连接。",
  },
  "authorizedClients.thisDevice": {
    en: "This device",
    "zh-CN": "此设备",
  },
  "authorizedClients.clientScopes": {
    en: "Client scopes",
    "zh-CN": "客户端权限",
  },
  "authorizedClients.createPairingUrlFailedFallback": {
    en: "Failed to create pairing URL.",
    "zh-CN": "创建配对 URL 失败。",
  },
  "authorizedClients.createPairingUrlFailedTitle": {
    en: "Could not create pairing URL",
    "zh-CN": "无法创建配对 URL",
  },
  "authorizedClients.revokeOthers": {
    en: "Revoke others",
    "zh-CN": "撤销其他设备",
  },
  "authorizedClients.createLink": {
    en: "Create link",
    "zh-CN": "创建链接",
  },
  "authorizedClients.createPairingLinkTitle": {
    en: "Create pairing link",
    "zh-CN": "创建配对链接",
  },
  "authorizedClients.createPairingLinkDesc": {
    en: "Generate a one-time link that another device can use to pair with this backend as an authorized client.",
    "zh-CN": "生成一个一次性链接，供其他设备作为已授权客户端与此后端配对。",
  },
  "authorizedClients.clientLabelOptional": {
    en: "Client label (optional)",
    "zh-CN": "客户端名称（可选）",
  },
  "authorizedClients.clientLabelPlaceholder": {
    en: "e.g. Living room iPad",
    "zh-CN": "例如：客厅的 iPad",
  },
  "authorizedClients.permissions": {
    en: "Permissions",
    "zh-CN": "权限",
  },
  "authorizedClients.permissionsDesc": {
    en: "Limit what the paired client can do.",
    "zh-CN": "限制已配对客户端可执行的操作。",
  },
  "authorizedClients.readOnly": {
    en: "Read only",
    "zh-CN": "只读",
  },
  "authorizedClients.standard": {
    en: "Standard",
    "zh-CN": "标准",
  },
  "authorizedClients.selectAtLeastOnePermission": {
    en: "Select at least one permission.",
    "zh-CN": "请至少选择一项权限。",
  },
  "authorizedClients.accessWriteWarning": {
    en: "This client can create or revoke access for other devices.",
    "zh-CN": "此客户端可以为其他设备创建或撤销访问权限。",
  },
  "authorizedClients.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "authorizedClients.creating": {
    en: "Creating…",
    "zh-CN": "正在创建…",
  },
  "authorizedClients.emptyList": {
    en: "No pairing links or client sessions.",
    "zh-CN": "暂无配对链接或客户端会话。",
  },
  "authorizedClients.setupRequired": {
    en: "Setup required",
    "zh-CN": "需要配置",
  },
  "authorizedClients.default": {
    en: "Default",
    "zh-CN": "默认",
  },
  "authorizedClients.restarting": {
    en: "Restarting…",
    "zh-CN": "正在重启…",
  },
  "authorizedClients.setup": {
    en: "Setup",
    "zh-CN": "配置",
  },
  "authorizedClients.disable": {
    en: "Disable",
    "zh-CN": "禁用",
  },
  "authorizedClients.setAsDefault": {
    en: "Set as default",
    "zh-CN": "设为默认",
  },
  "authorizedClients.hide": {
    en: "Hide",
    "zh-CN": "收起",
  },
  "authorizedClients.reachableAt": {
    en: "Reachable at",
    "zh-CN": "访问地址",
  },
  "browserImport.targetProfileUnavailable": {
    en: "That profile is no longer available. Choose where to import these cookies.",
    "zh-CN": "该配置文件已不可用，请重新选择要导入这些 Cookie 的目标。",
  },
  "browserImport.quitTitle": {
    en: "Quit {sourceName} to import",
    "zh-CN": "退出 {sourceName} 以导入",
  },
  "browserImport.quitDescription": {
    en: "{sourceName} is open, so its cookies can’t be read yet. Quit it, then continue.",
    "zh-CN": "{sourceName} 正在运行，暂时无法读取其 Cookie。请先退出后再继续。",
  },
  "browserImport.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "browserImport.quitConfirm": {
    en: "I’ve quit it",
    "zh-CN": "我已退出",
  },
  "browserImport.noCookies": {
    en: "no cookies",
    "zh-CN": "无 Cookie",
  },
  "browserImport.cookieCountOne": {
    en: "{count} cookie",
    "zh-CN": "{count} 个 Cookie",
  },
  "browserImport.cookieCountMany": {
    en: "{count} cookies",
    "zh-CN": "{count} 个 Cookie",
  },
  "browserImport.openSystemSettingsError": {
    en: "Could not open System Settings. Try Allow again.",
    "zh-CN": "无法打开系统设置。请再次点击允许重试。",
  },
  "browserImport.fullDiskAccessTitle": {
    en: "Let AgentRouter read {sourceName}’s cookies",
    "zh-CN": "允许 AgentRouter 读取 {sourceName} 的 Cookie",
  },
  "browserImport.fullDiskAccessDesc": {
    en: "To import cookies from {sourceName}, AgentRouter needs Full Disk Access. Turn it on in System Settings, then come back to finish the import. You can revoke it again once the import is done.",
    "zh-CN":
      "要从 {sourceName} 导入 Cookie，AgentRouter 需要完全磁盘访问权限。请在系统设置中开启，然后返回完成导入。导入完成后可随时撤销该权限。",
  },
  "browserImport.fullDiskAccessLabel": {
    en: "Full Disk Access",
    "zh-CN": "完全磁盘访问权限",
  },
  "browserImport.fullDiskAccessItemDesc": {
    en: "Read {sourceName}'s cookies for this import.",
    "zh-CN": "读取 {sourceName} 的 Cookie 用于本次导入。",
  },
  "browserImport.fullDiskAccessStillRequired": {
    en: "Access is still required. Quit and reopen AgentRouter if you just allowed it, then retry the import.",
    "zh-CN": "仍需授予权限。如果刚刚开启了权限，请退出并重新打开 AgentRouter 后重试导入。",
  },
  "browserImport.fullDiskAccessRetryHint": {
    en: "If access doesn't update after you allow it, quit and reopen AgentRouter, then retry the import.",
    "zh-CN": "如果开启权限后状态未更新，请退出并重新打开 AgentRouter 后重试导入。",
  },
  "browserImport.continue": {
    en: "Continue",
    "zh-CN": "继续",
  },
  "browserImport.profileLimitReached": {
    en: "You've reached the profile limit. Choose an existing profile to import into.",
    "zh-CN": "配置文件数量已达上限。请选择一个现有配置文件进行导入。",
  },
  "browserImport.configureTitle": {
    en: "Import from {sourceName}",
    "zh-CN": "从 {sourceName} 导入",
  },
  "browserImport.configureDesc": {
    en: "Choose which cookies to import for {environmentName}.",
    "zh-CN": "选择要导入到 {environmentName} 的 Cookie。",
  },
  "browserImport.from": {
    en: "From",
    "zh-CN": "来源",
  },
  "browserImport.into": {
    en: "Into",
    "zh-CN": "导入到",
  },
  "browserImport.newProfile": {
    en: "New profile",
    "zh-CN": "新建配置文件",
  },
  "browserImport.newProfileSubtitle": {
    en: "Created for these cookies",
    "zh-CN": "为这些 Cookie 创建",
  },
  "browserImport.existingProfileSubtitle": {
    en: "Existing profile",
    "zh-CN": "现有配置文件",
  },
  "browserImport.import": {
    en: "Import",
    "zh-CN": "导入",
  },
  "browserImport.importingTitle": {
    en: "Importing cookies",
    "zh-CN": "正在导入 Cookie",
  },
  "browserImport.importingDesc": {
    en: "This may take a moment.",
    "zh-CN": "这可能需要一点时间。",
  },
  "browserImport.importingStatus": {
    en: "Importing…",
    "zh-CN": "正在导入…",
  },
  "browserImport.checkingTitle": {
    en: "Checking {sourceName}",
    "zh-CN": "正在检查 {sourceName}",
  },
  "browserImport.checkingFullDiskAccessDesc": {
    en: "Checking Full Disk Access.",
    "zh-CN": "正在检查完全磁盘访问权限。",
  },
  "browserImport.checkingBrowserDesc": {
    en: "Checking whether the browser has closed.",
    "zh-CN": "正在检查浏览器是否已关闭。",
  },
  "browserImport.checkingAccessStatus": {
    en: "Checking access…",
    "zh-CN": "正在检查权限…",
  },
  "browserImport.checkingStatus": {
    en: "Checking…",
    "zh-CN": "正在检查…",
  },
  "browserImport.doneImportedTitle": {
    en: "Imported {count}",
    "zh-CN": "已导入 {count}",
  },
  "browserImport.doneSkippedTitle": {
    en: "Skipped {count}",
    "zh-CN": "已跳过 {count}",
  },
  "browserImport.doneNoCookiesTitle": {
    en: "No cookies found",
    "zh-CN": "未找到 Cookie",
  },
  "browserImport.doneImportedDesc": {
    en: "Added to {targetName} for {environmentName}.",
    "zh-CN": "已添加到 {environmentName} 的 {targetName}。",
  },
  "browserImport.doneImportedWithSkippedDesc": {
    en: "Added to {targetName} for {environmentName}. {skippedCount} skipped.",
    "zh-CN": "已添加到 {environmentName} 的 {targetName}，已跳过 {skippedCount}。",
  },
  "browserImport.doneSkippedDesc": {
    en: "No cookies were imported for {environmentName}.",
    "zh-CN": "未向 {environmentName} 导入任何 Cookie。",
  },
  "browserImport.doneNoCookiesDesc": {
    en: "There were no cookies to import for {environmentName}.",
    "zh-CN": "没有可导入到 {environmentName} 的 Cookie。",
  },
  "browserImport.skippedHeading": {
    en: "Skipped",
    "zh-CN": "已跳过",
  },
  "browserImport.done": {
    en: "Done",
    "zh-CN": "完成",
  },
  "browserImport.blockedTitle": {
    en: "Couldn’t import from {sourceName}",
    "zh-CN": "无法从 {sourceName} 导入",
  },
  "browserImport.close": {
    en: "Close",
    "zh-CN": "关闭",
  },
  "browserImport.tryAgain": {
    en: "Try again",
    "zh-CN": "重试",
  },
  "databaseStorage.sectionTitle": {
    en: "Database",
    "zh-CN": "数据库",
  },
  "databaseStorage.reclaimRowTitle": {
    en: "Reclaim freed database space",
    "zh-CN": "回收已释放的数据库空间",
  },
  "databaseStorage.reclaimRowDescAuto": {
    en: "These databases still hold space freed by history cleanup.",
    "zh-CN": "这些数据库仍占用着历史记录清理后释放的空间。",
  },
  "databaseStorage.reclaimRowDescManual": {
    en: "These databases still hold space freed by history cleanup. Run the command on each machine to reclaim it. It restarts the background service. Quit the desktop app first if it hosts the environment.",
    "zh-CN":
      "这些数据库仍占用着历史记录清理后释放的空间。请在对应设备上运行以下命令以回收空间，该操作会重启后台服务。如果由桌面应用托管该环境，请先退出桌面应用。",
  },
  "databaseStorage.dismiss": {
    en: "Dismiss",
    "zh-CN": "忽略",
  },
  "databaseStorage.amountOnEnvironment": {
    en: "{amount} on {label}",
    "zh-CN": "{label} 上有 {amount}",
  },
  "databaseStorage.copyCommand": {
    en: "Copy command",
    "zh-CN": "复制命令",
  },
  "databaseStorage.reclaimingToastTitle": {
    en: "Reclaiming {amount} on {label}",
    "zh-CN": "正在回收 {label} 上的 {amount} 空间",
  },
  "databaseStorage.reclaimingToastDesc": {
    en: "AgentRouter there restarts and is back in about {minutes} min.",
    "zh-CN": "该设备上的 AgentRouter 将重启，预计约 {minutes} 分钟后恢复。",
  },
  "databaseStorage.reclaimFailedToastTitle": {
    en: "Could not reclaim space on {label}",
    "zh-CN": "无法回收 {label} 上的空间",
  },
  "databaseStorage.errorFallback": {
    en: "An error occurred.",
    "zh-CN": "发生错误。",
  },
  "databaseStorage.reclaimRowItemDesc": {
    en: "Restarts AgentRouter there. It is offline for about {minutes} min.",
    "zh-CN": "将重启该设备上的 AgentRouter，离线时间约 {minutes} 分钟。",
  },
  "databaseStorage.lastAttemptFailed": {
    en: "The last attempt failed: {reason}",
    "zh-CN": "上次尝试失败：{reason}",
  },
  "databaseStorage.restarting": {
    en: "Restarting…",
    "zh-CN": "正在重启…",
  },
  "databaseStorage.reclaim": {
    en: "Reclaim",
    "zh-CN": "回收",
  },
  "databaseStorage.confirmTitle": {
    en: "Reclaim {amount} on {label}?",
    "zh-CN": "确认回收 {label} 上的 {amount} 空间？",
  },
  "databaseStorage.confirmDesc": {
    en: "AgentRouter on {label} stops, rebuilds its database, and starts again. It is offline for about {minutes} min. Running agents stop when it restarts.",
    "zh-CN":
      "{label} 上的 AgentRouter 将停止服务、重建数据库并重新启动，离线时间约 {minutes} 分钟。重启期间正在运行的 Agent 会停止。",
  },
  "databaseStorage.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "databaseStorage.confirmAction": {
    en: "Restart and reclaim",
    "zh-CN": "重启并回收",
  },
  "keybindings.searchPlaceholder": {
    en: "Search keybindings",
    "zh-CN": "搜索快捷键",
  },
  "keybindings.unknownConditionOne": {
    en: "Unknown condition: {identifier}",
    "zh-CN": "未知条件：{identifier}",
  },
  "keybindings.unknownConditionMany": {
    en: "Unknown conditions: {identifiers}",
    "zh-CN": "未知条件：{identifiers}",
  },
  "keybindings.unknownConditionTooltip": {
    en: "AgentRouter does not recognize this condition yet. It can still be saved, but it may not match unless the runtime provides it.",
    "zh-CN": "AgentRouter 暂未识别此条件。仍可保存，但除非运行时提供该变量，否则可能不会生效。",
  },
  "keybindings.conflictOne": {
    en: "Conflicts with {label}.",
    "zh-CN": "与 {label} 冲突。",
  },
  "keybindings.conflictMany": {
    en: "Conflicts with {labels}.",
    "zh-CN": "与 {labels} 冲突。",
  },
  "keybindings.conflictManyMore": {
    en: "Conflicts with {labels}, and more.",
    "zh-CN": "与 {labels} 等冲突。",
  },
  "keybindings.conflictTooltip": {
    en: "{description} The most recent matching binding wins when both conditions can apply.",
    "zh-CN": "{description}当两个条件同时满足时，以最近匹配的绑定为准。",
  },
  "keybindings.conditionPlaceholder": {
    en: "Condition",
    "zh-CN": "条件",
  },
  "keybindings.negateConditionAria": {
    en: "Negate {identifier}",
    "zh-CN": "对 {identifier} 取反",
  },
  "keybindings.not": {
    en: "Not",
    "zh-CN": "非",
  },
  "keybindings.negateGroupAria": {
    en: "Negate group",
    "zh-CN": "对分组取反",
  },
  "keybindings.operatorAnd": {
    en: "and",
    "zh-CN": "且",
  },
  "keybindings.operatorOr": {
    en: "or",
    "zh-CN": "或",
  },
  "keybindings.condition": {
    en: "Condition",
    "zh-CN": "条件",
  },
  "keybindings.group": {
    en: "Group",
    "zh-CN": "分组",
  },
  "keybindings.when": {
    en: "When",
    "zh-CN": "生效条件",
  },
  "keybindings.always": {
    en: "Always",
    "zh-CN": "始终",
  },
  "keybindings.whenExpressionAria": {
    en: "When expression",
    "zh-CN": "生效条件表达式",
  },
  "keybindings.fixExpressionToEdit": {
    en: "Fix the expression above to continue editing visually.",
    "zh-CN": "请先修复上方表达式，再继续可视化编辑。",
  },
  "keybindings.saving": {
    en: "Saving",
    "zh-CN": "保存中",
  },
  "keybindings.save": {
    en: "Save",
    "zh-CN": "保存",
  },
  "keybindings.editShortcutAria": {
    en: "Edit shortcut for {command}: {shortcut}",
    "zh-CN": "编辑 {command} 的快捷键：{shortcut}",
  },
  "keybindings.keybindingForAria": {
    en: "Keybinding for {command}",
    "zh-CN": "{command} 的快捷键",
  },
  "keybindings.pressShortcut": {
    en: "Press shortcut",
    "zh-CN": "请按下快捷键",
  },
  "keybindings.unassigned": {
    en: "Unassigned",
    "zh-CN": "未分配",
  },
  "keybindings.editWhenClauseAria": {
    en: "Edit when clause for {label}",
    "zh-CN": "编辑 {label} 的生效条件",
  },
  "keybindings.actionsForAria": {
    en: "Actions for {command}",
    "zh-CN": "{command} 的操作",
  },
  "keybindings.resetToDefault": {
    en: "Reset to default",
    "zh-CN": "恢复默认",
  },
  "keybindings.remove": {
    en: "Remove",
    "zh-CN": "移除",
  },
  "keybindings.sourceCustom": {
    en: "Custom",
    "zh-CN": "自定义",
  },
  "keybindings.sourceProject": {
    en: "Project",
    "zh-CN": "项目",
  },
  "keybindings.newKeybindingLower": {
    en: "new keybinding",
    "zh-CN": "新快捷键",
  },
  "keybindings.commandPlaceholder": {
    en: "Command",
    "zh-CN": "命令",
  },
  "keybindings.cancelNewKeybindingAria": {
    en: "Cancel new keybinding",
    "zh-CN": "取消新建快捷键",
  },
  "keybindings.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "keybindings.newKeybindingTitle": {
    en: "New keybinding",
    "zh-CN": "新建快捷键",
  },
  "keybindings.browserNotice": {
    en: "The browser may claim some shortcuts first. The desktop app receives them all.",
    "zh-CN": "浏览器可能会优先拦截部分快捷键。桌面应用可接收全部快捷键。",
  },
  "keybindings.openFileFailedTitle": {
    en: "Unable to open keybindings file",
    "zh-CN": "无法打开快捷键配置文件",
  },
  "keybindings.openFileFailedFallback": {
    en: "The keybindings file was not opened.",
    "zh-CN": "未能打开快捷键配置文件。",
  },
  "keybindings.saveFailedTitle": {
    en: "Unable to save keybinding",
    "zh-CN": "无法保存快捷键",
  },
  "keybindings.saveFailedFallback": {
    en: "The keybinding was not saved.",
    "zh-CN": "未能保存快捷键。",
  },
  "keybindings.removeFailedTitle": {
    en: "Unable to remove keybinding",
    "zh-CN": "无法移除快捷键",
  },
  "keybindings.removeFailedFallback": {
    en: "The keybinding was not removed.",
    "zh-CN": "未能移除快捷键。",
  },
  "keybindings.addKeybinding": {
    en: "Add keybinding",
    "zh-CN": "添加快捷键",
  },
  "keybindings.openKeybindingsJson": {
    en: "Open keybindings.json",
    "zh-CN": "打开 keybindings.json",
  },
  "keybindings.connectEnvironmentHint": {
    en: "Connect an environment to change keybindings.",
    "zh-CN": "请连接环境以修改快捷键。",
  },
  "keybindings.readOnlyHint": {
    en: "This connection can view keybindings but cannot change them.",
    "zh-CN": "当前连接仅可查看快捷键，无法修改。",
  },
  "keybindings.noMatch": {
    en: "No keybindings match your search.",
    "zh-CN": "没有与搜索匹配的快捷键。",
  },
  "linkedEnvironments.loadFailed": {
    en: "Could not load linked environments",
    "zh-CN": "无法加载已关联环境",
  },
  "linkedEnvironments.loading": {
    en: "Loading linked environments…",
    "zh-CN": "正在加载已关联环境…",
  },
  "linkedEnvironments.emptyTitle": {
    en: "No linked environments",
    "zh-CN": "暂无已关联环境",
  },
  "linkedEnvironments.emptyDesc": {
    en: "Link another machine running AgentRouter, such as a VPS, so agents here can launch and drive threads there.",
    "zh-CN":
      "关联另一台运行 AgentRouter 的设备（如 VPS），以便此处的 Agent 在该设备上启动并驱动会话。",
  },
  "linkedEnvironments.forgetConfirm": {
    en: "Forget {label}? Agents here stop working there. Revoke the linked machine’s session in {label}'s Connections to end the session there too.",
    "zh-CN":
      "确认移除 {label}？此处的 Agent 将停止在该设备上运行。如需同步结束会话，请在 {label} 的“连接”设置中撤销该关联设备的会话。",
  },
  "linkedEnvironments.forgetFailedTitle": {
    en: "Could not forget the link",
    "zh-CN": "无法移除此关联",
  },
  "linkedEnvironments.statusExpired": {
    en: "Expired. Link it again with a new pairing code.",
    "zh-CN": "已过期。请使用新的配对码重新关联。",
  },
  "linkedEnvironments.statusNotAnswering": {
    en: "Not answering right now.",
    "zh-CN": "当前无响应。",
  },
  "linkedEnvironments.statusExpiresOneDay": {
    en: "Expires in {days} day. Link it again to renew.",
    "zh-CN": "将于 {days} 天后过期。请重新关联以续期。",
  },
  "linkedEnvironments.statusExpiresManyDays": {
    en: "Expires in {days} days. Link it again to renew.",
    "zh-CN": "将于 {days} 天后过期。请重新关联以续期。",
  },
  "linkedEnvironments.statusReachable": {
    en: "Reachable",
    "zh-CN": "可访问",
  },
  "linkedEnvironments.forgetting": {
    en: "Forgetting…",
    "zh-CN": "正在移除…",
  },
  "linkedEnvironments.forget": {
    en: "Forget",
    "zh-CN": "移除",
  },
  "linkedEnvironments.linkFailedTitle": {
    en: "Could not link the environment",
    "zh-CN": "无法关联环境",
  },
  "linkedEnvironments.linkedToastTitle": {
    en: "Linked {label}",
    "zh-CN": "已关联 {label}",
  },
  "linkedEnvironments.linkAction": {
    en: "Link",
    "zh-CN": "关联",
  },
  "linkedEnvironments.linkDialogTitle": {
    en: "Link an environment",
    "zh-CN": "关联环境",
  },
  "linkedEnvironments.linkDialogDesc": {
    en: "Agents here can then launch, message and wait on threads there. It appears in that environment's Connections, where it can be revoked.",
    "zh-CN":
      "关联后，此处的 Agent 可在该环境启动、发送消息并等待会话完成。该记录会显示在目标环境的“连接”设置中，随时可撤销。",
  },
  "linkedEnvironments.alreadyLinkedHint": {
    en: "Already linked. Linking again renews it with the access you pick.",
    "zh-CN": "已关联。重新关联将按所选访问级别续期。",
  },
  "linkedEnvironments.addressLabel": {
    en: "Address",
    "zh-CN": "地址",
  },
  "linkedEnvironments.missingAddressHint": {
    en: "This app has no address for {label} that another machine can reach. Enter its https or Tailscale address.",
    "zh-CN": "当前应用没有可供其他设备访问 {label} 的地址。请输入其 HTTPS 或 Tailscale 地址。",
  },
  "linkedEnvironments.pairingCodeLabel": {
    en: "Pairing code",
    "zh-CN": "配对码",
  },
  "linkedEnvironments.pairingCodePlaceholderUnknown": {
    en: "From that environment's Connections, or agentrouter pair there",
    "zh-CN": "在目标环境的“连接”中获取，或在那里运行 agentrouter pair",
  },
  "linkedEnvironments.pairingCodePlaceholderKnown": {
    en: "Paste the code",
    "zh-CN": "粘贴配对码",
  },
  "linkedEnvironments.createLinkInstructions": {
    en: "Create a link on {label}: Settings → Connections → Create link, then paste its code here.",
    "zh-CN": "请在 {label} 上前往“设置 → 连接 → 创建链接”，然后将配对码粘贴到此处。",
  },
  "linkedEnvironments.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "linkedEnvironments.linking": {
    en: "Linking…",
    "zh-CN": "正在关联…",
  },
  "providerAccentColor.accentColor": {
    en: "Accent color",
    "zh-CN": "强调色",
  },
  "providerAccentColor.accentColorHue": {
    en: "Accent color hue",
    "zh-CN": "强调色色相",
  },
  "providerAccentColor.customHexAria": {
    en: "Custom hex accent color",
    "zh-CN": "自定义十六进制强调色",
  },
  "providerAccentColor.addColor": {
    en: "Add color",
    "zh-CN": "添加颜色",
  },
  "providerAccentColor.changeForAria": {
    en: "Change accent color for {name}",
    "zh-CN": "更改 {name} 的强调色",
  },
  "providerAccentColor.addForAria": {
    en: "Add accent color for {name}",
    "zh-CN": "为 {name} 添加强调色",
  },
  "providerAccentColor.changeAccentColor": {
    en: "Change accent color",
    "zh-CN": "更改强调色",
  },
  "providerAccentColor.clearColor": {
    en: "Clear color",
    "zh-CN": "清除颜色",
  },
  "providerAuthTerminal.openLinkFailed": {
    en: "Could not open the provider link.",
    "zh-CN": "无法打开 Provider 链接。",
  },
  "providerAuthTerminal.loadTerminalFailed": {
    en: "Could not load the sign-in terminal. Cancel and retry sign-in.",
    "zh-CN": "无法加载登录终端。请取消后重试登录。",
  },
  "providerAuthTerminal.terminalAriaLabel": {
    en: "Provider sign-in terminal",
    "zh-CN": "Provider 登录终端",
  },
  "providerModels.capabilityFastMode": {
    en: "Fast mode",
    "zh-CN": "快速模式",
  },
  "providerModels.capabilityNoReasoning": {
    en: "No reasoning",
    "zh-CN": "不支持推理",
  },
  "providerModels.errorEmptySlug": {
    en: "Enter a model slug.",
    "zh-CN": "请输入模型标识。",
  },
  "providerModels.errorAlreadyBuiltIn": {
    en: "That model is already built in.",
    "zh-CN": "该模型已为内置模型。",
  },
  "providerModels.errorMaxLength": {
    en: "Model slugs must be {max} characters or less.",
    "zh-CN": "模型标识长度不能超过 {max} 个字符。",
  },
  "providerModels.errorAlreadySaved": {
    en: "That custom model is already saved.",
    "zh-CN": "该自定义模型已保存。",
  },
  "providerModels.filterPlaceholder": {
    en: "Filter models",
    "zh-CN": "筛选模型",
  },
  "providerModels.enableAll": {
    en: "Enable all",
    "zh-CN": "全部启用",
  },
  "providerModels.disableAll": {
    en: "Disable all",
    "zh-CN": "全部禁用",
  },
  "providerModels.modelCountOne": {
    en: "{count} model",
    "zh-CN": "{count} 个模型",
  },
  "providerModels.modelCountMany": {
    en: "{count} models",
    "zh-CN": "{count} 个模型",
  },
  "providerModels.favoriteCountOne": {
    en: " · {count} favorite",
    "zh-CN": " · {count} 个收藏",
  },
  "providerModels.favoriteCountMany": {
    en: " · {count} favorites",
    "zh-CN": " · {count} 个收藏",
  },
  "providerModels.hiddenCount": {
    en: " · {count} hidden",
    "zh-CN": " · {count} 个已隐藏",
  },
  "providerModels.addCustomModel": {
    en: "Add custom model",
    "zh-CN": "添加自定义模型",
  },
  "providerModels.emptyFiltered": {
    en: "No models match.",
    "zh-CN": "没有匹配的模型。",
  },
  "providerModels.emptyNoModels": {
    en: "No models reported for this provider yet.",
    "zh-CN": "此 Provider 尚未上报可用模型。",
  },
  "providerModels.groupFavorites": {
    en: "Favorites",
    "zh-CN": "收藏",
  },
  "providerModels.groupAll": {
    en: "All",
    "zh-CN": "全部",
  },
  "providerModels.hiddenFromPicker": {
    en: "Hidden from picker",
    "zh-CN": "已在选择器中隐藏",
  },
  "providerModels.add": {
    en: "Add",
    "zh-CN": "添加",
  },
  "providerModels.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "providerModels.customAlwaysShown": {
    en: "Custom models are always shown in the picker",
    "zh-CN": "自定义模型始终显示在选择器中",
  },
  "providerModels.shownInPicker": {
    en: "Shown in picker",
    "zh-CN": "在选择器中显示",
  },
  "providerModels.removeFavoriteAria": {
    en: "Remove {name} from favorites",
    "zh-CN": "将 {name} 移出收藏",
  },
  "providerModels.addFavoriteAria": {
    en: "Add {name} to favorites",
    "zh-CN": "将 {name} 添加到收藏",
  },
  "providerModels.removeFavorite": {
    en: "Remove from favorites",
    "zh-CN": "移出收藏",
  },
  "providerModels.addFavorite": {
    en: "Add to favorites",
    "zh-CN": "添加到收藏",
  },
  "providerModels.customBadge": {
    en: "custom",
    "zh-CN": "自定义",
  },
  "providerModels.moveUpAria": {
    en: "Move {name} up",
    "zh-CN": "上移 {name}",
  },
  "providerModels.moveUp": {
    en: "Move up",
    "zh-CN": "上移",
  },
  "providerModels.moveDownAria": {
    en: "Move {name} down",
    "zh-CN": "下移 {name}",
  },
  "providerModels.moveDown": {
    en: "Move down",
    "zh-CN": "下移",
  },
  "providerModels.editModelAria": {
    en: "Edit {slug}",
    "zh-CN": "编辑 {slug}",
  },
  "providerModels.editNameAndOptions": {
    en: "Edit name and options",
    "zh-CN": "编辑名称和选项",
  },
  "providerModels.removeModelAria": {
    en: "Remove {slug}",
    "zh-CN": "移除 {slug}",
  },
  "providerModels.removeCustomModel": {
    en: "Remove custom model",
    "zh-CN": "移除自定义模型",
  },
  "providerModels.showInPickerAria": {
    en: "Show {name} in the model picker",
    "zh-CN": "在模型选择器中显示 {name}",
  },
  "themeColor.role.canvas": {
    en: "Background",
    "zh-CN": "背景",
  },
  "themeColor.role.toolbar": {
    en: "Toolbar background",
    "zh-CN": "工具栏背景",
  },
  "themeColor.role.toolbarForeground": {
    en: "Toolbar text",
    "zh-CN": "工具栏文字",
  },
  "themeColor.role.toolbarBorder": {
    en: "Toolbar border",
    "zh-CN": "工具栏边框",
  },
  "themeColor.role.toolbarControl": {
    en: "Toolbar control",
    "zh-CN": "工具栏控件",
  },
  "themeColor.role.toolbarControlForeground": {
    en: "Toolbar control text",
    "zh-CN": "工具栏控件文字",
  },
  "themeColor.role.toolbarControlHover": {
    en: "Toolbar control hover",
    "zh-CN": "工具栏控件悬停",
  },
  "themeColor.role.accent": {
    en: "Accent color",
    "zh-CN": "强调色",
  },
  "themeColor.role.errorForeground": {
    en: "Error text",
    "zh-CN": "错误文字",
  },
  "themeColor.role.errorSurface": {
    en: "Error background",
    "zh-CN": "错误背景",
  },
  "themeColor.role.warningForeground": {
    en: "Warning text",
    "zh-CN": "警告文字",
  },
  "themeColor.role.warningSurface": {
    en: "Warning background",
    "zh-CN": "警告背景",
  },
  "themeColor.role.updateForeground": {
    en: "Update text",
    "zh-CN": "更新文字",
  },
  "themeColor.role.updateSurface": {
    en: "Update background",
    "zh-CN": "更新背景",
  },
  "themeColor.chooseColor": {
    en: "Choose a color",
    "zh-CN": "选择颜色",
  },
  "themeColor.hueLabel": {
    en: "{label} hue",
    "zh-CN": "{label}色相",
  },
  "themeColor.pickerHexAria": {
    en: "{label} picker hex value",
    "zh-CN": "{label}选择器 HEX 值",
  },
  "themeColor.pickerRgbAria": {
    en: "{label} picker RGB value",
    "zh-CN": "{label}选择器 RGB 值",
  },
  "themeColor.chooseRoleColor": {
    en: "Choose {label} color",
    "zh-CN": "选择{label}颜色",
  },
  "themeColor.hideUsageAria": {
    en: "Hide {label} usage",
    "zh-CN": "隐藏{label}使用位置",
  },
  "themeColor.showUsageAria": {
    en: "Show {label} usage",
    "zh-CN": "显示{label}使用位置",
  },
  "themeColor.hideUsageTooltip": {
    en: "Hide where {label} is used",
    "zh-CN": "隐藏{label}的应用位置",
  },
  "themeColor.showUsageTooltip": {
    en: "Show where {label} is used",
    "zh-CN": "显示{label}的应用位置",
  },
  "themeColor.hexValueAria": {
    en: "{label} hex value",
    "zh-CN": "{label} HEX 值",
  },
  "usageProvider.addHub": {
    en: "Add hub",
    "zh-CN": "添加 Hub",
  },
  "usageProvider.emptyTitle": {
    en: "No hubs configured.",
    "zh-CN": "尚未配置 Hub。",
  },
  "usageProvider.disabledSuffix": {
    en: " · Disabled",
    "zh-CN": " · 已禁用",
  },
  "usageProvider.remove": {
    en: "Remove",
    "zh-CN": "移除",
  },
  "usageProvider.removeConfirmTitle": {
    en: "Remove {label}?",
    "zh-CN": "移除 {label}？",
  },
  "usageProvider.removeConfirmDesc": {
    en: "The hub's management key is deleted from this server. Its accounts leave the Limits view; the hub itself is untouched. Add it again with the URL and key to bring them back.",
    "zh-CN":
      "该 Hub 的管理密钥将从此服务器中删除。其账号会从额度视图中移除，Hub 本身不受影响。如需恢复，使用 URL 和密钥重新添加即可。",
  },
  "usageProvider.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "usageProvider.removeHub": {
    en: "Remove hub",
    "zh-CN": "移除 Hub",
  },
  "chatNewLink.couldNotOpenTitle": {
    en: "Could not open the link",
    "zh-CN": "无法打开此链接",
  },
} as const satisfies MessageCatalog;
