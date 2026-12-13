import type { MessageCatalog } from "../types";

export const p2ChatExt3Messages = {
  "citation.viewCitedAria": {
    en: "View cited assistant text: {label}",
    "zh-CN": "查看引用的助手文本：{label}",
  },
  "citation.quotedTextAria": {
    en: "Quoted assistant text: {label}",
    "zh-CN": "引用的助手文本：{label}",
  },
  "citation.goToSource": { en: "Go to source", "zh-CN": "跳转到来源" },
  "citation.editCommentAria": { en: "Edit citation comment", "zh-CN": "编辑引用批注" },
  "citation.addCommentAria": { en: "Add comment to citation", "zh-CN": "为引用添加批注" },

  "primaryActions.submitting": { en: "Submitting...", "zh-CN": "提交中..." },
  "primaryActions.submit": { en: "Submit", "zh-CN": "提交" },
  "primaryActions.next": { en: "Next", "zh-CN": "下一步" },
  "primaryActions.nextQuestion": { en: "Next question", "zh-CN": "下一题" },
  "primaryActions.submitAnswers": { en: "Submit answers", "zh-CN": "提交回答" },
  "primaryActions.submitAnswer": { en: "Submit answer", "zh-CN": "提交回答" },
  "primaryActions.stopGenerationAria": { en: "Stop generation", "zh-CN": "停止生成" },
  "primaryActions.interrupt": { en: "Interrupt", "zh-CN": "中断" },
  "primaryActions.previousQuestionAria": { en: "Previous question", "zh-CN": "上一题" },
  "primaryActions.previous": { en: "Previous", "zh-CN": "上一步" },
  "primaryActions.resumeThread": { en: "Resume thread", "zh-CN": "继续会话" },
  "primaryActions.updateQueuedMessage": {
    en: "Update queued message",
    "zh-CN": "更新排队消息",
  },
  "primaryActions.compactAndSend": { en: "Compact and send", "zh-CN": "压缩并发送" },
  "primaryActions.queueMessage": { en: "Queue message", "zh-CN": "加入发送队列" },
  "primaryActions.steerMessage": { en: "Steer message", "zh-CN": "引导当前回复" },
  "primaryActions.submitMessage": { en: "Submit message", "zh-CN": "发送消息" },
  "primaryActions.environmentDisconnected": {
    en: "Environment disconnected",
    "zh-CN": "环境已断开连接",
  },
  "primaryActions.preparingWorktree": {
    en: "Preparing worktree",
    "zh-CN": "正在准备 Worktree",
  },
  "primaryActions.updatingQueuedMessage": {
    en: "Updating queued message",
    "zh-CN": "正在更新排队消息",
  },
  "primaryActions.submittingMessage": { en: "Submitting message", "zh-CN": "正在发送消息" },
  "primaryActions.summarizeAndSendTooltip": {
    en: "Summarize {tokens} tokens of history, then send",
    "zh-CN": "先总结 {tokens} tokens 历史记录，再发送",
  },
  "primaryActions.dispatchAction.queue": { en: "queue", "zh-CN": "排队发送" },
  "primaryActions.dispatchAction.steer": { en: "steer", "zh-CN": "引导当前回复" },
  "primaryActions.dispatchAction.restart": { en: "restart", "zh-CN": "重新开始" },
  "primaryActions.followUpTooltipWithShortcut": {
    en: "Click to {primary}, {modifier}-click or {shortcut} to {alternate}",
    "zh-CN": "点击以{primary}，按住 {modifier} 点击或按 {shortcut} 以{alternate}",
  },
  "primaryActions.followUpTooltip": {
    en: "Click to {primary}, {modifier}-click to {alternate}",
    "zh-CN": "点击以{primary}，按住 {modifier} 点击以{alternate}",
  },
  "primaryActions.compactBeforeSendAria": {
    en: "Compact {tokens} tokens of history before sending",
    "zh-CN": "发送前压缩 {tokens} tokens 历史记录",
  },
  "primaryActions.keep": { en: "Keep", "zh-CN": "保留" },
  "primaryActions.compact": { en: "Compact", "zh-CN": "压缩" },
  "primaryActions.nextSendKeepsTokens": {
    en: "Next send keeps all {tokens} tokens.",
    "zh-CN": "下次发送将保留全部 {tokens} tokens。",
  },
  "primaryActions.nextSendCompactsTokens": {
    en: "Next send compacts {tokens} tokens first.",
    "zh-CN": "下次发送将先压缩 {tokens} tokens。",
  },
  "primaryActions.clickToCompactFirst": {
    en: "Click to compact first",
    "zh-CN": "点击切换为先压缩",
  },
  "primaryActions.clickToKeepFullHistory": {
    en: "Click to keep full history",
    "zh-CN": "点击切换为保留完整历史",
  },

  "stashBadge.ariaLabel": {
    en: "Stashed prompts: {count}. Open stash.",
    "zh-CN": "已暂存的提示词：{count} 条。打开暂存列表。",
  },
  "stashBadge.label": { en: "Stash", "zh-CN": "暂存" },

  "draftHeroHeadline.addProject": { en: "Add project", "zh-CN": "添加项目" },
  "draftHeroHeadline.noProject": { en: "No project", "zh-CN": "无项目" },
  "draftHeroHeadline.chooseProject": { en: "Choose a project", "zh-CN": "选择项目" },
  "draftHeroHeadline.searchProjectsAria": { en: "Search projects", "zh-CN": "搜索项目" },
  "draftHeroHeadline.searchProjectsPlaceholder": {
    en: "Search projects...",
    "zh-CN": "搜索项目...",
  },
  "draftHeroHeadline.noMatchingProjects": {
    en: "No matching projects.",
    "zh-CN": "没有匹配的项目。",
  },
  "draftHeroHeadline.addAProject": { en: "Add a project", "zh-CN": "添加项目" },
  "draftHeroHeadline.orStartWithoutProject": {
    en: "or start without a project",
    "zh-CN": "或不选择项目直接开始",
  },
  "draftHeroHeadline.whatShouldWeWorkOn": {
    en: "What should we work on?",
    "zh-CN": "今天想处理什么？",
  },
  "draftHeroHeadline.toStartSuffix": { en: " to start", "zh-CN": "以开始" },
  "draftHeroHeadline.addProjectToStart": {
    en: "Add a project to start",
    "zh-CN": "添加项目以开始",
  },

  "guestShare.createFailed": {
    en: "Could not create a guest link.",
    "zh-CN": "无法创建访客链接。",
  },
  "guestShare.dialogTitle": { en: "Share with guest", "zh-CN": "与访客共享" },
  "guestShare.dialogDescription": {
    en: "The guest sees the thread as you do, including command output and the agent's reasoning. Each message they send waits for you.",
    "zh-CN":
      "访客将看到与你相同的会话内容，包括命令输出和 Agent 的推理过程。他们发送的每条消息都需要等你确认后再发出。",
  },
  "guestShare.guestLinkAria": { en: "Guest link", "zh-CN": "访客链接" },
  "guestShare.copied": { en: "Copied", "zh-CN": "已复制" },
  "guestShare.copy": { en: "Copy", "zh-CN": "复制" },
  "guestShare.replacesCurrentLink": {
    en: "A new link ends the current one.",
    "zh-CN": "创建新链接会使当前链接失效。",
  },
  "guestShare.linkExpiryNotice": {
    en: "The link works once and expires in 24 hours.",
    "zh-CN": "该链接仅可使用一次，并将在 24 小时后过期。",
  },
  "guestShare.done": { en: "Done", "zh-CN": "完成" },
  "guestShare.cancel": { en: "Cancel", "zh-CN": "取消" },
  "guestShare.creating": { en: "Creating...", "zh-CN": "创建中..." },
  "guestShare.createLink": { en: "Create link", "zh-CN": "创建链接" },
  "guestShare.stopSharing": { en: "Stop sharing", "zh-CN": "停止共享" },
  "guestShare.linkExpired": { en: "Guest link expired", "zh-CN": "访客链接已过期" },
  "guestShare.namedGuestStatus": {
    en: "{name} is a guest",
    "zh-CN": "{name} 正在以访客身份查看",
  },
  "guestShare.linkActive": { en: "Guest link active", "zh-CN": "访客链接有效" },
  "guestShare.defaultGuestName": { en: "Guest", "zh-CN": "访客" },
  "guestShare.pendingMessagesAriaSingular": {
    en: "{count} guest message waiting",
    "zh-CN": "{count} 条访客消息等待处理",
  },
  "guestShare.pendingMessagesAriaPlural": {
    en: "{count} guest messages waiting",
    "zh-CN": "{count} 条访客消息等待处理",
  },
  "guestShare.dismissMessageAria": {
    en: "Dismiss message from {name}",
    "zh-CN": "忽略来自 {name} 的消息",
  },
  "guestShare.dismiss": { en: "Dismiss", "zh-CN": "忽略" },
  "guestShare.sendMessageAria": {
    en: "Send message from {name}",
    "zh-CN": "发送来自 {name} 的消息",
  },
  "guestShare.send": { en: "Send", "zh-CN": "发送" },

  "htmlRender.openFullScreen": { en: "Open full screen", "zh-CN": "全屏打开" },
  "htmlRender.pageUnavailableTitle": { en: "Page unavailable", "zh-CN": "页面不可用" },
  "htmlRender.pageUnavailableDescription": {
    en: "Reconnect to the environment and try again.",
    "zh-CN": "请重新连接环境后重试。",
  },
  "htmlRender.unableToLoad": { en: "Unable to load {title}", "zh-CN": "无法加载 {title}" },

  "codeBlock.languageAria": { en: "Language: {language}", "zh-CN": "语言：{language}" },
  "codeBlock.disableLineWrap": { en: "Disable line wrap", "zh-CN": "关闭自动换行" },
  "codeBlock.wrapLines": { en: "Wrap lines", "zh-CN": "自动换行" },
  "codeBlock.copied": { en: "Copied", "zh-CN": "已复制" },
  "codeBlock.copyCode": { en: "Copy code", "zh-CN": "复制代码" },
  "codeBlock.actionsAria": { en: "Code block actions", "zh-CN": "代码块操作" },
  "codeBlock.runInTerminal": { en: "Run in terminal", "zh-CN": "在终端中运行" },

  "mcpApp.confirmRunTool": {
    en: "Allow {server} to run {tool}?\n{args}",
    "zh-CN": "允许 {server} 运行 {tool} 吗？\n{args}",
  },
  "mcpApp.confirmSendMessage": {
    en: "Send this message from {server}?\n{text}",
    "zh-CN": "发送来自 {server} 的此消息吗？\n{text}",
  },
  "mcpApp.confirmSaveFiles": {
    en: "Save {names} from {server}?",
    "zh-CN": "保存来自 {server} 的 {names} 吗？",
  },
  "mcpApp.closedStatus": {
    en: "The {server} app was closed",
    "zh-CN": "{server} 应用已关闭",
  },
  "mcpApp.showApp": { en: "Show app", "zh-CN": "显示应用" },
  "mcpApp.exitFullScreenAria": { en: "Exit full screen", "zh-CN": "退出全屏" },
  "mcpApp.navigatedAway": {
    en: "The {server} app left its page and was stopped",
    "zh-CN": "{server} 应用已离开其页面并被停止",
  },
  "mcpApp.iframeTitle": { en: "{server} app", "zh-CN": "{server} 应用" },
  "mcpApp.unableToLoad": {
    en: "Unable to load the {server} app",
    "zh-CN": "无法加载 {server} 应用",
  },

  "modelRow.newModelAria": { en: "New model", "zh-CN": "新模型" },
  "modelRow.newBadge": { en: "New", "zh-CN": "新" },
  "modelRow.unavailable": { en: "Unavailable", "zh-CN": "不可用" },
  "modelRow.removeFromFavorites": { en: "Remove from favorites", "zh-CN": "取消收藏" },
  "modelRow.addToFavorites": { en: "Add to favorites", "zh-CN": "添加到收藏" },

  "nativeChildWork.title": { en: "Subagent work", "zh-CN": "子 Agent 工作记录" },
  "nativeChildWork.description": {
    en: "Read only. These subagents cannot take messages.",
    "zh-CN": "只读视图。这些子 Agent 无法接收消息。",
  },
  "nativeChildWork.loading": { en: "Loading…", "zh-CN": "加载中…" },
  "nativeChildWork.noRecords": {
    en: "The provider has no record of which subagents this call started.",
    "zh-CN": "该 Provider 未记录本次调用启动了哪些子 Agent。",
  },
  "nativeChildWork.refresh": { en: "Refresh", "zh-CN": "刷新" },
  "nativeChildWork.defaultRole": { en: "Subagent", "zh-CN": "子 Agent" },
  "nativeChildWork.earlierStepsHidden": {
    en: "Earlier steps are not shown.",
    "zh-CN": "更早的步骤未显示。",
  },
  "nativeChildWork.noTranscript": { en: "No transcript yet.", "zh-CN": "暂无记录。" },

  "panelLayout.rightPanelUnavailable": {
    en: "Right panel is unavailable",
    "zh-CN": "右侧面板不可用",
  },
  "panelLayout.toggleThreadDetailsAria": {
    en: "Toggle thread details panel",
    "zh-CN": "切换会话详情面板",
  },
  "panelLayout.toggleThreadDetails": { en: "Toggle thread details", "zh-CN": "切换会话详情" },
  "panelLayout.toggleThreadDetailsWithShortcut": {
    en: "Toggle thread details ({shortcut})",
    "zh-CN": "切换会话详情 ({shortcut})",
  },
  "panelLayout.toggleTerminalAria": { en: "Toggle terminal drawer", "zh-CN": "切换终端抽屉" },
  "panelLayout.toggleTerminalWithShortcut": {
    en: "Toggle terminal drawer ({shortcut})",
    "zh-CN": "切换终端抽屉 ({shortcut})",
  },
  "panelLayout.terminalUnavailable": {
    en: "Terminal drawer is unavailable",
    "zh-CN": "终端抽屉不可用",
  },
  "panelLayout.toggleRightPanelAria": { en: "Toggle right panel", "zh-CN": "切换右侧面板" },
  "panelLayout.toggleRightPanelWithShortcut": {
    en: "Toggle right panel ({shortcut})",
    "zh-CN": "切换右侧面板 ({shortcut})",
  },
  "panelLayout.restorePanelSize": { en: "Restore panel size", "zh-CN": "恢复面板大小" },
  "panelLayout.maximizePanel": { en: "Maximize panel", "zh-CN": "最大化面板" },

  "subagentBar.statusAnnouncement": {
    en: "{model} subagent: {status}",
    "zh-CN": "{model} 子 Agent：{status}",
  },
  "subagentBar.runsOnItsOwn": { en: "Runs on its own", "zh-CN": "独立运行" },
  "subagentBar.openParent": { en: "Open parent", "zh-CN": "打开父会话" },

  "threadDetailsMenu.showInThreadDetails": {
    en: "Show in thread details",
    "zh-CN": "在会话详情中显示",
  },
  "threadDetailsMenu.item.environment": {
    en: "Environment and worktree",
    "zh-CN": "环境与 Worktree",
  },
  "threadDetailsMenu.item.openIn": { en: "Open in editor", "zh-CN": "在编辑器中打开" },
  "threadDetailsMenu.item.scripts": { en: "Project scripts", "zh-CN": "项目脚本" },
  "threadDetailsMenu.item.branch": { en: "Branch and pull request", "zh-CN": "分支与 PR" },
  "threadDetailsMenu.item.gitActions": { en: "Git actions", "zh-CN": "Git 操作" },
  "threadDetailsMenu.item.changes": { en: "Changes", "zh-CN": "更改" },
  "threadDetailsMenu.item.servers": { en: "Servers", "zh-CN": "服务器" },
  "threadDetailsMenu.item.automations": { en: "Automations", "zh-CN": "自动化" },
  "threadDetailsMenu.item.lineage": { en: "Lineage", "zh-CN": "谱系" },
  "threadDetailsMenu.item.sideChats": { en: "Side chats", "zh-CN": "分支对话" },
  "threadDetailsMenu.item.usage": { en: "Usage limits", "zh-CN": "用量限制" },
  "threadDetailsMenu.item.context": { en: "Context window", "zh-CN": "上下文窗口" },
  "threadDetailsMenu.resetToDefault": { en: "Reset to default", "zh-CN": "恢复默认" },

  "workflowRow.phaseStatus.running": { en: "running", "zh-CN": "运行中" },
  "workflowRow.phaseStatus.failed": { en: "failed", "zh-CN": "失败" },
  "workflowRow.phaseStatus.stopped": { en: "stopped", "zh-CN": "已停止" },
  "workflowRow.phaseStatus.done": { en: "done", "zh-CN": "已完成" },
  "workflowRow.phaseStatus.notStarted": { en: "not started", "zh-CN": "未开始" },
  "workflowRow.openMemberChatAria": { en: "Open {title} chat", "zh-CN": "打开 {title} 对话" },
  "workflowRow.stopWorkflowAria": { en: "Stop workflow {label}", "zh-CN": "停止工作流 {label}" },
  "workflowRow.stopEntireWorkflow": { en: "Stop entire workflow", "zh-CN": "停止整个工作流" },
  "workflowRow.collapseAria": { en: "Collapse {label}", "zh-CN": "折叠 {label}" },
  "workflowRow.expandAria": { en: "Expand {label}", "zh-CN": "展开 {label}" },
  "workflowRow.collapsePhaseAria": {
    en: "Collapse {title} phase, {status}",
    "zh-CN": "折叠 {title} 阶段，{status}",
  },
  "workflowRow.expandPhaseAria": {
    en: "Expand {title} phase, {status}",
    "zh-CN": "展开 {title} 阶段，{status}",
  },
  "workflowRow.failed": { en: "Failed", "zh-CN": "失败" },
  "workflowRow.agentCountSingular": {
    en: "{settled}/{total} agent",
    "zh-CN": "{settled}/{total} 个 Agent",
  },
  "workflowRow.agentCountPlural": {
    en: "{settled}/{total} agents",
    "zh-CN": "{settled}/{total} 个 Agent",
  },
  "workflowRow.noAgentsYet": { en: "No agents yet", "zh-CN": "暂无 Agent" },

  "relationships.relatedThreadsAria": { en: "Related threads", "zh-CN": "相关会话" },
  "relationships.showMore": { en: "Show {count} more", "zh-CN": "再显示 {count} 项" },
  "relationships.failedCount": { en: "{count} failed", "zh-CN": "{count} 个失败" },
  "relationships.openSideChatHint": {
    en: "Open side chat in this chat",
    "zh-CN": "在当前对话中打开分支对话",
  },
  "relationships.openContextTransferHint": {
    en: "Open context transfer in this chat",
    "zh-CN": "在当前对话中打开上下文转移",
  },
  "relationships.openSubagentHint": {
    en: "Open subagent in this chat",
    "zh-CN": "在当前对话中打开子 Agent",
  },
  "relationships.openParentAgentHint": {
    en: "Open parent agent in this chat",
    "zh-CN": "在当前对话中打开父 Agent",
  },
  "relationships.openForkHint": {
    en: "Open fork in this chat",
    "zh-CN": "在当前对话中打开分叉会话",
  },
  "relationships.openParentThreadHint": {
    en: "Open parent thread in this chat",
    "zh-CN": "在当前对话中打开父会话",
  },
  "relationships.defaultSubagentTitle": { en: "Subagent", "zh-CN": "子 Agent" },
  "relationships.remoteOnLabelStatus": {
    en: "on {label} · {status}",
    "zh-CN": "位于 {label} · {status}",
  },
  "relationships.remoteDisconnectedHint": {
    en: "Runs on {label}. Connect to it to open the thread there.",
    "zh-CN": "运行于 {label}。连接到该环境后即可在那里打开此会话。",
  },
  "relationships.openOnRemoteHint": { en: "Open on {label}", "zh-CN": "在 {label} 中打开" },
  "relationships.onLabel": { en: "on {label}", "zh-CN": "位于 {label}" },
  "relationships.linkedEnvironmentFallback": {
    en: "a linked environment",
    "zh-CN": "已关联的环境",
  },
  "relationships.delegatedFromDisconnectedHint": {
    en: "Delegated from {label}. Connect to it to open the parent thread.",
    "zh-CN": "由 {label} 委派。连接到该环境后即可打开父会话。",
  },
  "relationships.openParentAgent": { en: "Open parent agent", "zh-CN": "打开父 Agent" },
  "relationships.previousAgents": { en: "Previous agents", "zh-CN": "历史 Agent" },
  "relationships.mergeBackFailed": { en: "Could not merge back", "zh-CN": "无法合并回原会话" },
  "relationships.disconnectFailed": {
    en: "Could not disconnect agent session",
    "zh-CN": "无法断开 Agent 会话",
  },
  "relationships.stopSubagentFailed": {
    en: "Could not stop subagent",
    "zh-CN": "无法停止子 Agent",
  },
  "relationships.stopWorkflowFailed": { en: "Could not stop workflow", "zh-CN": "无法停止工作流" },
  "relationships.mergeBackToParentAria": {
    en: "Merge back to {title}",
    "zh-CN": "合并回 {title}",
  },
  "relationships.mergeBackToSourceAria": {
    en: "Merge back to source conversation",
    "zh-CN": "合并回原对话",
  },
  "relationships.completeRunBeforeMerge": {
    en: "Complete a run in this fork before merging it back",
    "zh-CN": "请先在此分叉中完成一次运行，然后再合并回原会话",
  },
  "relationships.mergeIntoParentTooltip": {
    en: "Merge this conversation back into {title}",
    "zh-CN": "将此对话合并回 {title}",
  },
  "relationships.mergeIntoSourceTooltip": {
    en: "Merge this conversation back into its source",
    "zh-CN": "将此对话合并回其来源会话",
  },
  "relationships.stopSubagentAria": {
    en: "Stop subagent {title}",
    "zh-CN": "停止子 Agent {title}",
  },
  "relationships.stopSubagent": { en: "Stop subagent", "zh-CN": "停止子 Agent" },
  "relationships.lineageRunning": {
    en: "Lineage · {count} running",
    "zh-CN": "谱系 · {count} 个运行中",
  },
  "relationships.lineage": { en: "Lineage", "zh-CN": "谱系" },
  "relationships.moreThreadActionsAria": { en: "More thread actions", "zh-CN": "更多会话操作" },
  "relationships.disconnectAgentSession": {
    en: "Disconnect agent session",
    "zh-CN": "断开 Agent 会话",
  },
  "relationships.sideChatsRunning": {
    en: "Side chats · {count} running",
    "zh-CN": "分支对话 · {count} 个运行中",
  },
  "relationships.sideChats": { en: "Side chats", "zh-CN": "分支对话" },

  "lifecycleRow.runInterrupted": { en: "Run interrupted", "zh-CN": "运行已中断" },
  "lifecycleRow.forkedFromConversation": {
    en: "Forked from conversation",
    "zh-CN": "从对话分叉",
  },
  "lifecycleRow.conversationFork": { en: "Conversation fork", "zh-CN": "对话分叉" },
  "lifecycleRow.openSourceConversation": {
    en: "Open source conversation",
    "zh-CN": "打开来源对话",
  },
  "lifecycleRow.openFork": { en: "Open fork", "zh-CN": "打开分叉" },
  "lifecycleRow.createdThread": { en: "Created thread", "zh-CN": "已创建会话" },
  "lifecycleRow.createdThreadWithTitle": {
    en: "Created thread · {title}",
    "zh-CN": "已创建会话 · {title}",
  },
  "lifecycleRow.openThreadAria": { en: "Open {title}", "zh-CN": "打开 {title}" },
  "lifecycleRow.openCreatedThreadFallbackAria": {
    en: "Open created thread",
    "zh-CN": "打开已创建的会话",
  },
  "lifecycleRow.openChat": { en: "Open chat", "zh-CN": "打开对话" },
  "lifecycleRow.defaultSubagentTitle": { en: "Subagent", "zh-CN": "子 Agent" },
  "lifecycleRow.status.pending": { en: "Queued", "zh-CN": "排队中" },
  "lifecycleRow.status.running": { en: "Running", "zh-CN": "运行中" },
  "lifecycleRow.status.waiting": { en: "Waiting", "zh-CN": "等待中" },
  "lifecycleRow.status.idle": { en: "Idle · resumable", "zh-CN": "空闲 · 可恢复" },
  "lifecycleRow.status.completed": { en: "Completed", "zh-CN": "已完成" },
  "lifecycleRow.status.failed": { en: "Failed", "zh-CN": "失败" },
  "lifecycleRow.status.stopped": { en: "Stopped", "zh-CN": "已停止" },
  "lifecycleRow.outcome.finished": { en: "Finished", "zh-CN": "已完成" },
  "lifecycleRow.outcome.failed": { en: "Failed", "zh-CN": "失败" },
  "lifecycleRow.outcome.stopped": { en: "Stopped", "zh-CN": "已停止" },
  "lifecycleRow.outcome.updated": { en: "Updated", "zh-CN": "已更新" },
  "lifecycleRow.onRemoteLabel": { en: "on {label}", "zh-CN": "位于 {label}" },
  "lifecycleRow.newSession": { en: "New session", "zh-CN": "新会话" },
  "lifecycleRow.contextHandoffPending": {
    en: "Context handoff pending",
    "zh-CN": "上下文交接中",
  },
  "lifecycleRow.contextHandoff": { en: "Context handoff", "zh-CN": "上下文交接" },

  "workflowOpening.startedAria": {
    en: "Workflow started: {title}",
    "zh-CN": "工作流已启动：{title}",
  },
  "workflowOpening.startedHeading": { en: "Workflow started", "zh-CN": "工作流已启动" },
  "workflowOpening.phaseAria": { en: "{title} phase", "zh-CN": "{title} 阶段" },
  "workflowOpening.openMemberAria": { en: "Open {title}", "zh-CN": "打开 {title}" },
  "workflowOpening.showLess": { en: "Show less", "zh-CN": "收起" },
  "workflowOpening.showFullScript": { en: "Show full script", "zh-CN": "显示完整脚本" },

  "zoomableImage.regionAria": { en: "{name}, zoomable image", "zh-CN": "{name}，可缩放图片" },
  "zoomableImage.regionDescription": {
    en: "Click to zoom in or return to fit. Scroll to zoom, drag to pan. Use Enter to toggle zoom, plus or minus to zoom, and 0 to fit.",
    "zh-CN":
      "点击可放大或恢复适配尺寸。滚动可缩放，拖动可平移。按 Enter 切换缩放，按加号或减号缩放，按 0 恢复适配。",
  },
  "zoomableImage.zoomAnnouncement": { en: "{percent}% zoom", "zh-CN": "缩放比例 {percent}%" },

  "autoBalanceUpdate.updatingSingular": {
    en: "Updating {count} machine",
    "zh-CN": "正在更新 {count} 台主机",
  },
  "autoBalanceUpdate.updatingPlural": {
    en: "Updating {count} machines",
    "zh-CN": "正在更新 {count} 台主机",
  },
  "autoBalanceUpdate.failedSingular": {
    en: "Could not update {count} machine",
    "zh-CN": "无法更新 {count} 台主机",
  },
  "autoBalanceUpdate.failedPlural": {
    en: "Could not update {count} machines",
    "zh-CN": "无法更新 {count} 台主机",
  },
  "autoBalanceUpdate.availableSingular": {
    en: "Update available for {count} machine",
    "zh-CN": "{count} 台主机有可用更新",
  },
  "autoBalanceUpdate.availablePlural": {
    en: "Update available for {count} machines",
    "zh-CN": "{count} 台主机有可用更新",
  },
  "autoBalanceUpdate.viewMachinesAria": {
    en: "{title}. View machines",
    "zh-CN": "{title}。查看主机列表",
  },
  "autoBalanceUpdate.manualUpdateRequired": {
    en: "Manual update required",
    "zh-CN": "需要手动更新",
  },
  "autoBalanceUpdate.readyToUpdate": {
    en: "Ready to update to {version}",
    "zh-CN": "已准备好更新至 {version}",
  },
  "autoBalanceUpdate.reconnectToUpdate": {
    en: "Reconnect this machine to update",
    "zh-CN": "重新连接此主机后即可更新",
  },
  "autoBalanceUpdate.manualCountSingular": {
    en: "{count} needs a manual update",
    "zh-CN": "有 {count} 台需要手动更新",
  },
  "autoBalanceUpdate.manualCountPlural": {
    en: "{count} need a manual update",
    "zh-CN": "有 {count} 台需要手动更新",
  },
  "autoBalanceUpdate.retry": { en: "Retry", "zh-CN": "重试" },
  "autoBalanceUpdate.updateAll": { en: "Update all", "zh-CN": "全部更新" },
  "autoBalanceUpdate.updateTargetsSingular": {
    en: "Update {count} machine",
    "zh-CN": "更新 {count} 台主机",
  },
  "autoBalanceUpdate.updateTargetsPlural": {
    en: "Update {count} machines",
    "zh-CN": "更新 {count} 台主机",
  },
  "autoBalanceUpdate.dismissNotice": {
    en: "Dismiss update notice",
    "zh-CN": "关闭更新提示",
  },
} as const satisfies MessageCatalog;
