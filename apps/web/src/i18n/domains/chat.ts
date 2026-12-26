import type { MessageCatalog } from "../types";

export const chatMessages = {
  "error.generic": { en: "An error occurred.", "zh-CN": "发生错误。" },

  "runtimeMode.approvalRequired.label": { en: "Supervised", "zh-CN": "受监管" },
  "runtimeMode.approvalRequired.description": {
    en: "Ask before commands and file changes.",
    "zh-CN": "执行命令和修改文件前先询问。",
  },
  "runtimeMode.autoAcceptEdits.label": { en: "Auto-accept edits", "zh-CN": "自动接受编辑" },
  "runtimeMode.autoAcceptEdits.description": {
    en: "Auto-approve edits, ask before other actions.",
    "zh-CN": "自动批准文件编辑，其他操作前先询问。",
  },
  "runtimeMode.auto.label": { en: "Auto", "zh-CN": "自动" },
  "runtimeMode.auto.description": {
    en: "Supported providers approve routine actions; others still ask.",
    "zh-CN": "支持的 Provider 会自动批准常规操作，其他仍会询问。",
  },
  "runtimeMode.fullAccess.label": { en: "Full access", "zh-CN": "完全访问" },
  "runtimeMode.fullAccess.description": {
    en: "Allow commands and edits without prompts.",
    "zh-CN": "无需提示即可执行命令和编辑文件。",
  },

  "freshSession.title": {
    en: "Your next message starts a fresh session",
    "zh-CN": "下一条消息将开启全新会话",
  },
  "freshSession.description": {
    en: "The agent won't see earlier messages in this thread.",
    "zh-CN": "Agent 将无法看到此会话之前的消息。",
  },
  "freshSession.dismissLabel": {
    en: "Keep the current session",
    "zh-CN": "保留当前会话",
  },

  "banner.noticeDetailsAria": { en: "Notice details", "zh-CN": "通知详情" },
  "banner.showFullTitle": { en: "Show full title: {title}", "zh-CN": "显示完整标题：{title}" },
  "banner.showTitleDetails": { en: "Show title details", "zh-CN": "显示标题详情" },
  "banner.showDetails": { en: "Show details: {title}", "zh-CN": "显示详情：{title}" },
  "banner.showNoticeDetails": { en: "Show notice details", "zh-CN": "显示通知详情" },
  "banner.dismissWarning": { en: "Dismiss warning", "zh-CN": "关闭提示" },

  "attachment.previewAria": { en: "Preview {name}", "zh-CN": "预览 {name}" },
  "attachment.draftNotPersistedAria": {
    en: "Draft attachment may not persist",
    "zh-CN": "草稿附件可能无法持久化保存",
  },
  "attachment.draftNotPersistedTooltip": {
    en: "Draft attachment could not be saved locally and may be lost on navigation.",
    "zh-CN": "草稿附件无法在本地保存，切换页面后可能会丢失。",
  },
  "attachment.retryUploadAria": { en: "Retry upload for {name}", "zh-CN": "重试上传 {name}" },
  "attachment.removeAria": { en: "Remove {name}", "zh-CN": "移除 {name}" },
  "attachment.playAria": { en: "Play {name}", "zh-CN": "播放 {name}" },
  "attachment.attachAgain": { en: "Attach again", "zh-CN": "重新添加附件" },
  "attachment.removeToSend": { en: "Remove to send", "zh-CN": "移除后即可发送" },
  "attachment.originDraft": { en: "Draft", "zh-CN": "草稿" },
  "attachment.showMoreImagesAria": {
    en: "Show {count} more image attachments",
    "zh-CN": "显示其余 {count} 张图片附件",
  },
  "attachment.attachFiles": { en: "Attach files", "zh-CN": "添加附件" },

  "controls.openProviderSettings": {
    en: "Open provider settings",
    "zh-CN": "打开 Provider 设置",
  },
  "controls.noProviderAvailable": { en: "No provider available", "zh-CN": "无可用 Provider" },
  "permissions.heading": { en: "Permissions", "zh-CN": "权限" },
  "permissions.ariaLabel": { en: "Permissions: {label}", "zh-CN": "权限：{label}" },
  "permissions.tooltip": {
    en: "Permissions: {label}. {description}",
    "zh-CN": "权限：{label}。{description}",
  },

  "composer.updateServerForQuestionFiles": {
    en: "Update this server to send files with question answers",
    "zh-CN": "请更新此服务器以支持在回答问题时附带文件",
  },
  "composer.reattachInterruptedFile": {
    en: "Attach the interrupted file again or remove it",
    "zh-CN": "请重新添加中断的文件或将其移除",
  },
  "composer.reattachInterruptedFiles": {
    en: "Attach the interrupted files again or remove them",
    "zh-CN": "请重新添加中断的文件或将其移除",
  },
  "composer.selectAtLeastOneModel": {
    en: "Select at least one model.",
    "zh-CN": "请至少选择一个模型。",
  },
  "composer.resumeThread": { en: "Resume thread", "zh-CN": "继续会话" },
  "composer.openToCompactAndSend": {
    en: "Open composer to compact and send",
    "zh-CN": "展开输入框以压缩上下文并发送",
  },
  "composer.sendMessage": { en: "Send message", "zh-CN": "发送消息" },
  "composer.preparingVoiceInput": { en: "Preparing voice input", "zh-CN": "正在准备语音输入" },
  "composer.compressingImageTitle": {
    en: "Still compressing a pasted image.",
    "zh-CN": "仍在压缩粘贴的图片。",
  },
  "composer.compressingImageDescription": {
    en: "Send again once its thumbnail appears.",
    "zh-CN": "请等缩略图出现后再重新发送。",
  },
  "composer.attachingContextTitle": {
    en: "Still bringing attached context into this message.",
    "zh-CN": "仍在将附加的上下文导入当前消息。",
  },
  "composer.attachingContextDescription": {
    en: "Send again once its chip resolves.",
    "zh-CN": "请等上下文标签加载完成后再重新发送。",
  },
  "composer.switchRuntimeMode": { en: "Switch to {label}", "zh-CN": "切换为{label}" },
  "composer.foldersLocalOnly": {
    en: "Folders can only be referenced on a server running on this computer",
    "zh-CN": "仅可在本机运行的服务器上引用文件夹",
  },
  "composer.folderPathFailedTitle": {
    en: 'Couldn\'t get the path of "{name}"',
    "zh-CN": "无法获取“{name}”的路径",
  },
  "composer.folderPathFailedDescription": {
    en: "Type the folder path with @ instead.",
    "zh-CN": "请改用 @ 手动输入文件夹路径。",
  },
  "composer.unableToAddFolderTitle": { en: "Unable to add folder", "zh-CN": "无法添加文件夹" },
  "composer.unableToAddToChatTitle": { en: "Unable to add to chat", "zh-CN": "无法添加到对话" },
  "composer.unableToAddThreadTitle": { en: "Unable to add thread", "zh-CN": "无法添加会话" },
  "composer.busyRetryDescription": {
    en: "The composer is busy; try again once it is ready.",
    "zh-CN": "输入框正忙，请稍候就绪后再试。",
  },
  "composer.loadingThreadContext": {
    en: "Loading thread context…",
    "zh-CN": "正在加载会话上下文…",
  },
  "composer.maxAttachmentsReached": {
    en: "You can attach up to {max} files per message.",
    "zh-CN": "每条消息最多可添加 {max} 个文件附件。",
  },
  "composer.unableToReadDroppedThreadTitle": {
    en: "Unable to read the dropped thread",
    "zh-CN": "无法读取拖入的会话",
  },
  "composer.droppedThreadTooLarge": {
    en: "This thread exceeds the attachment size limit. Try a shorter thread.",
    "zh-CN": "该会话超出附件大小限制，请尝试较短的会话。",
  },
  "composer.droppedThreadUnavailable": {
    en: "Check that its environment is connected and up to date, then try again.",
    "zh-CN": "请检查该环境是否已连接且为最新版本，然后重试。",
  },
  "composer.expandAria": { en: "Expand composer", "zh-CN": "展开输入框" },
  "composer.enableProviderShort": {
    en: "Enable a provider in Settings",
    "zh-CN": "请在设置中启用 Provider",
  },
  "composer.askAnythingShort": { en: "Ask anything...", "zh-CN": "随便问点什么..." },
  "composer.findingPullRequest": { en: "Finding pull request...", "zh-CN": "正在查找 PR..." },
  "composer.searchingSkills": {
    en: "Searching workspace skills...",
    "zh-CN": "正在搜索工作区 Skills...",
  },
  "composer.searchingFiles": {
    en: "Searching workspace files...",
    "zh-CN": "正在搜索工作区文件...",
  },
  "composer.messageThreadAria": { en: "Message {title}", "zh-CN": "向“{title}”发送消息" },
  "composer.messageAria": { en: "Message", "zh-CN": "消息输入" },
  "composer.placeholderDeclineFeedback": {
    en: "Send feedback to decline this request",
    "zh-CN": "发送反馈以拒绝此请求",
  },
  "composer.placeholderDeclineRedirect": {
    en: "Send a message to decline and redirect the agent",
    "zh-CN": "发送消息以拒绝并重新引导 Agent",
  },
  "composer.placeholderChooseOption": {
    en: "Choose an option above",
    "zh-CN": "请在上方选择一个选项",
  },
  "composer.placeholderCustomAnswer": {
    en: "Type your own answer, or leave this blank to use the selected option",
    "zh-CN": "输入自定义回答，或留空以使用已选选项",
  },
  "composer.placeholderChooseProject": {
    en: "Choose a project above to start a thread",
    "zh-CN": "请在上方选择一个项目以开始会话",
  },
  "composer.placeholderEnableProvider": {
    en: "Enable a provider in Settings to send a message",
    "zh-CN": "请在设置中启用 Provider 后再发送消息",
  },
  "composer.placeholderDefault": {
    en: "Ask anything. @ files, $ skills, / commands",
    "zh-CN": "随便问点什么。@ 引用文件，$ 调用 Skill，/ 输入命令",
  },
  "composer.liveTranscriptionAria": { en: "Live transcription", "zh-CN": "实时语音转写" },

  "chatView.composerNotReadyTitle": { en: "The composer is not ready", "zh-CN": "输入框尚未就绪" },
  "chatView.composerNotReadyDescription": {
    en: "Try citing the selection after the connection or pending input is resolved.",
    "zh-CN": "请等待连接恢复或处理完待回复内容后再引用选区。",
  },
  "chatView.areaConversation": { en: "Conversation", "zh-CN": "对话区域" },
  "chatView.areaMessageInput": { en: "Message input", "zh-CN": "消息输入区" },
  "chatView.parentThread": { en: "Parent thread", "zh-CN": "父会话" },
  "chatView.environmentNotConnected": {
    en: "The environment is not connected.",
    "zh-CN": "环境尚未连接。",
  },
  "chatView.downloadFailedTitle": { en: "Could not download {name}", "zh-CN": "无法下载 {name}" },
  "chatView.attachmentUnavailable": {
    en: "The attachment is unavailable.",
    "zh-CN": "该附件不可用。",
  },
  "chatView.interruptFailed": {
    en: "Failed to interrupt the current turn.",
    "zh-CN": "中断当前轮次失败。",
  },
  "chatView.appMessageNeedsThread": {
    en: "Messages from apps need a started thread.",
    "zh-CN": "来自应用的消息需要在已开始的会话中发送。",
  },
  "chatView.appMessageSendFailed": {
    en: "Could not send the app's message.",
    "zh-CN": "无法发送来自应用的消息。",
  },
  "chatView.sideChatNested": {
    en: "Side chats cannot start side chats.",
    "zh-CN": "分支对话中无法再发起分支对话。",
  },
  "chatView.sideChatSubagent": {
    en: "Subagent threads cannot start side chats.",
    "zh-CN": "子 Agent 会话无法发起分支对话。",
  },
  "chatView.sideChatNotReady": {
    en: "Side chats are not ready yet. Try again in a moment.",
    "zh-CN": "分支对话尚未就绪，请稍后再试。",
  },
  "chatView.sideChatUpdateServer": {
    en: "Update this environment's AgentRouter server to use side chats.",
    "zh-CN": "请更新此环境的 AgentRouter 服务器以使用分支对话。",
  },
  "chatView.sideChatAfterFirstMessage": {
    en: "Side chats start after the first message.",
    "zh-CN": "发送首条消息后即可开启分支对话。",
  },
  "chatView.sideChatWorktreePending": {
    en: "Available once the thread's worktree is set up.",
    "zh-CN": "等待会话的 Worktree 准备完成后可用。",
  },
  "chatView.compactFailed": { en: "Failed to compact context.", "zh-CN": "压缩上下文失败。" },
  "chatView.queuedCount": { en: "{count} queued", "zh-CN": "{count} 条排队中" },
  "chatView.connectionCannotChangeThreads": {
    en: "This connection cannot change threads.",
    "zh-CN": "当前连接无权修改会话。",
  },
  "chatView.preparingMachine": { en: "Preparing machine", "zh-CN": "正在准备主机" },
  "chatView.rewindingConversation": { en: "Rewinding conversation", "zh-CN": "正在回退对话" },
  "chatView.sendingFeedback": { en: "Sending feedback", "zh-CN": "正在发送反馈" },
  "chatView.messagesLoading": { en: "Messages loading", "zh-CN": "正在加载消息" },
  "chatView.preparingWorktree": { en: "Preparing worktree", "zh-CN": "正在准备 Worktree" },

  "branch.copyFullPath": { en: "Copy full path", "zh-CN": "复制完整路径" },
  "branch.pathCopied": { en: "Path copied", "zh-CN": "路径已复制" },
  "branch.failedToCopyPath": { en: "Failed to copy path", "zh-CN": "复制路径失败" },
  "branch.eachModelOwnWorktree": {
    en: "Each model starts in its own worktree.",
    "zh-CN": "每个模型都会在各自的 Worktree 中启动。",
  },
  "branch.runOn": { en: "Run on", "zh-CN": "运行环境" },
  "branch.runContextAria": { en: "Run context: {details}", "zh-CN": "运行上下文：{details}" },
  "branch.autoBalance": { en: "Auto balance", "zh-CN": "自动负载均衡" },
  "branch.addToAnotherMachine": { en: "Add to another machine", "zh-CN": "添加到其他主机" },
  "branch.workspace": { en: "Workspace", "zh-CN": "工作区" },
  "branch.newWorktree": { en: "New worktree", "zh-CN": "新建 Worktree" },
  "branch.currentCheckout": { en: "Current checkout", "zh-CN": "当前检出目录" },
  "branch.currentWorktree": { en: "Current worktree", "zh-CN": "当前 Worktree" },
  "branch.worktree": { en: "Worktree", "zh-CN": "Worktree" },
  "branch.localCheckout": { en: "Local checkout", "zh-CN": "本地检出目录" },
  "branch.previousWorktree": { en: "Previous worktree", "zh-CN": "上一个 Worktree" },
  "branch.previousWorktreeBranch": {
    en: "Previous worktree ({branch})",
    "zh-CN": "上一个 Worktree ({branch})",
  },
  "branch.loadingRefs": { en: "Loading refs...", "zh-CN": "正在加载分支引用..." },
  "branch.loadingMoreRefs": { en: "Loading more refs...", "zh-CN": "正在加载更多分支引用..." },
  "branch.showingRefsCount": {
    en: "Showing {shown} of {total} refs",
    "zh-CN": "已显示 {shown} / {total} 个分支引用",
  },
  "branch.branchNameCopied": { en: "Branch name copied", "zh-CN": "分支名称已复制" },
  "branch.failedToCopyBranchName": {
    en: "Failed to copy branch name",
    "zh-CN": "复制分支名称失败",
  },
  "branch.copyBranchName": { en: "Copy branch name", "zh-CN": "复制分支名称" },
  "branch.actionUnavailable": { en: "Action unavailable", "zh-CN": "操作不可用" },
  "branch.connectionCannotChangeBranch": {
    en: "This connection cannot change the thread's branch.",
    "zh-CN": "当前连接无权切换此会话的分支。",
  },
  "branch.failedToSwitchRef": { en: "Failed to switch ref.", "zh-CN": "切换分支失败。" },
  "branch.failedToCreateAndSwitchRef": {
    en: "Failed to create and switch ref.",
    "zh-CN": "创建并切换分支失败。",
  },
  "branch.checkoutChangeRequest": { en: "Checkout {term}", "zh-CN": "检出 {term}" },
  "branch.createNewRef": { en: 'Create new ref "{name}"', "zh-CN": "新建分支引用“{name}”" },
  "branch.openChangeRequest": { en: "Open {term}", "zh-CN": "打开 {term}" },
  "branch.selectRef": { en: "Select ref", "zh-CN": "选择分支" },
  "branch.fromBranchRemote": { en: "From {branch} (remote)", "zh-CN": "基于 {branch}（远程）" },
  "branch.fromBranch": { en: "From {branch}", "zh-CN": "基于 {branch}" },

  "git.providerStatusUnavailable": {
    en: "Provider status unavailable. Open Settings -> Source control and rescan.",
    "zh-CN": "无法获取 Provider 状态。请打开设置 -> 源代码管理并重新扫描。",
  },
  "git.providerNotAuthenticated": {
    en: "{label} is not authenticated. Open Settings -> Source control for setup guidance.",
    "zh-CN": "{label} 尚未认证。请打开设置 -> 源代码管理查看配置指南。",
  },
  "git.actionInProgress": { en: "Git action in progress.", "zh-CN": "Git 操作正在进行中。" },
  "git.statusUnavailable": { en: "Git status is unavailable.", "zh-CN": "Git 状态不可用。" },
  "git.worktreeClean": {
    en: "Worktree is clean. Make changes before committing.",
    "zh-CN": "Worktree 当前没有改动，请先修改文件再提交。",
  },
  "git.commitUnavailable": { en: "Commit is currently unavailable.", "zh-CN": "当前无法提交。" },
  "git.detachedHeadPush": {
    en: "Detached HEAD: check out a branch before pushing.",
    "zh-CN": "当前处于分离头指针（Detached HEAD）状态：请先检出分支再推送。",
  },
  "git.commitOrStashBeforePush": {
    en: "Commit or stash local changes before pushing.",
    "zh-CN": "推送前请先提交或暂存本地更改。",
  },
  "git.branchBehindPush": {
    en: "Branch is behind upstream. Pull/rebase before pushing.",
    "zh-CN": "当前分支落后于上游分支，推送前请先拉取或变基。",
  },
  "git.addOriginBeforePush": {
    en: 'Add an "origin" remote before pushing.',
    "zh-CN": '推送前请先添加 "origin" 远程仓库。',
  },
  "git.noLocalCommitsToPush": {
    en: "No local commits to push.",
    "zh-CN": "没有可推送的本地提交。",
  },
  "git.pushUnavailable": { en: "Push is currently unavailable.", "zh-CN": "当前无法推送。" },
  "git.detachedHeadPr": {
    en: "Detached HEAD: check out a branch before creating a {term}.",
    "zh-CN": "当前处于分离头指针（Detached HEAD）状态：创建 {term} 前请先检出分支。",
  },
  "git.addOriginBeforePr": {
    en: 'Add an "origin" remote before creating a {term}.',
    "zh-CN": '创建 {term} 前请先添加 "origin" 远程仓库。',
  },
  "git.noLocalCommitsForPr": {
    en: "No local commits to include in a {term}.",
    "zh-CN": "没有可包含在 {term} 中的本地提交。",
  },
  "git.branchBehindPr": {
    en: "Branch is behind upstream. Pull/rebase before creating a {term}.",
    "zh-CN": "当前分支落后于上游分支，创建 {term} 前请先拉取或变基。",
  },
  "git.createPrUnavailable": {
    en: "Create {term} is currently unavailable.",
    "zh-CN": "当前无法创建 {term}。",
  },
  "git.publish.stepProvider": { en: "Provider", "zh-CN": "Provider" },
  "git.publish.stepRepository": { en: "Repository", "zh-CN": "代码仓库" },
  "git.publish.stepSummary": { en: "Summary", "zh-CN": "完成摘要" },
  "git.publish.title": { en: "Publish repository", "zh-CN": "发布代码仓库" },
  "git.publish.description": {
    en: "Pick where to host it, then point us at a repo to push to.",
    "zh-CN": "选择托管平台，并指定要推送的目标仓库。",
  },
  "git.publish.setupRequired": { en: "Setup Required", "zh-CN": "需要配置" },
  "git.publish.configureProviderHint": {
    en: "Open Settings -> Source control to configure this provider.",
    "zh-CN": "请打开设置 -> 源代码管理以配置此 Provider。",
  },
  "git.publish.visibility": { en: "Visibility", "zh-CN": "可见性" },
  "git.publish.privateLabel": { en: "Private", "zh-CN": "私有" },
  "git.publish.privateDescription": { en: "Only invited people", "zh-CN": "仅受邀成员可见" },
  "git.publish.publicLabel": { en: "Public", "zh-CN": "公开" },
  "git.publish.publicDescription": { en: "Anyone on the web", "zh-CN": "互联网上的所有人可见" },
  "git.publish.advanced": { en: "Advanced", "zh-CN": "高级设置" },
  "git.publish.remote": { en: "Remote", "zh-CN": "远程仓库名" },
  "git.publish.protocol": { en: "Protocol", "zh-CN": "协议" },
  "git.publish.publishingTo": {
    en: "Publishing repository to {provider}...",
    "zh-CN": "正在发布仓库到 {provider}...",
  },
  "git.publish.failedTitle": { en: "Publish failed", "zh-CN": "发布失败" },
  "git.publish.publishedTitle": { en: "Repository published", "zh-CN": "仓库已发布" },
  "git.publish.createdTitle": { en: "Repository created", "zh-CN": "仓库已创建" },
  "git.publish.branchLive": {
    en: "{branch} is now live on {provider}.",
    "zh-CN": "{branch} 已成功推送到 {provider}。",
  },
  "git.publish.remoteSetup": {
    en: 'Remote "{remote}" is set up. Make a commit and push it to share your code.',
    "zh-CN": "已配置远程仓库“{remote}”。提交代码并推送后即可分享。",
  },
  "git.publish.openOn": { en: "Open on {provider}", "zh-CN": "在 {provider} 中打开" },
  "git.publish.resultUnavailable": {
    en: "Publish result unavailable.",
    "zh-CN": "无法获取发布结果。",
  },
  "git.publish.publishing": { en: "Publishing...", "zh-CN": "发布中..." },
  "git.publish.submit": { en: "Publish", "zh-CN": "发布" },
  "git.action.done": { en: "Done", "zh-CN": "完成" },
  "git.action.cancel": { en: "Cancel", "zh-CN": "取消" },
  "git.action.back": { en: "Back", "zh-CN": "上一步" },
  "git.action.next": { en: "Next", "zh-CN": "下一步" },
  "git.action.edit": { en: "Edit", "zh-CN": "编辑" },
  "git.action.commit": { en: "Commit", "zh-CN": "提交" },
  "git.action.push": { en: "Push", "zh-CN": "推送" },
  "git.action.pull": { en: "Pull", "zh-CN": "拉取" },
  "git.action.commitAndPush": { en: "Commit & push", "zh-CN": "提交并推送" },
  "git.action.commitPushAndPr": {
    en: "Commit, push & {shortLabel}",
    "zh-CN": "提交、推送并创建 {shortLabel}",
  },
  "git.action.pushAndCreatePr": {
    en: "Push & create {shortLabel}",
    "zh-CN": "推送并创建 {shortLabel}",
  },
  "git.action.createPr": { en: "Create {shortLabel}", "zh-CN": "创建 {shortLabel}" },
  "git.action.syncRef": { en: "Sync ref", "zh-CN": "同步分支" },
  "git.hint.detachedHeadQuickAction": {
    en: "Create and checkout a ref before pushing or opening a {term}.",
    "zh-CN": "推送或创建 {term} 前，请先创建并检出分支。",
  },
  "git.hint.branchUpToDate": {
    en: "Branch is up to date. No action needed.",
    "zh-CN": "分支已是最新，无需操作。",
  },
  "git.hint.branchDiverged": {
    en: "Branch has diverged from upstream. Rebase/merge first.",
    "zh-CN": "当前分支与上游已分叉，请先变基或合并。",
  },
  "git.progress.pulling": { en: "Pulling latest changes...", "zh-CN": "正在拉取最新更改..." },
  "git.progress.starting": {
    en: "Starting source control action...",
    "zh-CN": "正在启动源代码管理操作...",
  },
  "git.changes.label": { en: "Changes", "zh-CN": "更改" },
  "git.changes.uncommitted": { en: "Uncommitted", "zh-CN": "未提交" },
  "git.changes.vsBaseRef": { en: "vs {ref}", "zh-CN": "对比 {ref}" },
  "git.connectionCannotChangeScm": {
    en: "This connection cannot change source control.",
    "zh-CN": "当前连接无权修改源代码管理状态。",
  },
  "git.actionUnavailable": {
    en: "This action is currently unavailable.",
    "zh-CN": "此操作当前不可用。",
  },
  "git.actionFailed": { en: "Action failed", "zh-CN": "操作失败" },
  "git.createdChangeRequest": { en: "Created {label}", "zh-CN": "已创建 {label}" },
  "git.pullFailed": { en: "Pull failed", "zh-CN": "拉取失败" },
  "git.pulled": { en: "Pulled", "zh-CN": "已拉取" },
  "git.alreadyUpToDate": { en: "Already up to date", "zh-CN": "已是最新" },
  "git.updatedFromUpstream": {
    en: "Updated {ref} from {upstream}",
    "zh-CN": "已从 {upstream} 更新 {ref}",
  },
  "git.alreadySynchronized": {
    en: "{ref} is already synchronized.",
    "zh-CN": "{ref} 已与上游同步。",
  },
  "git.editorUnavailable": {
    en: "Editor opening is unavailable.",
    "zh-CN": "无法打开外部编辑器。",
  },
  "git.unableToOpenFile": { en: "Unable to open file", "zh-CN": "无法打开文件" },
  "git.initFailed": { en: "Git initialization failed", "zh-CN": "Git 初始化失败" },
  "git.publishRepositoryEllipsis": { en: "Publish repository...", "zh-CN": "发布代码仓库..." },
  "git.detachedHeadMenuNotice": {
    en: "Detached HEAD: create and check out a branch to enable push and {term} actions.",
    "zh-CN":
      "当前处于分离头指针（Detached HEAD）状态：请先创建并检出分支以启用推送和 {term} 操作。",
  },
  "git.behindUpstreamNotice": {
    en: "Behind upstream. Pull/rebase first.",
    "zh-CN": "落后于上游分支，请先拉取或变基。",
  },
  "git.initializing": { en: "Initializing...", "zh-CN": "正在初始化..." },
  "git.initializeGit": { en: "Initialize Git", "zh-CN": "初始化 Git" },
  "git.actionsAria": { en: "Git actions", "zh-CN": "Git 操作" },
  "git.actionOptionsAria": { en: "Git action options", "zh-CN": "Git 操作选项" },
  "git.commitDialog.title": { en: "Commit changes", "zh-CN": "提交更改" },
  "git.commitDialog.description": {
    en: "Review and confirm your commit. Leave the message blank to auto-generate one.",
    "zh-CN": "检查并确认本次提交。提交信息留空时将自动生成。",
  },
  "git.commitDialog.branch": { en: "Branch", "zh-CN": "分支" },
  "git.commitDialog.detachedHead": { en: "(detached HEAD)", "zh-CN": "（分离头指针）" },
  "git.commitDialog.defaultBranch": { en: "Default branch", "zh-CN": "默认分支" },
  "git.commitDialog.files": { en: "Files", "zh-CN": "文件" },
  "git.commitDialog.selectedFilesCount": {
    en: "({selected} of {total})",
    "zh-CN": "（已选 {selected} / {total}）",
  },
  "git.commitDialog.noFiles": { en: "none", "zh-CN": "无" },
  "git.commitDialog.openFileInEditorAria": {
    en: "Open {path} in editor",
    "zh-CN": "在编辑器中打开 {path}",
  },
  "git.commitDialog.excluded": { en: "Excluded", "zh-CN": "已排除" },
  "git.commitDialog.messageLabel": {
    en: "Commit message (optional)",
    "zh-CN": "提交信息（可选）",
  },
  "git.commitDialog.messagePlaceholder": {
    en: "Leave empty to auto-generate",
    "zh-CN": "留空将自动生成提交信息",
  },
  "git.commitDialog.commitOnNewBranch": { en: "Commit on new branch", "zh-CN": "提交到新分支" },
  "git.defaultBranchDialog.fallbackTitle": {
    en: "Run action on default branch?",
    "zh-CN": "要在默认分支上执行此操作吗？",
  },
  "git.defaultBranchDialog.commitPushTitle": {
    en: "Commit & push to default ref?",
    "zh-CN": "要提交并推送到默认分支吗？",
  },
  "git.defaultBranchDialog.commitPushDescription": {
    en: 'This action will commit and push changes on "{branch}". You can continue on this ref or create a feature ref and run the same action there.',
    "zh-CN":
      "此操作将在“{branch}”上提交并推送更改。你可以在当前分支继续，或新建功能分支并在该分支上执行相同操作。",
  },
  "git.defaultBranchDialog.commitPushContinue": {
    en: "Commit & push to {branch}",
    "zh-CN": "提交并推送到 {branch}",
  },
  "git.defaultBranchDialog.pushTitle": {
    en: "Push to default ref?",
    "zh-CN": "要推送到默认分支吗？",
  },
  "git.defaultBranchDialog.pushDescription": {
    en: 'This action will push local commits on "{branch}". You can continue on this ref or create a feature ref and run the same action there.',
    "zh-CN":
      "此操作将推送“{branch}”上的本地提交。你可以在当前分支继续，或新建功能分支并在该分支上执行相同操作。",
  },
  "git.defaultBranchDialog.pushContinue": { en: "Push to {branch}", "zh-CN": "推送到 {branch}" },
  "git.defaultBranchDialog.commitPushPrTitle": {
    en: "Commit, push & create {shortLabel} from default ref?",
    "zh-CN": "要从默认分支提交、推送并创建 {shortLabel} 吗？",
  },
  "git.defaultBranchDialog.commitPushPrDescription": {
    en: 'This action will commit, push, and create a {term} on "{branch}". You can continue on this ref or create a feature ref and run the same action there.',
    "zh-CN":
      "此操作将在“{branch}”上提交、推送并创建 {term}。你可以在当前分支继续，或新建功能分支并在该分支上执行相同操作。",
  },
  "git.defaultBranchDialog.commitPushPrContinue": {
    en: "Commit, push & create {shortLabel}",
    "zh-CN": "提交、推送并创建 {shortLabel}",
  },
  "git.defaultBranchDialog.pushPrTitle": {
    en: "Push & create {shortLabel} from default ref?",
    "zh-CN": "要从默认分支推送并创建 {shortLabel} 吗？",
  },
  "git.defaultBranchDialog.pushPrDescription": {
    en: 'This action will push local commits and create a {term} on "{branch}". You can continue on this ref or create a feature ref and run the same action there.',
    "zh-CN":
      "此操作将推送“{branch}”上的本地提交并创建 {term}。你可以在当前分支继续，或新建功能分支并在该分支上执行相同操作。",
  },
  "git.defaultBranchDialog.pushPrContinue": {
    en: "Push & create {shortLabel}",
    "zh-CN": "推送并创建 {shortLabel}",
  },
  "git.defaultBranchDialog.featureBranchUnavailable": {
    en: "There are no changes to commit, so a feature branch can't be named. Create a branch yourself or continue on {branch}.",
    "zh-CN":
      "当前没有待提交的更改，因此无法自动命名功能分支。请自行创建分支，或继续在 {branch} 上执行。",
  },
  "git.defaultBranchDialog.abort": { en: "Abort", "zh-CN": "中止" },
  "git.defaultBranchDialog.continueFallback": { en: "Continue", "zh-CN": "继续" },
  "git.defaultBranchDialog.checkoutFeatureBranch": {
    en: "Check out feature branch & continue",
    "zh-CN": "检出功能分支并继续",
  },
  "draftHero.whatShouldWeBuild": { en: "What should we build", "zh-CN": "今天想做什么" },
  "draftHero.whatShouldWeBuildIn": { en: "What should we build in", "zh-CN": "今天想做什么：" },
  "draftHero.inConnector": { en: " in", "zh-CN": "：" },
  "draftHero.questionMark": { en: "?", "zh-CN": "？" },
  "draftHero.subtitle": {
    en: "Describe a task, reference files with @, or switch to TaskGraph for multi-agent work.",
    "zh-CN": "描述你的目标、用 @ 引用项目文件，或在顶部切换任务图进行多 Agent 协同。",
  },
  "composer.skillsAndCommands": { en: "Skills / Commands", "zh-CN": "技能 / 命令" },
  "composer.taskGraphAction": { en: "TaskGraph", "zh-CN": "任务图编排" },
} as const satisfies MessageCatalog;
