import type { MessageCatalog } from "../types";

export const p2ChatExt2Messages = {
  // AssistantCitationCommentEditor
  "citationComment.ariaLabel": {
    en: "Comment on selected text",
    "zh-CN": "对选中文本添加批注",
  },
  "citationComment.ariaDescription": {
    en: "Enter to save the citation comment; Command/Ctrl+Enter to save and send; Shift+Enter for a new line.",
    "zh-CN": "按 Enter 保存引用批注；按 Command/Ctrl+Enter 保存并发送；按 Shift+Enter 换行。",
  },
  "citationComment.placeholder": {
    en: "Add an optional comment...",
    "zh-CN": "添加可选批注…",
  },
  "citationComment.tooLong": {
    en: "Comments can contain up to {max} characters.",
    "zh-CN": "批注最多可包含 {max} 个字符。",
  },
  "citationComment.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "citationComment.shorten": {
    en: "Shorten comment",
    "zh-CN": "精简批注",
  },
  "citationComment.save": {
    en: "Save",
    "zh-CN": "保存",
  },

  // ChatMarkdownMedia
  "markdownMedia.defaultImageName": {
    en: "image",
    "zh-CN": "图片",
  },
  "markdownMedia.previewImageAria": {
    en: "Preview {name}",
    "zh-CN": "预览 {name}",
  },
  "markdownMedia.audioUnavailable": {
    en: "Audio unavailable",
    "zh-CN": "音频不可用",
  },
  "markdownMedia.videoUnavailable": {
    en: "Video unavailable",
    "zh-CN": "视频不可用",
  },
  "markdownMedia.imageUnavailable": {
    en: "Image unavailable",
    "zh-CN": "图片不可用",
  },
  "markdownMedia.loadingImage": {
    en: "Loading image",
    "zh-CN": "正在加载图片",
  },

  // ChatOverlayHosts
  "overlay.switchBranchTitlePrefix": {
    en: "Switch to ",
    "zh-CN": "切换到 ",
  },
  "overlay.switchBranchTitleSuffix": {
    en: "?",
    "zh-CN": "？",
  },
  "overlay.switchBranchDescription": {
    en: "You have uncommitted changes. They'll carry over to the other branch, or block the switch if they conflict.",
    "zh-CN": "你有未提交的更改。这些更改会带到另一个分支；如果发生冲突，将会阻止切换。",
  },
  "overlay.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "overlay.switchBranchAction": {
    en: "Switch branch",
    "zh-CN": "切换分支",
  },
  "overlay.revertTitle": {
    en: "Recall message?",
    "zh-CN": "撤回此消息？",
  },
  "overlay.revertDescription": {
    en: "Rewind chat to before this message and move your prompt back into the composer. “Revert files too” also undoes file changes made after this turn.",
    "zh-CN":
      "将对话撤回到此消息之前，并把原提问自动填充到输入框。“同时还原文件”也会撤销该轮之后的文件改动。",
  },
  "overlay.revertFilesToo": {
    en: "Recall & revert files",
    "zh-CN": "撤回并还原文件",
  },
  "overlay.revertKeepChanges": {
    en: "Recall & keep files",
    "zh-CN": "仅撤回对话（保留文件）",
  },

  // CommandOutputPanel
  "commandOutput.loadErrorPrefix": {
    en: "Couldn't load output: ",
    "zh-CN": "无法加载输出：",
  },
  "commandOutput.loading": {
    en: "Loading output…",
    "zh-CN": "正在加载输出…",
  },
  "commandOutput.empty": {
    en: "No output.",
    "zh-CN": "无输出。",
  },
  "commandOutput.truncated": {
    en: "Earlier output not shown",
    "zh-CN": "较早的输出未显示",
  },

  // ComposerCodeBlockLanguagePicker
  "codeLanguagePicker.ariaLabel": {
    en: "Code language: {language}",
    "zh-CN": "代码语言：{language}",
  },
  "codeLanguagePicker.searchPlaceholder": {
    en: "Search languages",
    "zh-CN": "搜索语言",
  },
  "codeLanguagePicker.empty": {
    en: "No matching languages.",
    "zh-CN": "没有匹配的语言。",
  },

  // ComposerPendingUserInputPanel
  "pendingUserInput.showTitle": {
    en: "Show the question and its options",
    "zh-CN": "显示问题及其选项",
  },
  "pendingUserInput.hideTitle": {
    en: "Hide the question and its options",
    "zh-CN": "隐藏问题及其选项",
  },
  "pendingUserInput.dismissAria": {
    en: "Dismiss question without answering",
    "zh-CN": "跳过问题不作回答",
  },

  // MarkdownTable
  "markdownTable.copied": {
    en: "Copied",
    "zh-CN": "已复制",
  },
  "markdownTable.copyTable": {
    en: "Copy table",
    "zh-CN": "复制表格",
  },
  "markdownTable.copyAsMarkdown": {
    en: "Copy as Markdown",
    "zh-CN": "复制为 Markdown",
  },
  "markdownTable.copyAsCsv": {
    en: "Copy as CSV",
    "zh-CN": "复制为 CSV",
  },

  // MermaidDiagram
  "mermaid.renderFallbackError": {
    en: "The diagram could not be rendered.",
    "zh-CN": "无法渲染该图表。",
  },
  "mermaid.rendererLoadFailed": {
    en: "The diagram renderer failed to load.",
    "zh-CN": "图表渲染器加载失败。",
  },
  "mermaid.expandAria": {
    en: "Expand diagram",
    "zh-CN": "放大查看图表",
  },
  "mermaid.unableToRender": {
    en: "Unable to render diagram: {message}",
    "zh-CN": "无法渲染图表：{message}",
  },
  "mermaid.retry": {
    en: "Retry",
    "zh-CN": "重试",
  },

  // ModelPickerContent & ModelPickerSidebar
  "modelPicker.setUpProvider": {
    en: "Set up {name}",
    "zh-CN": "配置 {name}",
  },
  "modelPicker.openProviderSetup": {
    en: "Open provider setup",
    "zh-CN": "打开 Provider 配置",
  },
  "modelPicker.providerSettings": {
    en: "Provider settings",
    "zh-CN": "Provider 设置",
  },
  "modelPicker.favorites": {
    en: "Favorites",
    "zh-CN": "收藏",
  },
  "modelPicker.modelAnnounce": {
    en: "Model: {model}",
    "zh-CN": "模型：{model}",
  },
  "modelPicker.unavailableInThread": {
    en: "{name} is unavailable in this thread. Start a new thread to switch providers.",
    "zh-CN": "{name} 在当前会话中不可用。请开始新会话以切换 Provider。",
  },
  "modelPicker.searchPlaceholder": {
    en: "Search models...",
    "zh-CN": "搜索模型…",
  },
  "modelPicker.showLess": {
    en: "Show less",
    "zh-CN": "收起",
  },
  "modelPicker.showMore": {
    en: "Show more",
    "zh-CN": "显示更多",
  },
  "modelPicker.noFavorites": {
    en: "No favorites yet",
    "zh-CN": "暂无收藏",
  },
  "modelPicker.noModelsFound": {
    en: "No models found",
    "zh-CN": "未找到模型",
  },
  "modelPickerSidebar.disabledInSettings": {
    en: "{label}: Disabled in settings.",
    "zh-CN": "{label}：已在设置中禁用。",
  },
  "modelPickerSidebar.statusUnavailable": {
    en: "Unavailable",
    "zh-CN": "不可用",
  },
  "modelPickerSidebar.statusLimited": {
    en: "Limited",
    "zh-CN": "受限",
  },
  "modelPickerSidebar.statusNotReady": {
    en: "Not ready",
    "zh-CN": "未就绪",
  },
  "modelPickerSidebar.statusWithMessage": {
    en: "{label}: {kind}. {message}",
    "zh-CN": "{label}：{kind}。{message}",
  },
  "modelPickerSidebar.statusWithoutMessage": {
    en: "{label}: {kind}.",
    "zh-CN": "{label}：{kind}。",
  },
  "modelPickerSidebar.providersAria": {
    en: "Providers",
    "zh-CN": "Provider 列表",
  },

  // OpenInPicker
  "openInPicker.thisMachine": {
    en: "this machine",
    "zh-CN": "本机",
  },
  "openInPicker.defaultEditor": {
    en: "editor",
    "zh-CN": "编辑器",
  },
  "openInPicker.openInEditorLabel": {
    en: "Open in {editor}",
    "zh-CN": "在 {editor} 中打开",
  },
  "openInPicker.open": {
    en: "Open",
    "zh-CN": "打开",
  },
  "openInPicker.noSshRoute": {
    en: "No SSH route to {environment}",
    "zh-CN": "没有通往 {environment} 的 SSH 路由",
  },
  "openInPicker.noInstalledEditors": {
    en: "No installed editors found",
    "zh-CN": "未找到已安装的编辑器",
  },
  "openInPicker.opensOverSsh": {
    en: "Opens over SSH. Needs your key on {environment}",
    "zh-CN": "通过 SSH 打开，需要在 {environment} 上配置你的密钥",
  },
  "openInPicker.openInMenu": {
    en: "Open in…",
    "zh-CN": "打开方式…",
  },
  "openInPicker.groupAria": {
    en: "Open in editor",
    "zh-CN": "在编辑器中打开",
  },
  "openInPicker.openPreferredAria": {
    en: "Open file in preferred editor",
    "zh-CN": "在首选编辑器中打开文件",
  },
  "openInPicker.openedAnnounce": {
    en: "Opened in {editor}",
    "zh-CN": "已在 {editor} 中打开",
  },
  "openInPicker.chooseEditorAria": {
    en: "Choose editor",
    "zh-CN": "选择编辑器",
  },

  // ProposedPlanCard
  "proposedPlan.copyErrorTitle": {
    en: "Could not copy plan",
    "zh-CN": "无法复制计划",
  },
  "proposedPlan.copyErrorFallback": {
    en: "An error occurred while copying.",
    "zh-CN": "复制时发生错误。",
  },
  "proposedPlan.defaultTitle": {
    en: "Proposed plan",
    "zh-CN": "提议计划",
  },
  "proposedPlan.workspaceUnavailableTitle": {
    en: "Workspace path is unavailable",
    "zh-CN": "工作区路径不可用",
  },
  "proposedPlan.workspaceUnavailableDescription": {
    en: "This thread does not have a workspace path to save into.",
    "zh-CN": "当前会话没有可供保存的工作区路径。",
  },
  "proposedPlan.enterPathWarning": {
    en: "Enter a workspace path",
    "zh-CN": "请输入工作区路径",
  },
  "proposedPlan.savedTitle": {
    en: "Plan saved to workspace",
    "zh-CN": "计划已保存到工作区",
  },
  "proposedPlan.saveErrorTitle": {
    en: "Could not save plan",
    "zh-CN": "无法保存计划",
  },
  "proposedPlan.saveErrorFallback": {
    en: "An error occurred while saving.",
    "zh-CN": "保存时发生错误。",
  },
  "proposedPlan.badge": {
    en: "Plan",
    "zh-CN": "计划",
  },
  "proposedPlan.actionsAria": {
    en: "Plan actions",
    "zh-CN": "计划操作",
  },
  "proposedPlan.copied": {
    en: "Copied!",
    "zh-CN": "已复制！",
  },
  "proposedPlan.copyToClipboard": {
    en: "Copy to clipboard",
    "zh-CN": "复制到剪贴板",
  },
  "proposedPlan.downloadAsMarkdown": {
    en: "Download as markdown",
    "zh-CN": "下载为 Markdown",
  },
  "proposedPlan.saveToWorkspace": {
    en: "Save to workspace",
    "zh-CN": "保存到工作区",
  },
  "proposedPlan.collapse": {
    en: "Collapse plan",
    "zh-CN": "收起计划",
  },
  "proposedPlan.expand": {
    en: "Expand plan",
    "zh-CN": "展开计划",
  },
  "proposedPlan.saveDialogTitle": {
    en: "Save plan to workspace",
    "zh-CN": "保存计划到工作区",
  },
  "proposedPlan.saveDialogDescriptionPrefix": {
    en: "Enter a path relative to ",
    "zh-CN": "请输入相对于 ",
  },
  "proposedPlan.saveDialogDescriptionSuffix": {
    en: ".",
    "zh-CN": " 的路径。",
  },
  "proposedPlan.theWorkspace": {
    en: "the workspace",
    "zh-CN": "工作区",
  },
  "proposedPlan.workspacePathLabel": {
    en: "Workspace path",
    "zh-CN": "工作区路径",
  },
  "proposedPlan.cancel": {
    en: "Cancel",
    "zh-CN": "取消",
  },
  "proposedPlan.saving": {
    en: "Saving...",
    "zh-CN": "保存中…",
  },
  "proposedPlan.save": {
    en: "Save",
    "zh-CN": "保存",
  },

  // SnapShotAttachmentDetails
  "snapShot.accessibilityData": {
    en: "Accessibility data",
    "zh-CN": "无障碍数据",
  },
  "snapShot.noAccessibilityData": {
    en: "No accessibility data",
    "zh-CN": "无无障碍数据",
  },
  "snapShot.viewAccessibilityDataAria": {
    en: "View accessibility data",
    "zh-CN": "查看无障碍数据",
  },
  "snapShot.structuredNoReadable": {
    en: "Structured accessibility elements were included, but they have no readable names or values.",
    "zh-CN": "已包含结构化无障碍元素，但其中没有可读的名称或值。",
  },
  "snapShot.notProvided": {
    en: "The app or capture backend did not provide verified accessibility data.",
    "zh-CN": "应用或截屏后端未提供经过验证的无障碍数据。",
  },
  "snapShot.capturedWindowFallback": {
    en: "Captured window",
    "zh-CN": "已捕获窗口",
  },

  // ThreadDetailsUsage
  "usage.paceAhead": {
    en: "Ahead of pace",
    "zh-CN": "消耗偏快",
  },
  "usage.paceOn": {
    en: "On pace",
    "zh-CN": "节奏正常",
  },
  "usage.paceUnder": {
    en: "Under pace",
    "zh-CN": "余量充裕",
  },
  "usage.sectionTitle": {
    en: "Usage limits",
    "zh-CN": "使用限额",
  },
  "usage.limitsLabel": {
    en: "Limits",
    "zh-CN": "限额",
  },
  "usage.unavailable": {
    en: "Unavailable",
    "zh-CN": "不可用",
  },
  "usage.contextSectionTitle": {
    en: "Context window",
    "zh-CN": "上下文窗口",
  },
  "usage.contextLabel": {
    en: "Context",
    "zh-CN": "上下文",
  },
  "usage.percentUsed": {
    en: "{percent}% used",
    "zh-CN": "已使用 {percent}%",
  },
  "usage.tokensUsed": {
    en: "{tokens} tokens used",
    "zh-CN": "已使用 {tokens} tokens",
  },
  "usage.contextPercentUsed": {
    en: "Context: {percent}% used",
    "zh-CN": "上下文：已使用 {percent}%",
  },
  "usage.contextTokensUsed": {
    en: "Context: {tokens} tokens used",
    "zh-CN": "上下文：已使用 {tokens} tokens",
  },
  "usage.tokensOfMax": {
    en: "{used} of {max} tokens",
    "zh-CN": "{used} / {max} tokens",
  },
  "usage.percentLeft": {
    en: "{percent}% left",
    "zh-CN": "剩余 {percent}%",
  },
  "usage.windowPercentLeft": {
    en: "{label}: {percent}% left",
    "zh-CN": "{label}：剩余 {percent}%",
  },
  "usage.resetsIn": {
    en: "Resets in {duration} · {timestamp}",
    "zh-CN": "{duration}后重置 · {timestamp}",
  },
  "usage.rowAria": {
    en: "{label}: {value}",
    "zh-CN": "{label}：{value}",
  },

  // ThreadFindBar
  "threadFind.searching": {
    en: "Searching…",
    "zh-CN": "搜索中…",
  },
  "threadFind.searchFailed": {
    en: "Search failed",
    "zh-CN": "搜索失败",
  },
  "threadFind.findInThread": {
    en: "Find in thread",
    "zh-CN": "在会话中查找",
  },
  "threadFind.retry": {
    en: "Retry",
    "zh-CN": "重试",
  },
  "threadFind.previousMatch": {
    en: "Previous match",
    "zh-CN": "上一个匹配项",
  },
  "threadFind.nextMatch": {
    en: "Next match",
    "zh-CN": "下一个匹配项",
  },
  "threadFind.closeFind": {
    en: "Close find",
    "zh-CN": "关闭查找",
  },

  // TimelineAssistantRows
  "timelineAssistant.emptyResponse": {
    en: "(empty response)",
    "zh-CN": "（空回复）",
  },
  "timelineAssistant.forkFromResponse": {
    en: "Fork from this response",
    "zh-CN": "从此回复创建分支会话",
  },

  // TriageDraftHero
  "triageHero.heading": {
    en: "What went wrong?",
    "zh-CN": "遇到了什么问题？",
  },
  "triageHero.thisMachine": {
    en: "This machine",
    "zh-CN": "本机",
  },
  "triageHero.machineTooltip": {
    en: "The agent reads AgentRouter's logs and source here, and asks before it applies a fix or posts anything.",
    "zh-CN":
      "Agent 会在此处读取 AgentRouter 的日志和源码，并在应用修复或发布任何内容前先征求你的确认。",
  },
  "triageHero.copied": {
    en: "Copied",
    "zh-CN": "已复制",
  },
  "triageHero.orRun": {
    en: "or run",
    "zh-CN": "或运行",
  },
  "triageHero.copyCommandTooltip": {
    en: "Copy command, for a terminal",
    "zh-CN": "复制可在终端运行的命令",
  },

  // VoiceInputSetup
  "voiceSetup.listMicrophonesError": {
    en: "Could not list microphones. You can still use the system default.",
    "zh-CN": "无法获取麦克风列表。你仍可使用系统默认设备。",
  },
  "voiceSetup.selectedMicrophoneUnavailable": {
    en: "Selected microphone (Unavailable)",
    "zh-CN": "所选麦克风（不可用）",
  },
  "voiceSetup.systemDefault": {
    en: "System default",
    "zh-CN": "系统默认",
  },
  "voiceSetup.title": {
    en: "Set up voice input",
    "zh-CN": "配置语音输入",
  },
  "voiceSetup.defaultEnvironment": {
    en: "your transcription environment",
    "zh-CN": "你的转写环境",
  },
  "voiceSetup.description": {
    en: "Transcribe speech on {environment} and use voice input across environments.",
    "zh-CN": "在 {environment} 上进行语音转写，并在各个环境中使用语音输入。",
  },
  "voiceSetup.stepModel": {
    en: "Model",
    "zh-CN": "模型",
  },
  "voiceSetup.stepReady": {
    en: "Ready to dictate",
    "zh-CN": "准备听写",
  },
  "voiceSetup.recommendedFor": {
    en: "Recommended for {language}",
    "zh-CN": "推荐用于 {language}",
  },
  "voiceSetup.downloadDescription": {
    en: "Download the {sizeMb} MB model to {environment}. Microphone audio is sent there for transcription, as chosen in Voice settings.",
    "zh-CN":
      "将 {sizeMb} MB 的模型下载到 {environment}。麦克风音频将按语音设置中的配置发送到该环境进行转写。",
  },
  "voiceSetup.sileroDescription": {
    en: "Silero (1.2 MB), used for silence filtering and pause detection, downloads alongside the speech model. An installed copy is reused.",
    "zh-CN":
      "用于静音过滤和停顿检测的 Silero（1.2 MB）会随语音模型一并下载；如已安装则会直接复用。",
  },
  "voiceSetup.downloadProgressAria": {
    en: "Speech model download progress",
    "zh-CN": "语音模型下载进度",
  },
  "voiceSetup.verifyingDownload": {
    en: "Verifying download…",
    "zh-CN": "正在校验下载…",
  },
  "voiceSetup.startingDownload": {
    en: "Starting download…",
    "zh-CN": "正在开始下载…",
  },
  "voiceSetup.percentDownloaded": {
    en: "{progress}% downloaded",
    "zh-CN": "已下载 {progress}%",
  },
  "voiceSetup.loadingModels": {
    en: "Loading transcription models…",
    "zh-CN": "正在加载转写模型…",
  },
  "voiceSetup.microphoneLabel": {
    en: "Microphone",
    "zh-CN": "麦克风",
  },
  "voiceSetup.refreshMicrophonesAria": {
    en: "Refresh microphones",
    "zh-CN": "刷新麦克风列表",
  },
  "voiceSetup.selectedUnavailableWarning": {
    en: "The selected microphone is unavailable. Choose another or use the system default.",
    "zh-CN": "所选麦克风不可用。请选择其他设备或使用系统默认设备。",
  },
  "voiceSetup.multiLanguageHint": {
    en: "Speak and transcribe in multiple languages or translate into English, and get names and technical terms right with the dictionary in Voice settings.",
    "zh-CN":
      "支持多语言语音转写或翻译为英文，并可通过语音设置中的词典提高人名和专业术语的识别准确度。",
  },
  "voiceSetup.chooseAnotherModel": {
    en: "Choose another model or language",
    "zh-CN": "选择其他模型或语言",
  },
  "voiceSetup.chooseModel": {
    en: "Choose a model or language",
    "zh-CN": "选择模型或语言",
  },
  "voiceSetup.retryLoadingModels": {
    en: "Retry loading models",
    "zh-CN": "重新加载模型",
  },
  "voiceSetup.cancelDownload": {
    en: "Cancel download",
    "zh-CN": "取消下载",
  },
  "voiceSetup.downloading": {
    en: "Downloading…",
    "zh-CN": "正在下载…",
  },
  "voiceSetup.tryAgain": {
    en: "Try again",
    "zh-CN": "重试",
  },
  "voiceSetup.downloadModel": {
    en: "Download model",
    "zh-CN": "下载模型",
  },
  "voiceSetup.askAdminToDownload": {
    en: "Ask an environment admin to download",
    "zh-CN": "请联系环境管理员下载",
  },
  "voiceSetup.customizeInVoiceSettings": {
    en: "Customize in Voice settings",
    "zh-CN": "在语音设置中自定义",
  },
  "voiceSetup.startDictating": {
    en: "Start dictating",
    "zh-CN": "开始听写",
  },

  // useThreadLifecycle
  "threadLifecycle.unsettleFailedTitle": {
    en: "Failed to un-settle thread",
    "zh-CN": "取消完结会话失败",
  },
  "threadLifecycle.genericError": {
    en: "An error occurred.",
    "zh-CN": "发生错误。",
  },
  "threadLifecycle.wakeFailedTitle": {
    en: "Failed to wake thread",
    "zh-CN": "唤醒会话失败",
  },
  "threadLifecycle.switchCheckoutFailedTitle": {
    en: "Failed to switch checkout",
    "zh-CN": "切换检出分支失败",
  },
  "threadLifecycle.switchCheckoutUpdateFailedTitle": {
    en: "Checkout switched, but the thread could not be updated",
    "zh-CN": "分支已切换，但无法更新会话",
  },
  "threadLifecycle.stopBackgroundWorkFailed": {
    en: "Failed to stop background work.",
    "zh-CN": "停止后台任务失败。",
  },
  "threadLifecycle.threadUnavailable": {
    en: "This thread is no longer available",
    "zh-CN": "此会话已不可用",
  },
  "threadLifecycle.snoozedLeft": {
    en: "Snoozed, {remaining} left",
    "zh-CN": "已延后，剩余 {remaining}",
  },
  "threadLifecycle.snoozed": {
    en: "Snoozed",
    "zh-CN": "已延后",
  },
  "threadLifecycle.waking": {
    en: "Waking...",
    "zh-CN": "正在唤醒…",
  },
  "threadLifecycle.wakeNow": {
    en: "Wake now",
    "zh-CN": "立即唤醒",
  },
  "threadLifecycle.settledAt": {
    en: "Settled {time}",
    "zh-CN": "已完结 · {time}",
  },
  "threadLifecycle.settled": {
    en: "Settled",
    "zh-CN": "已完结",
  },
  "threadLifecycle.unsettling": {
    en: "Un-settling...",
    "zh-CN": "正在取消完结…",
  },
  "threadLifecycle.unsettle": {
    en: "Un-settle",
    "zh-CN": "取消完结",
  },
  "threadLifecycle.wokeFromSnooze": {
    en: "Woke from snooze",
    "zh-CN": "已从延后状态唤醒",
  },
  "threadLifecycle.dismiss": {
    en: "Dismiss",
    "zh-CN": "忽略",
  },
  "threadLifecycle.settleFailedTitle": {
    en: "Failed to settle thread",
    "zh-CN": "完结会话失败",
  },
  "threadLifecycle.unpinFailedTitle": {
    en: "Failed to unpin thread",
    "zh-CN": "取消置顶会话失败",
  },
  "threadLifecycle.pinFailedTitle": {
    en: "Failed to pin thread",
    "zh-CN": "置顶会话失败",
  },
} as const satisfies MessageCatalog;
