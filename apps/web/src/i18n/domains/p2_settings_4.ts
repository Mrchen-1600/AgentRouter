import type { MessageCatalog } from "../types";

export const p2Settings4Messages = {
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.done": { en: "Done", "zh-CN": "完成" },
  "common.remove": { en: "Remove", "zh-CN": "移除" },
  "common.save": { en: "Save", "zh-CN": "保存" },

  "cloudVoice.openRouterModelAriaLabel": {
    en: "OpenRouter model",
    "zh-CN": "OpenRouter 模型",
  },
  "cloudVoice.searchModelsPlaceholder": {
    en: "Search transcription models",
    "zh-CN": "搜索转写模型",
  },
  "cloudVoice.noModelMatches": {
    en: "No transcription model matches.",
    "zh-CN": "没有匹配的转写模型。",
  },
  "cloudVoice.modelDelisted": {
    en: "OpenRouter no longer lists {model}. Dictation stays off until you choose another model.",
    "zh-CN": "OpenRouter 不再提供 {model}。在您选择其他模型之前，语音听写将保持关闭。",
  },
  "cloudVoice.saveError": {
    en: "Couldn’t save this change. Check your connection and try again.",
    "zh-CN": "无法保存更改，请检查网络连接后重试。",
  },
  "cloudVoice.replaceApiKey": { en: "Replace API key", "zh-CN": "替换 API Key" },
  "cloudVoice.apiKey": { en: "API key", "zh-CN": "API Key" },
  "cloudVoice.companyApiKey": { en: "{company} API key", "zh-CN": "{company} API Key" },
  "cloudVoice.companyApiKeyReference": {
    en: "{company} API key reference",
    "zh-CN": "{company} API Key 引用",
  },
  "cloudVoice.enterApiKeyPlaceholder": { en: "Enter API key", "zh-CN": "输入 API Key" },
  "cloudVoice.invalidApiKeyHint": {
    en: "Enter an API key, not a URL or secret reference.",
    "zh-CN": "请输入 API Key，而不是 URL 或密钥引用。",
  },
  "cloudVoice.updatingKeyKeepsEnabled": {
    en: "Updating the key keeps dictation enabled.",
    "zh-CN": "更新密钥后将保持语音听写处于启用状态。",
  },
  "cloudVoice.leaveBlankToKeepKey": {
    en: "Leave blank to keep the saved key.",
    "zh-CN": "留空以保留已保存的密钥。",
  },
  "cloudVoice.anyoneCanBillKey": {
    en: "Anyone with dictation access to {environment} can bill this key.",
    "zh-CN": "任何拥有 {environment} 语音听写权限的人都将使用此密钥计费。",
  },
  "cloudVoice.removeKeyTitle": {
    en: "Remove the {company} key?",
    "zh-CN": "移除 {company} 密钥？",
  },
  "cloudVoice.manageOpenRouterTitle": {
    en: "Manage OpenRouter dictation",
    "zh-CN": "管理 OpenRouter 语音听写",
  },
  "cloudVoice.manageCompanyKeyTitle": {
    en: "Manage {company} key",
    "zh-CN": "管理 {company} 密钥",
  },
  "cloudVoice.useForDictationTitle": {
    en: "Use {name} for dictation?",
    "zh-CN": "使用 {name} 进行语音听写？",
  },
  "cloudVoice.removeKeyDescription": {
    en: "Everyone using {name} for dictation on {environment} will lose access.",
    "zh-CN": "在 {environment} 上使用 {name} 进行语音听写的所有用户都将失去访问权限。",
  },
  "cloudVoice.anyoneCanUseKey": {
    en: "Anyone with dictation access to {environment} can use this API key.",
    "zh-CN": "任何拥有 {environment} 语音听写权限的人都可以使用此 API Key。",
  },
  "cloudVoice.connectToContinue": {
    en: "Connect to {environment} with dictation access to continue.",
    "zh-CN": "请连接到具有语音听写权限的 {environment} 以继续。",
  },
  "cloudVoice.retryLoadingKey": {
    en: "Retry loading API key",
    "zh-CN": "重试加载 API Key",
  },
  "cloudVoice.updateEnvironmentForOpenRouter": {
    en: "Update {environment} to use OpenRouter dictation.",
    "zh-CN": "请更新 {environment} 以使用 OpenRouter 语音听写。",
  },
  "cloudVoice.checkingApiKey": {
    en: "Checking for an API key…",
    "zh-CN": "正在检查 API Key…",
  },
  "cloudVoice.modelLabel": { en: "Model", "zh-CN": "模型" },
  "cloudVoice.retryLoadingModels": { en: "Retry loading models", "zh-CN": "重试加载模型" },
  "cloudVoice.loadingModels": {
    en: "Loading transcription models…",
    "zh-CN": "正在加载转写模型…",
  },
  "cloudVoice.askAdminForKey": {
    en: "Ask an administrator on {environment} to add an API key.",
    "zh-CN": "请联系 {environment} 的管理员添加 API Key。",
  },
  "cloudVoice.usesSavedKeyDeviceOnly": {
    en: "Uses the API key saved on {environment}. This choice applies only to this device.",
    "zh-CN": "使用保存在 {environment} 上的 API Key。此选择仅适用于当前设备。",
  },
  "cloudVoice.deviceOnlyChooseOff": {
    en: "This choice applies only to this device. Choose Off to stop sharing.",
    "zh-CN": "此选择仅适用于当前设备。选择“关闭”即可停止共享。",
  },
  "cloudVoice.removeKeyTrigger": { en: "Remove key…", "zh-CN": "移除密钥…" },
  "cloudVoice.removeKeyConfirm": { en: "Remove key", "zh-CN": "移除密钥" },
  "cloudVoice.saveAndEnable": { en: "Save and enable", "zh-CN": "保存并启用" },
  "cloudVoice.saveKey": { en: "Save key", "zh-CN": "保存密钥" },
  "cloudVoice.useProvider": { en: "Use {name}", "zh-CN": "使用 {name}" },

  "micTest.unavailable": {
    en: "Microphone testing is unavailable in this browser. Use HTTPS or the desktop app.",
    "zh-CN": "当前浏览器不支持麦克风测试，请使用 HTTPS 或桌面端应用。",
  },
  "micTest.noAudio": {
    en: "No audio was recorded. Try again.",
    "zh-CN": "未录制到音频，请重试。",
  },
  "micTest.recordError": {
    en: "Could not record microphone audio. Try again.",
    "zh-CN": "无法录制麦克风音频，请重试。",
  },
  "micTest.disconnected": {
    en: "The microphone disconnected.",
    "zh-CN": "麦克风已断开连接。",
  },
  "micTest.accessError": {
    en: "Could not access the microphone.",
    "zh-CN": "无法访问麦克风。",
  },
  "micTest.testMicrophone": { en: "Test microphone", "zh-CN": "测试麦克风" },
  "micTest.cancelAriaLabel": { en: "Cancel microphone test", "zh-CN": "取消麦克风测试" },
  "micTest.recordingTimeAriaLabel": { en: "Recording time", "zh-CN": "录音时长" },
  "micTest.inputLevelAriaLabel": { en: "Microphone input level", "zh-CN": "麦克风输入音量" },
  "micTest.openingMicrophone": { en: "Opening microphone…", "zh-CN": "正在打开麦克风…" },
  "micTest.stopRecordingAriaLabel": { en: "Stop recording", "zh-CN": "停止录音" },
  "micTest.pauseRecordingAriaLabel": { en: "Pause recording", "zh-CN": "暂停播放录音" },
  "micTest.playRecordingAriaLabel": { en: "Play recording", "zh-CN": "播放录音" },
  "micTest.playbackPositionAriaLabel": {
    en: "Recording playback position",
    "zh-CN": "录音播放进度",
  },
  "micTest.recordAgainAriaLabel": { en: "Record again", "zh-CN": "重新录音" },
  "micTest.playbackError": {
    en: "Could not play this recording. Try recording again.",
    "zh-CN": "无法播放此录音，请重新录制。",
  },

  "projectIcon.title": { en: "Choose project icon", "zh-CN": "选择项目图标" },
  "projectIcon.description": {
    en: "Choose an icon, emoji, or monogram.",
    "zh-CN": "选择图标、Emoji 或字母徽章。",
  },
  "projectIcon.iconTypeAriaLabel": { en: "Icon type", "zh-CN": "图标类型" },
  "projectIcon.tabIcons": { en: "Icons", "zh-CN": "图标" },
  "projectIcon.tabEmoji": { en: "Emoji", "zh-CN": "Emoji" },
  "projectIcon.tabMonogram": { en: "Monogram", "zh-CN": "字母徽章" },
  "projectIcon.colorLabel": { en: "Color", "zh-CN": "颜色" },
  "projectIcon.colorAriaLabel": { en: "Icon color", "zh-CN": "图标颜色" },
  "projectIcon.searchIconsAriaLabel": {
    en: "Search Lucide icons",
    "zh-CN": "搜索 Lucide 图标",
  },
  "projectIcon.searchIconsPlaceholder": {
    en: "Search all Lucide icons",
    "zh-CN": "搜索所有 Lucide 图标",
  },
  "projectIcon.noIconsFound": { en: "No icons found.", "zh-CN": "未找到图标。" },
  "projectIcon.lettersLabel": { en: "Letters", "zh-CN": "字符" },
  "projectIcon.lettersHint": {
    en: "One or two letters or numbers.",
    "zh-CN": "输入 1 到 2 个字母或数字。",
  },
  "projectIcon.pasteEmojiLabel": { en: "Or paste any emoji", "zh-CN": "或粘贴任意 Emoji" },
  "projectIcon.customEmojiAriaLabel": { en: "Custom emoji", "zh-CN": "自定义 Emoji" },
  "projectIcon.pasteEmojiPlaceholder": { en: "Paste an emoji", "zh-CN": "粘贴一个 Emoji" },
  "projectIcon.saveIcon": { en: "Save icon", "zh-CN": "保存图标" },

  "secretProvider.editTitle": { en: "Edit {label}", "zh-CN": "编辑 {label}" },
  "secretProvider.addTitle": {
    en: "Add a 1Password provider",
    "zh-CN": "添加 1Password Provider",
  },
  "secretProvider.description": {
    en: "Provider variables on {environment} can read values from it by name. Values are read with the op CLI on that server when a provider starts.",
    "zh-CN":
      "{environment} 上的 Provider 变量可以按名称从中读取值。启动 Provider 时，该服务器将通过 op CLI 读取这些值。",
  },
  "secretProvider.nameLabel": { en: "Name", "zh-CN": "名称" },
  "secretProvider.namePlaceholder": { en: "Personal", "zh-CN": "个人" },
  "secretProvider.accountLabel": { en: "Account", "zh-CN": "账号" },
  "secretProvider.accountHint": {
    en: "The account shorthand, sign-in address without https://, or ID that op account list shows.",
    "zh-CN": "op account list 显示的账号简称、不含 https:// 的登录地址或 ID。",
  },
  "secretProvider.saveChanges": { en: "Save changes", "zh-CN": "保存更改" },
  "secretProvider.addProvider": { en: "Add provider", "zh-CN": "添加 Provider" },

  "fontPreview.promptSample": {
    en: "Use $frontend-design to fix the flaky test in [surface.test.ts](apps/web/src/terminal/ghostty/surface.test.ts) and align the header with [SettingsPanels.tsx](apps/web/src/components/settings/SettingsPanels.tsx) before shipping.",
    "zh-CN":
      "使用 $frontend-design 修复 [surface.test.ts](apps/web/src/terminal/ghostty/surface.test.ts) 中的不稳定测试，并在发布前将标题栏与 [SettingsPanels.tsx](apps/web/src/components/settings/SettingsPanels.tsx) 对齐。",
  },
  "fontPreview.promptAriaLabel": { en: "Prompt font preview", "zh-CN": "提示词字体预览" },
  "fontPreview.terminalAriaLabel": { en: "Terminal font preview", "zh-CN": "终端字体预览" },

  "scToken.saveCommandLabel": { en: "save {label} token", "zh-CN": "保存 {label} 令牌" },
  "scToken.descriptionBeforeEnvVar": {
    en: "A token saved here is used before ",
    "zh-CN": "此处保存的令牌将优先于 ",
  },
  "scToken.descriptionBetweenEnvAndCli": { en: " and the ", "zh-CN": " 环境变量和 " },
  "scToken.descriptionAfterCli": {
    en: " login, so {label} works without the {cliLabel}. Give it {tokenAccess}. ",
    "zh-CN": " 登录凭据使用，因此无需 {cliLabel} 即可使用 {label}。请为其授予 {tokenAccess} 权限。",
  },
  "scToken.createToken": { en: "Create a token", "zh-CN": "创建令牌" },
  "scToken.hostLabel": { en: "Host", "zh-CN": "主机" },
  "scToken.tokenLabel": { en: "Token", "zh-CN": "令牌" },
  "scToken.tokenAriaLabel": { en: "{label} token", "zh-CN": "{label} 令牌" },
  "scToken.noTokenSaved": {
    en: "No token saved; the server uses {tokenEnvVar} or the {cliName} login.",
    "zh-CN": "尚未保存令牌；服务器将使用 {tokenEnvVar} 或 {cliName} 登录凭据。",
  },
  "scToken.savedForHosts": { en: "Saved for {hosts}.", "zh-CN": "已为 {hosts} 保存。" },

  "scWriting.modeRepoConventionsLabel": {
    en: "Repository conventions",
    "zh-CN": "遵循仓库惯例",
  },
  "scWriting.modeRepoConventionsDescription": {
    en: "In each project, matches recent change descriptions and change request titles.",
    "zh-CN": "在各个项目中，匹配近期的变更说明与变更请求标题风格。",
  },
  "scWriting.modeConventionalCommitsLabel": {
    en: "Conventional Commits",
    "zh-CN": "Conventional Commits",
  },
  "scWriting.modeConventionalCommitsDescription": {
    en: "Use Conventional Commit prefixes and keep change request text concise.",
    "zh-CN": "使用 Conventional Commit 前缀，并保持变更请求文案简洁。",
  },
  "scWriting.modeCustomLabel": { en: "Custom instructions", "zh-CN": "自定义指令" },
  "scWriting.modeCustomDescription": {
    en: "Use your instructions for change descriptions and change requests in every project.",
    "zh-CN": "在所有项目中使用你自定义的变更说明和变更请求指令。",
  },
  "scWriting.sectionTitle": { en: "Writing & review", "zh-CN": "撰写与评审" },
  "scWriting.resetWritingStyleLabel": {
    en: "source control writing style",
    "zh-CN": "源码控制撰写风格",
  },
  "scWriting.writingStyleAriaLabel": {
    en: "Source control writing style",
    "zh-CN": "源码控制撰写风格",
  },
  "scWriting.mixed": { en: "Mixed", "zh-CN": "混合" },
  "scWriting.allInstructionsAriaLabel": {
    en: "Custom source control instructions for all selected environments",
    "zh-CN": "为所有已选环境设置自定义源码控制指令",
  },
  "scWriting.allInstructionsPlaceholder": {
    en: "Write the instructions each selected environment should use.",
    "zh-CN": "输入每个已选环境应使用的指令。",
  },
  "scWriting.applyInstructionsToAll": {
    en: "Apply instructions to all",
    "zh-CN": "将指令应用到全部",
  },
  "scWriting.writeInstructionsForAll": {
    en: "Write custom instructions for all",
    "zh-CN": "为全部环境编写自定义指令",
  },
  "scWriting.customInstructionsPlaceholder": {
    en: "Keep titles concise. Use short bullet points in descriptions.",
    "zh-CN": "保持标题简洁，在说明中使用简短的项目符号列表。",
  },
  "scWriting.customInstructionsAriaLabel": {
    en: "Custom source control writing instructions",
    "zh-CN": "自定义源码控制撰写指令",
  },
  "scWriting.reviewGuidesDescription": {
    en: "Add a Guide tab to pull requests. An agent explains the changes and points out decisions that need review.",
    "zh-CN": "为 PR 添加指南标签页。Agent 将解释变更内容并指出需要评审的决策点。",
  },
  "scWriting.reviewGuidesAriaLabel": { en: "Review guides", "zh-CN": "评审指南" },
  "scWriting.reviewGuideModelDescription": {
    en: "Model that reads a pull request to write its review guide. It reads the change itself over many steps, so a stronger model helps. Off uses the source control writer model.",
    "zh-CN":
      "用于阅读 PR 并撰写评审指南的模型。它会分多步深入阅读变更内容，使用更强的模型效果更好。关闭时将使用源码控制撰写模型。",
  },
  "scWriting.connectForReviewGuideModel": {
    en: "Connect an environment to choose its review guide model.",
    "zh-CN": "请先连接环境以选择其评审指南模型。",
  },
  "scWriting.reviewGuideModelAriaLabel": {
    en: "Review guide model",
    "zh-CN": "评审指南模型",
  },
  "scWriting.reviewGuideModelNotSaved": {
    en: "Review guide model not saved",
    "zh-CN": "未能保存评审指南模型",
  },
  "scWriting.separateReviewGuideModelAriaLabel": {
    en: "Use a separate review guide model",
    "zh-CN": "使用独立的评审指南模型",
  },
  "scWriting.reviewGuideInstructionsDescription": {
    en: "Your preferences for review guides: what to show first, dwell on, or skip. The guide's format and coverage stay the same.",
    "zh-CN":
      "你对评审指南的偏好：优先展示什么、重点分析什么或跳过什么。指南的整体格式与覆盖范围保持不变。",
  },
  "scWriting.resetReviewGuideInstructionsLabel": {
    en: "review guide instructions",
    "zh-CN": "评审指南指令",
  },
  "scWriting.reviewGuideInstructionsAriaLabel": {
    en: "Review guide instructions",
    "zh-CN": "评审指南指令",
  },
  "scWriting.reviewGuideInstructionsMixedPlaceholder": {
    en: "Mixed. Enter instructions to apply to all selected targets.",
    "zh-CN": "当前为混合值。输入指令以应用到所有已选目标。",
  },
  "scWriting.reviewGuideInstructionsPlaceholder": {
    en: "Show service interfaces before implementations. Skip test files unless they change behavior. Keep summaries to two sentences.",
    "zh-CN": "先展示服务接口再展示实现；除非改变行为否则跳过测试文件；摘要控制在两句话以内。",
  },
  "scWriting.followTemplatesDescription": {
    en: "Use the repository's template for change request descriptions when available.",
    "zh-CN": "如果仓库提供了变更请求模板，则在生成说明时优先使用。",
  },
  "scWriting.resetFollowTemplatesLabel": {
    en: "change request templates",
    "zh-CN": "变更请求模板",
  },
  "scWriting.followTemplatesAriaLabel": {
    en: "Follow change request templates",
    "zh-CN": "遵循变更请求模板",
  },
  "scWriting.writerModelDescription": {
    en: "Model for source control text and branch or bookmark names. When disabled, use the text generation model configured for this environment.",
    "zh-CN": "用于生成源码控制文案以及分支或书签名称的模型。禁用时将使用该环境配置的文本生成模型。",
  },
  "scWriting.connectForWriterModel": {
    en: "Connect an environment to choose its source control writer model.",
    "zh-CN": "请先连接环境以选择其源码控制撰写模型。",
  },
  "scWriting.noTextGenerationProviders": {
    en: "No text generation providers available.",
    "zh-CN": "没有可用的文本生成 Provider。",
  },
  "scWriting.writerModelAriaLabel": {
    en: "Source control writer model",
    "zh-CN": "源码控制撰写模型",
  },
  "scWriting.writerModelNotSaved": {
    en: "Source control writer model not saved",
    "zh-CN": "未能保存源码控制撰写模型",
  },
  "scWriting.separateWriterModelAriaLabel": {
    en: "Use a separate source control writer model",
    "zh-CN": "使用独立的源码控制撰写模型",
  },

  "speechLang.autoDetect": { en: "Auto-detect", "zh-CN": "自动检测" },
  "speechLang.unavailable": { en: "{language} unavailable", "zh-CN": "{language}（不可用）" },
  "speechLang.effectiveWithUnavailable": {
    en: "{effective} ({unavailable})",
    "zh-CN": "{effective}（{unavailable}）",
  },
  "speechLang.autoWithEffective": { en: "Auto ({effective})", "zh-CN": "自动（{effective}）" },
  "speechLang.ariaLabel": { en: "Transcription language", "zh-CN": "转写语言" },
  "speechLang.auto": { en: "Auto", "zh-CN": "自动" },

  "themeSettings.variantsGroupAriaLabel": {
    en: "Light and dark theme variants",
    "zh-CN": "浅色和深色主题变体",
  },
  "themeSettings.modeSystem": { en: "System", "zh-CN": "跟随系统" },
  "themeSettings.modeLight": { en: "Light", "zh-CN": "浅色" },
  "themeSettings.modeDark": { en: "Dark", "zh-CN": "深色" },
  "themeSettings.modeSystemLower": { en: "system", "zh-CN": "跟随系统" },
  "themeSettings.modeLightLower": { en: "light", "zh-CN": "浅色" },
  "themeSettings.modeDarkLower": { en: "dark", "zh-CN": "深色" },
  "themeSettings.modeVariantTooltip": { en: "{mode}: {label}", "zh-CN": "{mode}：{label}" },
  "themeSettings.chooseVariantAriaLabel": {
    en: "Choose {mode} variant, {count} options, currently {label}",
    "zh-CN": "选择{mode}变体，共 {count} 个选项，当前为 {label}",
  },
  "themeSettings.useVariantAriaLabel": {
    en: "Use {mode} variant, currently {label}",
    "zh-CN": "使用{mode}变体，当前为 {label}",
  },
  "themeSettings.useOptionForMode": {
    en: "Use {label} for {mode} mode",
    "zh-CN": "将 {label} 用于{mode}模式",
  },
  "themeSettings.useOptionForModeActive": {
    en: "Use {label} for {mode} mode, currently active",
    "zh-CN": "将 {label} 用于{mode}模式，当前已启用",
  },
  "themeSettings.useCollectionVariantAriaLabel": {
    en: "Use {collection}, {label} variant",
    "zh-CN": "使用 {collection}（{label} 变体）",
  },
  "themeSettings.useCollectionVariantActiveAriaLabel": {
    en: "Use {collection}, {label} variant, currently active",
    "zh-CN": "使用 {collection}（{label} 变体），当前已启用",
  },
  "themeSettings.useThemeAriaLabel": { en: "Use {label} theme", "zh-CN": "使用 {label} 主题" },
  "themeSettings.useThemeActiveAriaLabel": {
    en: "Use {label} theme, currently active",
    "zh-CN": "使用 {label} 主题，当前已启用",
  },
  "themeSettings.duplicateThemeAriaLabel": { en: "Duplicate {label}", "zh-CN": "复制 {label}" },
  "themeSettings.duplicateTheme": { en: "Duplicate theme", "zh-CN": "复制主题" },
  "themeSettings.editThemeAriaLabel": { en: "Edit {label}", "zh-CN": "编辑 {label}" },
  "themeSettings.editTheme": { en: "Edit theme", "zh-CN": "编辑主题" },
  "themeSettings.exportThemeAriaLabel": { en: "Export {label}", "zh-CN": "导出 {label}" },
  "themeSettings.exportThemeFile": { en: "Export theme file", "zh-CN": "导出主题文件" },
  "themeSettings.removeCollectionAriaLabel": {
    en: "Remove themes from {collection}",
    "zh-CN": "从 {collection} 中移除主题",
  },
  "themeSettings.removeThemeAriaLabel": { en: "Remove {label}", "zh-CN": "移除 {label}" },
  "themeSettings.removeThemes": { en: "Remove themes", "zh-CN": "移除主题" },
  "themeSettings.removeTheme": { en: "Remove theme", "zh-CN": "移除主题" },
  "themeSettings.cardTooltipCollection": {
    en: "Use the first variants for light and dark",
    "zh-CN": "将首个浅色和深色变体设为默认",
  },
  "themeSettings.cardTooltipBoth": {
    en: "Use for both light and dark",
    "zh-CN": "同时用于浅色和深色模式",
  },
  "themeSettings.cardTooltipSingle": {
    en: "Use for {mode} mode only",
    "zh-CN": "仅用于{mode}模式",
  },
  "themeSettings.saveFailureTitle": {
    en: "Couldn’t save theme selection",
    "zh-CN": "无法保存主题选择",
  },
  "themeSettings.removeFailureTitle": {
    en: "Couldn’t remove theme",
    "zh-CN": "无法移除主题",
  },
  "themeSettings.tryAgain": { en: "Try again.", "zh-CN": "请重试。" },
  "themeSettings.appearanceModeAriaLabel": { en: "Appearance mode", "zh-CN": "外观模式" },
  "themeSettings.followSystemAriaLabel": {
    en: "Follow the system appearance",
    "zh-CN": "跟随系统外观",
  },
  "themeSettings.useModeAriaLabel": { en: "Use {mode} mode", "zh-CN": "使用{mode}模式" },
  "themeSettings.copySeedName": { en: "{label} copy", "zh-CN": "{label} 副本" },
  "themeSettings.createTheme": { en: "Create theme", "zh-CN": "创建主题" },
  "themeSettings.addTheme": { en: "Add theme", "zh-CN": "添加主题" },
  "themeSettings.themeUpdatedTitle": { en: "{label} updated", "zh-CN": "已更新 {label}" },
  "themeSettings.themeAddedTitle": { en: "{label} added", "zh-CN": "已添加 {label}" },
  "themeSettings.themesUpdatedTitle": {
    en: "{count} themes updated",
    "zh-CN": "已更新 {count} 个主题",
  },
  "themeSettings.themesAddedTitle": {
    en: "{count} themes added",
    "zh-CN": "已添加 {count} 个主题",
  },
  "themeSettings.nowModeTheme": {
    en: "It’s now your {mode} theme.",
    "zh-CN": "现已设为你的{mode}主题。",
  },
  "themeSettings.nowActive": { en: "It’s now active.", "zh-CN": "现已启用。" },
  "themeSettings.removeCollectionDialogTitle": {
    en: "Remove themes from “{label}”?",
    "zh-CN": "要从“{label}”中移除主题吗？",
  },
  "themeSettings.removeThemeDialogTitle": {
    en: "Remove “{label}”?",
    "zh-CN": "要移除“{label}”吗？",
  },
  "themeSettings.removeCollectionDialogDescription": {
    en: "Select the variants you want to remove. You can restore them by importing the extension again.",
    "zh-CN": "选择要移除的主题变体。你可以随时重新导入该扩展来恢复它们。",
  },
  "themeSettings.removeThemeDialogDescription": {
    en: "You can bring it back anytime by importing its JSON file.",
    "zh-CN": "你可以随时导入其 JSON 文件来恢复该主题。",
  },
  "themeSettings.removeSelected": { en: "Remove selected", "zh-CN": "移除所选" },
  "themeSettings.removeSelectedCount": {
    en: "Remove selected ({count})",
    "zh-CN": "移除所选（{count}）",
  },

  "threadDetails.description": {
    en: "Choose what the thread details card shows. You can also right-click the card.",
    "zh-CN": "选择会话详情卡片中显示的项目。你也可以右键点击卡片进行设置。",
  },
  "threadDetails.resetLabel": { en: "thread details", "zh-CN": "会话详情" },
  "threadDetails.triggerAriaLabel": {
    en: "Thread details: {enabled} of {total} on",
    "zh-CN": "会话详情：已开启 {enabled}/{total} 项",
  },
  "threadDetails.countOn": {
    en: "{enabled} of {total} on",
    "zh-CN": "已开启 {enabled}/{total} 项",
  },

  "typography.systemDefault": { en: "System default", "zh-CN": "系统默认" },
  "typography.systemMonospace": { en: "System monospace", "zh-CN": "系统等宽字体" },
  "typography.interfaceFontDescription": {
    en: "Everything outside code blocks and the terminal.",
    "zh-CN": "代码块与终端之外的所有界面文本。",
  },
  "typography.interfaceFontSizeLabel": { en: "Interface font size", "zh-CN": "界面字号" },
  "typography.promptFontDescription": {
    en: "Only the box you write prompts in. Mono works well here.",
    "zh-CN": "仅用于提示词输入框，等宽字体在此效果也很好。",
  },
  "typography.promptFontSizeLabel": { en: "Prompt font size", "zh-CN": "提示词字号" },
  "typography.codeFontDescription": {
    en: "Code blocks, diffs, and file previews.",
    "zh-CN": "代码块、Diff 与文件预览。",
  },
  "typography.codeFontSizeLabel": { en: "Code font size", "zh-CN": "代码字号" },
  "typography.terminalFontDescription": {
    en: "Terminal output, independent from code blocks and diffs.",
    "zh-CN": "终端输出字体，独立于代码块和 Diff。",
  },
  "typography.terminalFontSizeLabel": { en: "Terminal font size", "zh-CN": "终端字号" },
  "typography.fontSmoothingDescription": {
    en: "Use thinner grayscale text smoothing instead of the macOS default.",
    "zh-CN": "使用更细腻的灰度字体平滑，而非 macOS 默认渲染。",
  },
  "typography.resetFontSmoothingLabel": { en: "font smoothing", "zh-CN": "字体平滑" },
  "typography.fontSmoothingAriaLabel": { en: "Font smoothing", "zh-CN": "字体平滑" },
  "typography.wordWrapDescription": {
    en: "Wrap long lines in code blocks, diffs, and file previews by default.",
    "zh-CN": "默认在代码块、Diff 和文件预览中自动换行。",
  },
  "typography.resetWordWrapLabel": { en: "word wrapping", "zh-CN": "自动换行" },
  "typography.wordWrapAriaLabel": {
    en: "Wrap code, diffs, and file previews by default",
    "zh-CN": "默认对代码、Diff 和文件预览启用自动换行",
  },
  "typography.separateFontsDescription": {
    en: "Set the prompt, code, and terminal fonts separately instead of one monospace font.",
    "zh-CN": "分别为提示词、代码和终端设置字体，而非共用同一种等宽字体。",
  },
  "typography.separateFontsAriaLabel": { en: "Separate fonts", "zh-CN": "独立设置字体" },
  "typography.monospaceFontTitle": { en: "Monospace font", "zh-CN": "等宽字体" },
  "typography.monospaceFontDescription": {
    en: "Code blocks, diffs, file previews, and the terminal.",
    "zh-CN": "代码块、Diff、文件预览和终端。",
  },
  "typography.sectionTitle": { en: "Typography", "zh-CN": "字体排版" },
  "typography.fontFamilyAriaLabel": { en: "{title} family", "zh-CN": "{title}字体系列" },

  "voice.shortcutAuto": {
    en: "Auto: press to toggle, hold to record",
    "zh-CN": "自动：短按切换，长按录音",
  },
  "voice.shortcutHold": { en: "Hold: record while held", "zh-CN": "按住：按住时录音" },
  "voice.shortcutToggle": {
    en: "Toggle: press to start, press again to stop",
    "zh-CN": "切换：按一次开始，再按一次停止",
  },
  "voice.unloadNever": { en: "Never", "zh-CN": "从不" },
  "voice.unloadImmediately": { en: "Immediately", "zh-CN": "立即" },
  "voice.unloadMin2": { en: "After 2 minutes", "zh-CN": "2 分钟后" },
  "voice.unloadMin5": { en: "After 5 minutes", "zh-CN": "5 分钟后" },
  "voice.unloadMin10": { en: "After 10 minutes", "zh-CN": "10 分钟后" },
  "voice.unloadMin15": { en: "After 15 minutes", "zh-CN": "15 分钟后" },
  "voice.unloadHour1": { en: "After 1 hour", "zh-CN": "1 小时后" },
  "voice.badgeRecommended": { en: "Recommended", "zh-CN": "推荐" },
  "voice.badgeRecommendedTooltip": {
    en: "A good default pick for the languages it covers.",
    "zh-CN": "在其支持的语言范围内表现均衡的默认推荐。",
  },
  "voice.badgeLivePreview": { en: "Live preview", "zh-CN": "实时预览" },
  "voice.badgeLivePreviewTooltip": {
    en: "Shows words in your draft as you speak, before the recording finishes.",
    "zh-CN": "在录音结束前，边说边将识别结果实时显示在草稿中。",
  },
  "voice.badgeTranslate": { en: "Translate", "zh-CN": "翻译" },
  "voice.badgeTranslateTooltip": {
    en: "Can write English text from speech in another language. Turn on Translate to English to use it.",
    "zh-CN": "可将其他语言的语音直接输出为英文文本。开启“翻译为英文”即可使用。",
  },
  "voice.languagesCount": { en: "{count} languages", "zh-CN": "{count} 种语言" },
  "voice.downloadProgressAriaLabel": {
    en: "{name} download progress",
    "zh-CN": "{name} 下载进度",
  },
  "voice.verifyingDownload": { en: "Verifying download…", "zh-CN": "正在校验下载…" },
  "voice.downloadedPercent": { en: "{percent}% downloaded", "zh-CN": "已下载 {percent}%" },
  "voice.cancelDownloadAriaLabel": {
    en: "Cancel {name} download",
    "zh-CN": "取消下载 {name}",
  },
  "voice.download": { en: "Download", "zh-CN": "下载" },
  "voice.selected": { en: "Selected", "zh-CN": "已选择" },
  "voice.useModel": { en: "Use model", "zh-CN": "使用模型" },
  "voice.deleteModelAriaLabel": { en: "Delete {name}", "zh-CN": "删除 {name}" },
  "voice.dictionaryPlaceholder": {
    en: "Add words or phrases, separated by commas or line breaks",
    "zh-CN": "添加词语或短语，用逗号或换行分隔",
  },
  "voice.dictionaryAddAriaLabel": {
    en: "Add a word or phrase to the {label}",
    "zh-CN": "向{label}添加词语或短语",
  },
  "voice.add": { en: "Add", "zh-CN": "添加" },
  "voice.dictionaryEntriesAriaLabel": { en: "{label} entries", "zh-CN": "{label}词条" },
  "voice.aliasForAriaLabel": { en: "Alias for {term}", "zh-CN": "{term} 的别名" },
  "voice.misspellingPlaceholder": { en: "Misspelling", "zh-CN": "易错拼写" },
  "voice.addAliasForAriaLabel": {
    en: "Add an alias for {term}",
    "zh-CN": "为 {term} 添加别名",
  },
  "voice.alias": { en: "Alias", "zh-CN": "别名" },
  "voice.removeTermAriaLabel": { en: "Remove {term}", "zh-CN": "移除 {term}" },
  "voice.projectDictionaryTitle": { en: "Project dictionary", "zh-CN": "项目词典" },
  "voice.sharedDictionaryTitle": { en: "Shared dictionary", "zh-CN": "共享词典" },
  "voice.projectDictionaryDescription": {
    en: "Saved with {project} on its environment. Everyone who dictates in this project gets these spellings, along with their own dictionary. Project spellings win when the two overlap.",
    "zh-CN":
      "随 {project} 保存在对应环境中。所有在此项目中使用语音听写的人都会生效这些拼写（并与个人词典合并）；发生冲突时以项目词典为准。",
  },
  "voice.sharedDictionaryDescription": {
    en: "Saved on the environment and used in every project there, along with each person’s own dictionary. Pick a project above to limit these words to one project.",
    "zh-CN":
      "保存在环境中并作用于该环境下的所有项目（与个人词典合并）。如需仅作用于单个项目，请在上方选择具体项目。",
  },
  "voice.entryCountSingular": { en: "{count} entry", "zh-CN": "{count} 条词条" },
  "voice.entryCountPlural": { en: "{count} entries", "zh-CN": "{count} 条词条" },
  "voice.projectDictionaryLabel": { en: "project dictionary", "zh-CN": "项目词典" },
  "voice.sharedDictionaryLabel": { en: "shared dictionary", "zh-CN": "共享词典" },
  "voice.cleanupModelNotSaved": {
    en: "Cleanup model not saved",
    "zh-CN": "未能保存润色模型",
  },
  "voice.cleanupModelTitle": { en: "Cleanup model", "zh-CN": "润色模型" },
  "voice.thisEnvironment": { en: "this environment", "zh-CN": "此环境" },
  "voice.cleanupModelDedicatedDescription": {
    en: "Drafts on {environment} use this model for cleanup instead of the environment’s text generation model.",
    "zh-CN": "{environment} 上的草稿将使用此模型进行润色，而不是使用该环境的文本生成模型。",
  },
  "voice.cleanupModelDefaultDescription": {
    en: "Cleanup currently uses the text generation model on {environment}. Pick another model if you want a cheaper or faster one.",
    "zh-CN":
      "润色当前使用 {environment} 上的文本生成模型。如需更低成本或更快的模型，可在此另行选择。",
  },
  "voice.resetCleanupModelLabel": { en: "cleanup model", "zh-CN": "润色模型" },
  "voice.connectEnvironmentFirst": {
    en: "Connect an environment first.",
    "zh-CN": "请先连接环境。",
  },
  "voice.noProvidersAvailable": {
    en: "No providers available.",
    "zh-CN": "没有可用的 Provider。",
  },
  "voice.loadModelsError": {
    en: "Could not load transcription models",
    "zh-CN": "无法加载转写模型",
  },
  "voice.hardwareTitle": { en: "Hardware", "zh-CN": "硬件加速" },
  "voice.hardwareDescription": {
    en: "Auto uses the environment’s GPU when it has one.",
    "zh-CN": "设为“自动”时，若环境具备 GPU 将自动启用。",
  },
  "voice.changeHardwareError": {
    en: "Could not change transcription hardware",
    "zh-CN": "无法更改转写硬件",
  },
  "voice.hardwareAriaLabel": { en: "Transcription hardware", "zh-CN": "转写硬件" },
  "voice.selectedGpu": { en: "Selected GPU", "zh-CN": "已选 GPU" },
  "voice.unloadModelTitle": { en: "Unload model", "zh-CN": "卸载模型" },
  "voice.unloadModelDescription": {
    en: "Release the model’s memory on the environment after it sits idle.",
    "zh-CN": "模型空闲一段时间后，自动释放环境上的内存。",
  },
  "voice.changeUnloadError": {
    en: "Could not change when the model unloads",
    "zh-CN": "无法更改模型卸载时间",
  },
  "voice.sortSmallest": { en: "Smallest download", "zh-CN": "体积最小" },
  "voice.sortBestAccuracy": {
    en: "Best {language} accuracy",
    "zh-CN": "{language} 准确率最高",
  },
  "voice.sortFastest": { en: "Fastest transcription", "zh-CN": "转写速度最快" },
  "voice.environmentCannotTranscribe": {
    en: "This environment can’t transcribe audio: {reason}.",
    "zh-CN": "此环境无法转写音频：{reason}。",
  },
  "voice.modelBrowserHint": {
    en: "Pick languages to see models that support all of them. Accuracy is word or character error rate: lower is better. Speed is the time to transcribe 30 seconds of audio on Handy’s benchmark GPU.",
    "zh-CN":
      "选择语言以筛选同时支持这些语言的模型。准确率以词/字错误率衡量，越低越好；速度表示在 Handy 基准 GPU 上转写 30 秒音频所需的时间。",
  },
  "voice.languagesHeading": { en: "Languages", "zh-CN": "语言" },
  "voice.searchLanguages": { en: "Search languages", "zh-CN": "搜索语言" },
  "voice.browseByLanguageAriaLabel": {
    en: "Browse models by language",
    "zh-CN": "按语言浏览模型",
  },
  "voice.allLanguages": { en: "All languages", "zh-CN": "全部语言" },
  "voice.noLanguagesMatch": { en: "No languages match.", "zh-CN": "没有匹配的语言。" },
  "voice.modelsForLanguages": {
    en: "Models for {languages}",
    "zh-CN": "支持 {languages} 的模型",
  },
  "voice.allModels": { en: "All models", "zh-CN": "全部模型" },
  "voice.searchModelsPlaceholder": { en: "Search models", "zh-CN": "搜索模型" },
  "voice.sortFilterAriaLabel": {
    en: "Sort and filter models: {sort}",
    "zh-CN": "排序和筛选模型：{sort}",
  },
  "voice.sortFilterDownloadedAriaLabel": {
    en: "Sort and filter models: {sort}, downloaded only",
    "zh-CN": "排序和筛选模型：{sort}，仅看已下载",
  },
  "voice.sortBy": { en: "Sort by", "zh-CN": "排序方式" },
  "voice.downloadedOnly": { en: "Downloaded only", "zh-CN": "仅看已下载" },
  "voice.transcriptionModelsAriaLabel": { en: "Transcription models", "zh-CN": "转写模型" },
  "voice.noModelsMatch": { en: "No models match.", "zh-CN": "没有匹配的模型。" },
  "voice.downloadModelError": {
    en: "Could not download the model",
    "zh-CN": "无法下载模型",
  },
  "voice.selectModelError": { en: "Could not select the model", "zh-CN": "无法选择模型" },
  "voice.cancelDownloadError": {
    en: "Could not cancel the download",
    "zh-CN": "无法取消下载",
  },
  "voice.deleteModelError": { en: "Could not delete the model", "zh-CN": "无法删除模型" },
  "voice.testModel": { en: "Test model", "zh-CN": "测试模型" },
  "voice.waitingForEnvironment": {
    en: "Waiting for the environment to connect",
    "zh-CN": "正在等待环境连接",
  },
  "voice.testModelHint": {
    en: "Say a sentence in the language above. Cleanup is skipped, so you see exactly what the model heard. The transcript stays on this page.",
    "zh-CN":
      "用上方所选语言说一句话。测试时会跳过润色，以便直接查看模型的原始识别结果。转写内容仅保留在本页。",
  },
  "voice.closeModelTestAriaLabel": { en: "Close model test", "zh-CN": "关闭模型测试" },
  "voice.testTranscriptAriaLabel": { en: "Test transcript", "zh-CN": "测试转写结果" },
  "voice.noSpeechRecognized": {
    en: "No speech recognized. Try again.",
    "zh-CN": "未识别到语音，请重试。",
  },
  "voice.selectedMicUnavailable": {
    en: "Selected microphone (unavailable)",
    "zh-CN": "已选麦克风（不可用）",
  },
  "voice.manageOpenRouter": { en: "Manage OpenRouter", "zh-CN": "管理 OpenRouter" },
  "voice.manageKey": { en: "Manage key", "zh-CN": "管理密钥" },
  "voice.inputSectionTitle": { en: "Input", "zh-CN": "输入" },
  "voice.microphoneTitle": { en: "Microphone", "zh-CN": "麦克风" },
  "voice.microphoneDescription": {
    en: "System default follows your operating system. Record a ten-second test and play it back here. Test audio stays on this device and is never transcribed.",
    "zh-CN":
      "“系统默认”会跟随操作系统设置。你可以在此录制一段 10 秒的测试音频并回放；测试音频仅保留在当前设备，不会被转写。",
  },
  "voice.refreshMicrophonesAriaLabel": {
    en: "Refresh microphones",
    "zh-CN": "刷新麦克风列表",
  },
  "voice.dictationShortcutTitle": { en: "Dictation shortcut", "zh-CN": "语音听写快捷键" },
  "voice.dictationShortcutDescription": {
    en: "How the dictation shortcut starts and stops recording.",
    "zh-CN": "设置语音听写快捷键开始与停止录音的方式。",
  },
  "voice.dictationShortcutAriaLabel": {
    en: "Dictation shortcut mode",
    "zh-CN": "语音听写快捷键模式",
  },
  "voice.transcriptionSectionTitle": { en: "Transcription", "zh-CN": "语音转写" },
  "voice.transcribeWith": { en: "Transcribe with", "zh-CN": "转写服务" },
  "voice.transcribeUseShort": { en: "Use", "zh-CN": "使用" },
  "voice.chosenEnvUnavailable": {
    en: "Chosen environment (unavailable)",
    "zh-CN": "已选环境（不可用）",
  },
  "voice.off": { en: "Off", "zh-CN": "关闭" },
  "voice.viaEnvironment": { en: " via {environment}", "zh-CN": "（经由 {environment}）" },
  "voice.unavailableEnvironment": {
    en: "unavailable environment",
    "zh-CN": "不可用的环境",
  },
  "voice.onAnEnvironment": { en: "On an environment", "zh-CN": "在环境上运行" },
  "voice.cloudViaEnvironment": {
    en: "Cloud via {environment}",
    "zh-CN": "云端（经由 {environment}）",
  },
  "voice.providerViaEnvironmentAriaLabel": {
    en: "{provider} via {environment}",
    "zh-CN": "{provider}（经由 {environment}）",
  },
  "voice.chosenEnvUnsupported": {
    en: "{environment} can’t transcribe audio locally. Choose a different destination.",
    "zh-CN": "{environment} 无法在本地转写音频，请选择其他转写目标。",
  },
  "voice.languageTitle": { en: "Language", "zh-CN": "语言" },
  "voice.languageCloudDescription": {
    en: "The cloud provider can detect your language automatically.",
    "zh-CN": "云端 Provider 支持自动检测你的语言。",
  },
  "voice.languageModelAutoDescription": {
    en: "{model} detects the language automatically.",
    "zh-CN": "{model} 支持自动检测语言。",
  },
  "voice.languageModelFixedDescription": {
    en: "{model} uses one fixed language.",
    "zh-CN": "{model} 仅使用单一固定语言。",
  },
  "voice.languageChooseEnvDescription": {
    en: "Choose an environment above to see the languages its transcription model supports.",
    "zh-CN": "请在上方选择一个环境，以查看其转写模型支持的语言。",
  },
  "voice.translateToEnglishTitle": { en: "Translate to English", "zh-CN": "翻译为英文" },
  "voice.translateToEnglishDescription": {
    en: "Speak any language and get English text.",
    "zh-CN": "说任意语言并直接输出英文文本。",
  },
  "voice.transcriptionOptionsTitle": { en: "Transcription options", "zh-CN": "转写选项" },
  "voice.silenceFilteringTitle": { en: "Silence filtering", "zh-CN": "静音过滤" },
  "voice.silenceFilteringOpenAi": {
    en: "OpenAI handles silence automatically.",
    "zh-CN": "OpenAI 会自动处理静音片段。",
  },
  "voice.silenceFilteringDescription": {
    en: "Skip silence and other non-speech audio before transcription, keeping a short buffer so words aren’t cut off.",
    "zh-CN": "转写前跳过静音和非语音片段，并保留短暂缓冲以防词语被截断。",
  },
  "voice.removeFillerWordsTitle": { en: "Remove filler words", "zh-CN": "移除语气词" },
  "voice.removeFillerWordsDescription": {
    en: "Remove filler words like “um” and “uh” from transcripts.",
    "zh-CN": "从转写文本中移除类似“嗯”“呃”等语气词。",
  },
  "voice.dictionaryTitle": { en: "Dictionary", "zh-CN": "个人词典" },
  "voice.dictionaryDescription": {
    en: "Names and terms transcription should spell your way, saved on this device. Add an alias when it keeps hearing a term wrong. The name of the project you dictate in is also sent as a hint.",
    "zh-CN":
      "保存于当前设备的专属名称与术语拼写表。如果某个词经常被识别错误，可为其添加别名。当前语音听写所在项目的名称也会作为提示发送。",
  },
  "voice.dictionaryLabel": { en: "dictionary", "zh-CN": "词典" },
  "voice.cleanupSectionTitle": { en: "Cleanup", "zh-CN": "文本润色" },
  "voice.cleanupEnableTitle": {
    en: "Clean up transcripts with a provider",
    "zh-CN": "使用 Provider 润色转写文本",
  },
  "voice.cleanupEnableDescription": {
    en: "Sends the transcript and nearby draft text to the text generation provider on the draft’s environment to fix punctuation, numbers, and spoken corrections. Sends text only; off by default.",
    "zh-CN":
      "将转写结果和附近的草稿文本发送至草稿所在环境的文本生成 Provider，用于修正标点、数字和口语更正。仅发送纯文本，默认关闭。",
  },
  "voice.cleanupInstructionsTitle": { en: "Cleanup instructions", "zh-CN": "润色指令" },
  "voice.cleanupInstructionsDescription": {
    en: "Use the built-in instructions or write your own.",
    "zh-CN": "使用内置指令或编写你自己的指令。",
  },
  "voice.builtIn": { en: "Built-in", "zh-CN": "内置" },
  "voice.custom": { en: "Custom", "zh-CN": "自定义" },
  "voice.customCleanupInstructionsAriaLabel": {
    en: "Custom cleanup instructions",
    "zh-CN": "自定义润色指令",
  },
  "voice.correctionCueTitle": { en: "Correction cue", "zh-CN": "更正提示词" },
  "voice.correctionCueDescription": {
    en: "The word or phrase you say to flag a correction, like “sorry” or “scratch that”. Cleanup applies the correction only where one is meant, and hears the cue as a hint.",
    "zh-CN":
      "用于标记口语更正的词语或短语，例如“不对”或“重新说”。润色功能会将其作为提示，仅在确实需要更正时应用修改。",
  },
  "voice.correctionCuePlaceholder": { en: "sorry", "zh-CN": "不对" },
} as const satisfies MessageCatalog;
