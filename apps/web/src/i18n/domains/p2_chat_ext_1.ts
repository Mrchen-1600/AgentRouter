import type { MessageCatalog } from "../types";

export const p2ChatExt1Messages = {
  "changedFiles.count.one": { en: "{count} changed file", "zh-CN": "{count} 个已变更文件" },
  "changedFiles.count.other": { en: "{count} changed files", "zh-CN": "{count} 个已变更文件" },
  "changedFiles.collapseAllFolders": { en: "Collapse all folders", "zh-CN": "折叠全部文件夹" },
  "changedFiles.expandAllFolders": { en: "Expand all folders", "zh-CN": "展开全部文件夹" },
  "changedFiles.openDiff": { en: "Open diff", "zh-CN": "打开 Diff" },
  "changedFiles.openFullDiff": { en: "Open the full diff", "zh-CN": "打开完整 Diff" },
  "changedFiles.moreFilesInFullDiff.one": {
    en: "{count} more file in the full diff",
    "zh-CN": "完整 Diff 中还有 {count} 个文件",
  },
  "changedFiles.moreFilesInFullDiff.other": {
    en: "{count} more files in the full diff",
    "zh-CN": "完整 Diff 中还有 {count} 个文件",
  },

  "compactControls.moreComposerControls": {
    en: "More composer controls",
    "zh-CN": "更多输入框控件",
  },

  "approvalActions.cancel": { en: "Cancel", "zh-CN": "取消" },
  "approvalActions.decline": { en: "Decline", "zh-CN": "拒绝" },
  "approvalActions.alwaysAllowThisSession": {
    en: "Always allow this session",
    "zh-CN": "本次会话始终允许",
  },
  "approvalActions.approve": { en: "Approve", "zh-CN": "批准" },
  "approvalActions.moreOptionsAria": { en: "More approval options", "zh-CN": "更多审批选项" },
  "approvalActions.more": { en: "More", "zh-CN": "更多" },

  "stashMenu.emptySnippet": { en: "(empty)", "zh-CN": "（空）" },
  "stashMenu.attachmentCount.one": { en: "({count} attachment)", "zh-CN": "（{count} 个附件）" },
  "stashMenu.attachmentCount.other": { en: "({count} attachments)", "zh-CN": "（{count} 个附件）" },
  "stashMenu.fileCount.one": { en: "({count} file)", "zh-CN": "（{count} 个文件）" },
  "stashMenu.fileCount.other": { en: "({count} files)", "zh-CN": "（{count} 个文件）" },
  "stashMenu.imageCount.one": { en: "({count} image)", "zh-CN": "（{count} 张图片）" },
  "stashMenu.imageCount.other": { en: "({count} images)", "zh-CN": "（{count} 张图片）" },
  "stashMenu.closeStash": { en: "Close stash", "zh-CN": "关闭暂存" },
  "stashMenu.title": { en: "Stash", "zh-CN": "暂存" },
  "stashMenu.stashedPromptsAria": { en: "Stashed prompts", "zh-CN": "已暂存的提示词" },
  "stashMenu.empty": { en: "Nothing stashed yet.", "zh-CN": "暂无暂存内容。" },
  "stashMenu.emptyWithShortcut": {
    en: "Nothing stashed yet. Press {shortcut} with a prompt in the composer to stash it.",
    "zh-CN": "暂无暂存内容。在输入框中输入提示词后按 {shortcut} 即可暂存。",
  },
  "stashMenu.restorePromptAria": {
    en: "Restore stashed prompt: {snippet}",
    "zh-CN": "恢复已暂存的提示词：{snippet}",
  },
  "stashMenu.savingImages.one": {
    en: "saving {count} image…",
    "zh-CN": "正在保存 {count} 张图片…",
  },
  "stashMenu.savingImages.other": {
    en: "saving {count} images…",
    "zh-CN": "正在保存 {count} 张图片…",
  },
  "stashMenu.droppedImages.one": { en: "{count} image dropped", "zh-CN": "已丢弃 {count} 张图片" },
  "stashMenu.droppedImages.other": {
    en: "{count} images dropped",
    "zh-CN": "已丢弃 {count} 张图片",
  },
  "stashMenu.deletePromptAria": { en: "Delete stashed prompt", "zh-CN": "删除已暂存的提示词" },

  "expandedImage.fallbackMediaName": { en: "Media", "zh-CN": "媒体" },
  "expandedImage.dialogTitleVideo": { en: "Expanded video preview", "zh-CN": "展开的视频预览" },
  "expandedImage.dialogTitleImage": { en: "Expanded image preview", "zh-CN": "展开的图片预览" },
  "expandedImage.closeVideoPreview": { en: "Close video preview", "zh-CN": "关闭视频预览" },
  "expandedImage.closeImagePreview": { en: "Close image preview", "zh-CN": "关闭图片预览" },
  "expandedImage.showScreenshot": { en: "Show screenshot", "zh-CN": "显示截图" },
  "expandedImage.showAccessibilityJson": {
    en: "Show accessibility JSON",
    "zh-CN": "显示无障碍 JSON",
  },
  "expandedImage.showExtractedText": { en: "Show extracted text", "zh-CN": "显示提取的文本" },
  "expandedImage.previousMedia": { en: "Previous media", "zh-CN": "上一个媒体" },
  "expandedImage.loadFailed": {
    en: "This image could not be loaded.",
    "zh-CN": "无法加载此图片。",
  },
  "expandedImage.unavailable": {
    en: "Image unavailable. The file may have been moved or deleted.",
    "zh-CN": "图片不可用，文件可能已被移动或删除。",
  },
  "expandedImage.nextMedia": { en: "Next media", "zh-CN": "下一个媒体" },

  "htmlRender.dialogTitle": { en: "Expanded {title} preview", "zh-CN": "展开的 {title} 预览" },
  "htmlRender.close": { en: "Close", "zh-CN": "关闭" },
  "htmlRender.zoomOut": { en: "Zoom out", "zh-CN": "缩小" },
  "htmlRender.resetZoom": { en: "Reset zoom", "zh-CN": "重置缩放" },
  "htmlRender.zoomIn": { en: "Zoom in", "zh-CN": "放大" },

  "linkRequest.titlePickMachine": {
    en: "Link a machine to this environment",
    "zh-CN": "将设备关联到此环境",
  },
  "linkRequest.titleTarget": {
    en: "Link {target} to this environment",
    "zh-CN": "将 {target} 关联到此环境",
  },
  "linkRequest.decline": { en: "Decline", "zh-CN": "拒绝" },
  "linkRequest.chooseMachine": { en: "Choose machine…", "zh-CN": "选择设备…" },
  "linkRequest.reviewLink": { en: "Review link…", "zh-CN": "查看关联…" },
  "linkRequest.cannotAnswerHint": {
    en: "Only a session that manages access here can answer this.",
    "zh-CN": "仅拥有此处访问管理权限的会话可响应此请求。",
  },
  "linkRequest.dialogTitlePickMachine": { en: "Link a machine", "zh-CN": "关联设备" },
  "linkRequest.dialogTitleTarget": { en: "Link {target}", "zh-CN": "关联 {target}" },
  "linkRequest.dialogDescription": {
    en: "Agents here can then launch, message and wait on threads there. Revoke it in that machine's Connections.",
    "zh-CN":
      "关联后，此处的 Agent 可在目标设备上启动会话、发送消息并等待响应。你可随时在目标设备的“连接”设置中撤销授权。",
  },
  "linkRequest.stepMachine": { en: "Machine", "zh-CN": "设备" },
  "linkRequest.stepAccess": { en: "Access", "zh-CN": "访问权限" },
  "linkRequest.addressLabel": { en: "Address", "zh-CN": "地址" },
  "linkRequest.addressHelp": {
    en: "This app has no address for {label} that another machine can reach. Enter its https or Tailscale address.",
    "zh-CN": "当前应用尚未记录可供其他设备访问的 {label} 地址。请输入其 HTTPS 或 Tailscale 地址。",
  },
  "linkRequest.pairingCodeLabel": { en: "Pairing code", "zh-CN": "配对码" },
  "linkRequest.pairingCodePlaceholder": { en: "Paste the code", "zh-CN": "粘贴配对码" },
  "linkRequest.pairingCodeHelp": {
    en: "Create a link on {target}: Settings → Connections → Create link, then paste its code here.",
    "zh-CN": "在 {target} 上创建关联：设置 → 连接 → 创建关联，然后将配对码粘贴到此处。",
  },
  "linkRequest.alreadyLinked": {
    en: "This environment is already linked to {target}. The agent can use that link as it is; change its access in Settings → Connections.",
    "zh-CN": "此环境已关联到 {target}。Agent 可直接使用现有连接；如需修改权限，请前往设置 → 连接。",
  },
  "linkRequest.back": { en: "Back", "zh-CN": "返回" },
  "linkRequest.cancel": { en: "Cancel", "zh-CN": "取消" },
  "linkRequest.linking": { en: "Linking…", "zh-CN": "正在关联…" },
  "linkRequest.useThisLink": { en: "Use this link", "zh-CN": "使用此关联" },
  "linkRequest.link": { en: "Link", "zh-CN": "关联" },
  "linkRequest.continue": { en: "Continue", "zh-CN": "继续" },
  "linkRequest.anotherAddress": { en: "Another address…", "zh-CN": "其他地址…" },

  "queuedRuns.sectionAria.one": { en: "{count} queued message", "zh-CN": "{count} 条待发送消息" },
  "queuedRuns.sectionAria.other": {
    en: "{count} queued messages",
    "zh-CN": "{count} 条待发送消息",
  },
  "queuedRuns.liveCount": { en: "{count} queued", "zh-CN": "队列中 {count} 条" },
  "queuedRuns.itemAria": {
    en: "Queued message {index} of {total}, not sent",
    "zh-CN": "第 {index}/{total} 条待发送消息，尚未发送",
  },
  "queuedRuns.sendNow": { en: "Send now", "zh-CN": "立即发送" },
  "queuedRuns.sendNowTooltipStart": {
    en: "Start a turn with this message",
    "zh-CN": "使用此消息开始新一轮对话",
  },
  "queuedRuns.sendNowTooltipSkipCompaction": {
    en: "Skip compaction and send this message",
    "zh-CN": "跳过上下文压缩并发送此消息",
  },
  "queuedRuns.sendNowTooltipSteer": {
    en: "Send into the current turn",
    "zh-CN": "插入当前轮次发送",
  },
  "queuedRuns.saving": { en: "Saving", "zh-CN": "保存中" },
  "queuedRuns.editingInComposer": { en: "Editing in the composer", "zh-CN": "正在输入框中编辑" },
  "queuedRuns.cancelEditAria": {
    en: "Cancel editing queued message",
    "zh-CN": "取消编辑待发送消息",
  },
  "queuedRuns.cancel": { en: "Cancel", "zh-CN": "取消" },
  "queuedRuns.editAria": { en: "Edit queued message", "zh-CN": "编辑待发送消息" },
  "queuedRuns.editInComposer": { en: "Edit in the composer", "zh-CN": "在输入框中编辑" },
  "queuedRuns.removeAria": { en: "Remove queued message", "zh-CN": "移除待发送消息" },
  "queuedRuns.removeFromQueue": { en: "Remove from queue", "zh-CN": "从队列中移除" },
  "queuedRuns.showFewer": { en: "Show fewer", "zh-CN": "收起部分" },
  "queuedRuns.showAll": {
    en: "Show all {count} queued",
    "zh-CN": "展开全部 {count} 条待发送消息",
  },
  "queuedRuns.automation": { en: "Automation", "zh-CN": "自动化" },
  "queuedRuns.agent": { en: "Agent", "zh-CN": "Agent" },
  "queuedRuns.sentByAgentRouter": { en: "Sent by AgentRouter", "zh-CN": "由 AgentRouter 发送" },
  "queuedRuns.openThread": { en: "Open thread", "zh-CN": "打开会话" },
  "queuedRuns.openAutomation": { en: "Open automation", "zh-CN": "打开自动化" },

  "sideChat.cannotChangeThreads": {
    en: "This connection cannot change threads.",
    "zh-CN": "当前连接无法修改会话。",
  },
  "sideChat.availableWhenMainIdle": {
    en: "Available when the main thread is idle.",
    "zh-CN": "主会话空闲时可用。",
  },
  "sideChat.availableAfterFinishedReply": {
    en: "Available after a finished reply.",
    "zh-CN": "回复完成后可用。",
  },
  "sideChat.broughtBackTitle": { en: "Brought back", "zh-CN": "已带回主会话" },
  "sideChat.broughtBackDescription": {
    en: "The main thread gets this side chat with your next message there.",
    "zh-CN": "你在主会话发送下一条消息时，将一并带入此旁聊内容。",
  },
  "sideChat.bringBackErrorTitle": {
    en: "Could not bring back the side chat",
    "zh-CN": "无法带回旁聊",
  },
  "sideChat.deleteConfirmTitle": {
    en: 'Delete side chat "{title}"?',
    "zh-CN": "确认删除旁聊“{title}”？",
  },
  "sideChat.deleteConfirmBody": {
    en: "This permanently clears its conversation history.",
    "zh-CN": "此操作将永久清空其对话历史。",
  },
  "sideChat.deleteErrorTitle": {
    en: "Could not delete the side chat",
    "zh-CN": "无法删除旁聊",
  },
  "sideChat.defaultTitle": { en: "Side chat", "zh-CN": "旁聊" },
  "sideChat.bringBack": { en: "Bring back", "zh-CN": "带回主会话" },
  "sideChat.bringBackTooltip": {
    en: "Adds this side chat to the main thread's next message.",
    "zh-CN": "将此旁聊内容附带到主会话的下一条消息中。",
  },
  "sideChat.deleteAria": { en: "Delete side chat", "zh-CN": "删除旁聊" },
  "sideChat.closeAria": { en: "Close side chat", "zh-CN": "关闭旁聊" },
  "sideChat.deleted": { en: "This side chat was deleted.", "zh-CN": "此旁聊已被删除。" },

  "terminalChip.excerptAria": { en: "Terminal excerpt, {label}", "zh-CN": "终端片段，{label}" },
  "terminalChip.excerptExpiredAria": {
    en: "Terminal excerpt, {label}, expired",
    "zh-CN": "终端片段，{label}，已过期",
  },
  "terminalChip.lineSingle": { en: "Line {line}", "zh-CN": "第 {line} 行" },
  "terminalChip.lineRange": { en: "Lines {start}–{end}", "zh-CN": "第 {start}–{end} 行" },
  "terminalChip.capturedOutputAria": {
    en: "Captured terminal output",
    "zh-CN": "已捕获的终端输出",
  },
  "terminalChip.expiredTooltip": {
    en: "Terminal context expired. Remove and re-add {label} to include it in your message.",
    "zh-CN": "终端上下文已过期。请移除并重新添加 {label} 以将其包含在消息中。",
  },

  "activityBanners.sideChatWaiting": { en: "Side chat waiting", "zh-CN": "旁聊等待中" },
  "activityBanners.subagentWaiting": { en: "Subagent waiting", "zh-CN": "子代理等待中" },
  "activityBanners.openApproval": { en: "Open approval", "zh-CN": "打开审批" },
  "activityBanners.openQuestion": { en: "Open question", "zh-CN": "打开问题" },
  "activityBanners.resumeGoalFailed": { en: "Failed to resume goal.", "zh-CN": "恢复目标失败。" },
  "activityBanners.resume": { en: "Resume", "zh-CN": "继续" },
  "activityBanners.clearGoalFailed": { en: "Failed to clear goal.", "zh-CN": "清除目标失败。" },
  "activityBanners.clear": { en: "Clear", "zh-CN": "清除" },
  "activityBanners.agentNotRespondingToStop": {
    en: "Agent not responding to Stop",
    "zh-CN": "Agent 未响应停止请求",
  },
  "activityBanners.stopping": { en: "Stopping", "zh-CN": "正在停止" },
  "activityBanners.forceStopHint": {
    en: "It may be short on memory. Force stop kills its processes.",
    "zh-CN": "可能内存不足。强制停止将终止其进程。",
  },
  "activityBanners.forceStopping": { en: "Force stopping...", "zh-CN": "正在强制停止…" },
  "activityBanners.forceStop": { en: "Force stop", "zh-CN": "强制停止" },
  "activityBanners.waiting": { en: "Waiting", "zh-CN": "等待中" },
  "activityBanners.running": { en: "Running", "zh-CN": "运行中" },
  "activityBanners.open": { en: "Open", "zh-CN": "打开" },
  "activityBanners.stoppingEllipsis": { en: "Stopping...", "zh-CN": "正在停止…" },
  "activityBanners.stop": { en: "Stop", "zh-CN": "停止" },
  "activityBanners.branchChangedFrom": { en: "Branch changed from", "zh-CN": "分支已离开" },
  "activityBanners.branchMismatchTooltip": {
    en: "This thread last ran on {threadBranch}. Sending will continue on {currentBranch}.",
    "zh-CN": "此会话上次运行于 {threadBranch}。发送消息将在 {currentBranch} 上继续。",
  },
  "activityBanners.restoring": { en: "Restoring...", "zh-CN": "正在恢复…" },
  "activityBanners.restoreBranch": { en: "Restore branch", "zh-CN": "恢复分支" },
  "activityBanners.dismissBranchNotice": {
    en: "Dismiss branch change notice",
    "zh-CN": "关闭分支变更提示",
  },

  "automationsPanel.nextPrefix": { en: " · next ", "zh-CN": " · 下次 " },
  "automationsPanel.pausedSuffix": { en: " · paused", "zh-CN": " · 已暂停" },
  "automationsPanel.updateFailed": { en: "Could not update automation", "zh-CN": "无法更新自动化" },
  "automationsPanel.runFailed": { en: "Could not run automation", "zh-CN": "无法运行自动化" },
  "automationsPanel.title": { en: "Automations", "zh-CN": "自动化" },
  "automationsPanel.manageScheduledTasks": {
    en: "Manage scheduled tasks",
    "zh-CN": "管理定时任务",
  },
  "automationsPanel.editTaskAria": { en: "Edit {title}", "zh-CN": "编辑 {title}" },
  "automationsPanel.editAutomation": { en: "Edit automation", "zh-CN": "编辑自动化" },
  "automationsPanel.runTaskNowAria": { en: "Run {title} now", "zh-CN": "立即运行 {title}" },
  "automationsPanel.runNow": { en: "Run now", "zh-CN": "立即运行" },
  "automationsPanel.pauseTaskAria": { en: "Pause {title}", "zh-CN": "暂停 {title}" },
  "automationsPanel.resumeTaskAria": { en: "Resume {title}", "zh-CN": "恢复 {title}" },
  "automationsPanel.loadFailed": {
    en: "Could not load automations: {error}",
    "zh-CN": "无法加载自动化：{error}",
  },

  "threadDetails.workspace": { en: "Workspace", "zh-CN": "工作区" },
  "threadDetails.versionControl": { en: "Version Control", "zh-CN": "版本控制" },
  "threadDetails.chooseWhatToShow": { en: "Choose what to show", "zh-CN": "选择显示内容" },

  "threadError.requestCopiedTitle": { en: "Request copied", "zh-CN": "已复制请求内容" },
  "threadError.requestCopiedDescription": {
    en: "Send it to your workspace admin.",
    "zh-CN": "请将其发送给你的工作区管理员。",
  },
  "threadError.copyRequestError": {
    en: "Could not copy the request",
    "zh-CN": "无法复制请求内容",
  },
  "threadError.chatGptUsageLimitTitle": {
    en: "ChatGPT usage limit reached",
    "zh-CN": "已达到 ChatGPT 使用限额",
  },
  "threadError.chatGptWorkspaceLimitDescription": {
    en: "You've reached your workspace's limit for using your ChatGPT plan in other apps. Copy a request to ask your workspace admin for increased usage limits.",
    "zh-CN":
      "你已达到工作区在其他应用中使用 ChatGPT 套餐的限额。可复制请求发送给工作区管理员以申请提升额度。",
  },
  "threadError.copyRequestForAdmin": {
    en: "Copy request for admin",
    "zh-CN": "复制给管理员的请求",
  },
  "threadError.dismissError": { en: "Dismiss error", "zh-CN": "关闭错误提示" },

  "serversPanel.externalClickMac": { en: "⌘-click", "zh-CN": "⌘+点击" },
  "serversPanel.externalClickOther": { en: "Ctrl-click", "zh-CN": "Ctrl+点击" },
  "serversPanel.openInBrowserFailed": {
    en: "Unable to open in browser",
    "zh-CN": "无法在浏览器中打开",
  },
  "serversPanel.openPreviewFailed": { en: "Unable to open preview", "zh-CN": "无法打开预览" },
  "serversPanel.stopServerFailed": { en: "Could not stop server", "zh-CN": "无法停止服务器" },
  "serversPanel.title": { en: "Servers", "zh-CN": "服务器" },
  "serversPanel.sourceAgent": { en: "Agent", "zh-CN": "Agent" },
  "serversPanel.sourceTerminal": { en: "Terminal", "zh-CN": "终端" },
  "serversPanel.openTooltip": {
    en: "Open in the browser panel. {shortcut} for your browser.",
    "zh-CN": "在浏览器面板中打开，{shortcut}可在系统浏览器中打开。",
  },
  "serversPanel.stopPortAria": { en: "Stop localhost:{port}", "zh-CN": "停止 localhost:{port}" },
  "serversPanel.stopServer": { en: "Stop server", "zh-CN": "停止服务器" },
  "serversPanel.showMore": { en: "Show {count} more", "zh-CN": "再显示 {count} 个" },
  "serversPanel.showLess": { en: "Show less", "zh-CN": "收起" },

  "userMessage.fileFallbackType": { en: "File", "zh-CN": "文件" },
  "userMessage.sending": { en: "Sending…", "zh-CN": "正在发送…" },
  "userMessage.sendingAttachmentAria": { en: "Sending attachment", "zh-CN": "正在发送附件" },
  "userMessage.previewAria": { en: "Preview {label}", "zh-CN": "预览 {label}" },
  "userMessage.downloadAria": { en: "Download {label}", "zh-CN": "下载 {label}" },
  "userMessage.automation": { en: "Automation", "zh-CN": "自动化" },
  "userMessage.openAutomation": { en: "Open automation", "zh-CN": "打开自动化" },
  "userMessage.copyPromptLink": { en: "Copy prompt link", "zh-CN": "复制提示词链接" },
  "userMessage.agentFallback": { en: "Agent", "zh-CN": "Agent" },
  "userMessage.openThread": { en: "Open thread", "zh-CN": "打开会话" },
  "userMessage.sentByAgentRouter": { en: "Sent by AgentRouter", "zh-CN": "由 AgentRouter 发送" },
  "userMessage.you": { en: "You", "zh-CN": "你" },
  "userMessage.guestAuthor": { en: "{name} (guest)", "zh-CN": "{name}（访客）" },
  "userMessage.steer": { en: "Steer", "zh-CN": "中途引导" },
  "userMessage.steerPromotedTooltip": {
    en: "Originally queued, then promoted to steer the active turn",
    "zh-CN": "原本在队列中，后提升为中途引导当前轮次",
  },
  "userMessage.steerActiveTooltip": {
    en: "Steered the active turn",
    "zh-CN": "中途引导了当前轮次",
  },
  "userMessage.editFromHere": { en: "Edit from here", "zh-CN": "撤回消息并填入输入框" },
  "userMessage.recallToComposer": {
    en: "Recall message to composer",
    "zh-CN": "撤回消息并填入输入框",
  },
  "userMessage.editInline": { en: "Edit and resend", "zh-CN": "重新编辑" },
  "userMessage.editInlinePlaceholder": {
    en: "Edit your message…",
    "zh-CN": "编辑消息内容…",
  },
  "userMessage.editInlineSave": { en: "Save & send", "zh-CN": "保存并发送" },
  "userMessage.editInlineSaving": { en: "Sending…", "zh-CN": "正在发送…" },
  "userMessage.editInlineCancel": { en: "Cancel", "zh-CN": "取消" },
  "userMessage.editInlineRestoreFiles": {
    en: "Also restore file changes after this message",
    "zh-CN": "同时还原此消息之后的文件变更",
  },
  "userMessage.showLess": { en: "Show less", "zh-CN": "收起" },
  "userMessage.showFullMessage": { en: "Show full message", "zh-CN": "展开完整消息" },

  "v2Inspector.outputUnavailable": {
    en: "Output is no longer available.",
    "zh-CN": "输出内容已不可用。",
  },
  "v2Inspector.toolOutputImageAlt": { en: "Tool output image", "zh-CN": "工具输出图片" },
  "v2Inspector.loadingOutput": { en: "Loading output…", "zh-CN": "正在加载输出…" },
  "v2Inspector.loadOutputFailed": {
    en: "Couldn't load output: {error}",
    "zh-CN": "无法加载输出：{error}",
  },
  "v2Inspector.noOutput": { en: "No output.", "zh-CN": "无输出。" },
  "v2Inspector.exitCode": { en: "exit {code}", "zh-CN": "退出码 {code}" },
  "v2Inspector.openDiff": { en: "Open diff", "zh-CN": "打开 Diff" },
  "v2Inspector.searchResultFallback": { en: "Search result", "zh-CN": "搜索结果" },

  "voiceError.microphoneAccessNeeded": {
    en: "Microphone access needed",
    "zh-CN": "需要麦克风权限",
  },
  "voiceError.draftUnavailable": { en: "Draft unavailable", "zh-CN": "草稿不可用" },
  "voiceError.anotherRecordingActive": {
    en: "Another recording active",
    "zh-CN": "已有其他录音进行中",
  },
  "voiceError.voiceInputUnavailable": { en: "Voice input unavailable", "zh-CN": "语音输入不可用" },
  "voiceError.transcriptionStillBusy": {
    en: "Transcription still busy",
    "zh-CN": "转写仍在完成中",
  },
  "voiceError.languageUnsupported": { en: "Language unsupported", "zh-CN": "暂不支持该语言" },
  "voiceError.couldNotPrepareDictation": {
    en: "Couldn’t prepare dictation",
    "zh-CN": "无法准备语音听写",
  },
  "voiceError.couldNotStartRecording": {
    en: "Couldn’t start recording",
    "zh-CN": "无法开始录音",
  },
  "voiceError.recordingInterrupted": { en: "Recording interrupted", "zh-CN": "录音已中断" },
  "voiceError.couldNotFinishRecording": {
    en: "Couldn’t finish recording",
    "zh-CN": "无法结束录音",
  },
  "voiceError.transcriptionFailed": { en: "Transcription failed", "zh-CN": "转写失败" },
  "voiceError.draftChanged": { en: "Draft changed", "zh-CN": "草稿已变更" },
  "voiceError.noSpeechDetected": { en: "No speech detected", "zh-CN": "未检测到语音" },
  "voiceError.microphoneProcessingFailed": {
    en: "Microphone processing failed",
    "zh-CN": "麦克风处理失败",
  },
  "voiceError.microphoneDisconnected": {
    en: "Microphone disconnected",
    "zh-CN": "麦克风已断开连接",
  },
  "voiceError.failed": { en: "Voice input failed", "zh-CN": "语音输入失败" },
  "voiceError.openVoiceSettings": { en: "Open voice settings", "zh-CN": "打开语音设置" },
  "voiceError.retryTranscription": { en: "Retry transcription", "zh-CN": "重试转写" },
  "voiceError.recordAgain": { en: "Record again", "zh-CN": "重新录音" },
  "voiceError.dismissError": { en: "Dismiss voice input error", "zh-CN": "关闭语音输入错误提示" },

  "systemBanners.reconnectFailedTitle": {
    en: "Could not reconnect environment",
    "zh-CN": "无法重新连接环境",
  },
  "systemBanners.reconnectFailedFallback": {
    en: "Failed to reconnect.",
    "zh-CN": "重新连接失败。",
  },
  "systemBanners.disconnectFailedTitle": {
    en: "Could not disconnect server",
    "zh-CN": "无法断开服务器连接",
  },
  "systemBanners.disconnectFailedFallback": {
    en: "Failed to disconnect.",
    "zh-CN": "断开连接失败。",
  },
  "systemBanners.namedServer": { en: "{label} server", "zh-CN": "{label} 服务器" },
  "systemBanners.server": { en: "server", "zh-CN": "服务器" },
  "systemBanners.disconnectTitle": {
    en: "Hide this server's threads. Switch it on again in Environments.",
    "zh-CN": "隐藏此服务器的会话。可在“环境”设置中重新开启。",
  },
  "systemBanners.disconnectServer": { en: "Disconnect server", "zh-CN": "断开服务器" },
  "systemBanners.environmentReconnecting": {
    en: "{label} is reconnecting",
    "zh-CN": "{label} 正在重新连接",
  },
  "systemBanners.environmentOffline": { en: "{label} is offline", "zh-CN": "{label} 已离线" },
  "systemBanners.reconnect": { en: "Reconnect", "zh-CN": "重新连接" },
  "systemBanners.updateFailedTitle": {
    en: "Could not update {server}",
    "zh-CN": "无法更新 {server}",
  },
  "systemBanners.updatingTitle": { en: "Updating {server}", "zh-CN": "正在更新 {server}" },
  "systemBanners.retry": { en: "Retry", "zh-CN": "重试" },
  "systemBanners.dismissUpdateNotice": {
    en: "Dismiss update notice",
    "zh-CN": "关闭更新提示",
  },
} as const satisfies MessageCatalog;
