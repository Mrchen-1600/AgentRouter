import type { MessageCatalog } from "../types";

export const p2Settings3Messages = {
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.back": { en: "Back", "zh-CN": "上一步" },
  "common.next": { en: "Next", "zh-CN": "下一步" },
  "common.done": { en: "Done", "zh-CN": "完成" },
  "common.close": { en: "Close", "zh-CN": "关闭" },
  "common.edit": { en: "Edit", "zh-CN": "编辑" },
  "common.more": { en: "More", "zh-CN": "更多" },
  "common.remove": { en: "Remove", "zh-CN": "移除" },
  "common.retry": { en: "Retry", "zh-CN": "重试" },
  "common.copied": { en: "Copied", "zh-CN": "已复制" },

  "addProvider.validation.idRequired": {
    en: "Instance ID is required.",
    "zh-CN": "实例 ID 为必填项。",
  },
  "addProvider.validation.idTooLong": {
    en: "Instance ID must be 64 characters or fewer.",
    "zh-CN": "实例 ID 不能超过 64 个字符。",
  },
  "addProvider.validation.idPattern": {
    en: "Instance ID must start with a letter and use only letters, digits, '-', or '_'.",
    "zh-CN": "实例 ID 必须以字母开头，且仅能包含字母、数字、“-”或“_”。",
  },
  "addProvider.validation.idExists": {
    en: "An instance named '{id}' already exists.",
    "zh-CN": "名为“{id}”的实例已存在。",
  },
  "addProvider.validation.executableRequired": {
    en: "Executable is required.",
    "zh-CN": "可执行文件为必填项。",
  },
  "addProvider.validation.selectOrManualAcp": {
    en: "Select an ACP or configure one manually.",
    "zh-CN": "请选择一个 ACP 或手动配置。",
  },
  "addProvider.workspaceLabel": {
    en: "{driver} Workspace",
    "zh-CN": "{driver} 工作区",
  },
  "addProvider.localAcpCommand": {
    en: "Local ACP command",
    "zh-CN": "本地 ACP 命令",
  },
  "addProvider.toast.addFailedTitle": {
    en: "Could not add provider instance",
    "zh-CN": "无法添加 Provider 实例",
  },
  "addProvider.toast.addFailedFallback": {
    en: "The settings update failed.",
    "zh-CN": "设置更新失败。",
  },
  "addProvider.toast.addedTitle": {
    en: "Provider instance added",
    "zh-CN": "已添加 Provider 实例",
  },
  "addProvider.toast.addedDescription": {
    en: "{driver} instance '{instanceId}' was added.",
    "zh-CN": "已添加 {driver} 实例“{instanceId}”。",
  },
  "addProvider.title": {
    en: "Add provider",
    "zh-CN": "添加 Provider",
  },
  "addProvider.description": {
    en: "Add an account or configure a provider on {environmentLabel}.",
    "zh-CN": "在 {environmentLabel} 上添加账号或配置 Provider。",
  },
  "addProvider.providerHeading": {
    en: "Provider",
    "zh-CN": "Provider",
  },
  "addProvider.showLess": {
    en: "Show less",
    "zh-CN": "收起",
  },
  "addProvider.showMore": {
    en: "Show more",
    "zh-CN": "显示更多",
  },
  "addProvider.moreProvidersAriaLabel": {
    en: "More providers",
    "zh-CN": "更多 Provider",
  },
  "addProvider.orChooseAcpRegistry": {
    en: "Or choose from ACP Registry",
    "zh-CN": "或从 ACP Registry 中选择",
  },
  "addProvider.enterManually": {
    en: "Enter manually",
    "zh-CN": "手动输入",
  },
  "addProvider.localAcpDescription": {
    en: "Run an installed ACP executable on {environmentLabel}.",
    "zh-CN": "在 {environmentLabel} 上运行已安装的 ACP 可执行文件。",
  },
  "addProvider.manualAcpDescription": {
    en: "Enter an official registry ID and any local executable or auth override.",
    "zh-CN": "输入官方 Registry ID 及任意本地可执行文件或认证覆盖项。",
  },
  "addProvider.searchRegistry": {
    en: "Search registry",
    "zh-CN": "搜索 Registry",
  },
  "addProvider.openDocsAriaLabel": {
    en: "Open documentation for {name} ({id})",
    "zh-CN": "打开 {name}（{id}）的文档",
  },
  "addProvider.docsLink": {
    en: "Docs",
    "zh-CN": "文档",
  },
  "addProvider.openSourceAriaLabel": {
    en: "Open source for {name} ({id})",
    "zh-CN": "打开 {name}（{id}）的源码",
  },
  "addProvider.sourceLink": {
    en: "Source",
    "zh-CN": "源码",
  },
  "addProvider.labelField": {
    en: "Label",
    "zh-CN": "名称",
  },
  "addProvider.labelDescription": {
    en: "Shown in the provider list.",
    "zh-CN": "显示在 Provider 列表中。",
  },
  "addProvider.labelPlaceholder": {
    en: "e.g. Work",
    "zh-CN": "例如：工作",
  },
  "addProvider.instanceIdField": {
    en: "Instance ID",
    "zh-CN": "实例 ID",
  },
  "addProvider.instanceIdDescription": {
    en: "Letters, digits, '-', or '_'.",
    "zh-CN": "支持字母、数字、“-”或“_”。",
  },
  "addProvider.accentColorField": {
    en: "Accent color",
    "zh-CN": "强调色",
  },
  "addProvider.accentColorDescription": {
    en: "Optional marker shown in the picker.",
    "zh-CN": "选择器中显示的可选颜色标记。",
  },
  "addProvider.noRequiredConfig": {
    en: "This driver has no required configuration. You can add the instance now.",
    "zh-CN": "此驱动无需必填配置，现在即可添加实例。",
  },
  "addProvider.configureManually": {
    en: "Configure manually",
    "zh-CN": "手动配置",
  },
  "addProvider.adding": {
    en: "Adding...",
    "zh-CN": "正在添加...",
  },
  "addProvider.continueToSignIn": {
    en: "Continue to sign-in",
    "zh-CN": "继续登录",
  },
  "addProvider.addInstance": {
    en: "Add instance",
    "zh-CN": "添加实例",
  },

  "captureShortcut.error.prepareFailed": {
    en: "Couldn't prepare the changes. Check Advanced for help.",
    "zh-CN": "无法准备更改。请查看“高级”获取帮助。",
  },
  "captureShortcut.toast.savedTitle": {
    en: "Shortcut saved",
    "zh-CN": "快捷键已保存",
  },
  "captureShortcut.toast.savedDescription": {
    en: "Use {shortcut} from another app.",
    "zh-CN": "在其他应用中使用 {shortcut} 触发捕获。",
  },
  "captureShortcut.error.saveFailed": {
    en: "Couldn't save your shortcut. Review the changes and try again.",
    "zh-CN": "无法保存快捷键。请检查更改后重试。",
  },
  "captureShortcut.label": {
    en: "Shortcut",
    "zh-CN": "快捷键",
  },
  "captureShortcut.recordingHint": {
    en: "Press your shortcut. Esc cancels.",
    "zh-CN": "请按下快捷键，按 Esc 取消。",
  },
  "captureShortcut.result.warning": {
    en: "Saved, but the shortcut needs attention. Check Advanced for help.",
    "zh-CN": "已保存，但快捷键需要处理。请查看“高级”获取帮助。",
  },
  "captureShortcut.result.removed": {
    en: "Shortcut removed.",
    "zh-CN": "快捷键已移除。",
  },
  "captureShortcut.result.installed": {
    en: "Use {shortcut} from another app to capture a window.",
    "zh-CN": "在其他应用中使用 {shortcut} 捕获窗口。",
  },
  "captureShortcut.preview.reviewRemove": {
    en: "Review the change below to remove your shortcut.",
    "zh-CN": "请检查以下更改以移除快捷键。",
  },
  "captureShortcut.preview.reviewInstall": {
    en: "Review the change below, then save your shortcut.",
    "zh-CN": "请检查以下更改，然后保存快捷键。",
  },
  "captureShortcut.preview.nothingToRemove": {
    en: "There's no capture shortcut to remove.",
    "zh-CN": "当前没有可移除的捕获快捷键。",
  },
  "captureShortcut.preview.alreadyConfigured": {
    en: "This shortcut is already set up.",
    "zh-CN": "该快捷键已配置。",
  },
  "captureShortcut.preview.diffAriaLabel": {
    en: "Shortcut changes",
    "zh-CN": "快捷键更改",
  },
  "captureShortcut.preview.backupNote": {
    en: "Only these changes will be saved. We'll keep a backup.",
    "zh-CN": "仅会保存以上更改，并自动保留备份。",
  },
  "captureShortcut.action.saving": {
    en: "Saving…",
    "zh-CN": "正在保存…",
  },
  "captureShortcut.action.save": {
    en: "Save shortcut",
    "zh-CN": "保存快捷键",
  },
  "captureShortcut.action.remove": {
    en: "Remove shortcut",
    "zh-CN": "移除快捷键",
  },
  "captureShortcut.initialPrompt": {
    en: "Allow AgentRouter to read your desktop settings. You'll review any changes here before saving.",
    "zh-CN": "允许 AgentRouter 读取你的桌面设置。保存前你可以在此处检查所有更改。",
  },
  "captureShortcut.action.preparingChanges": {
    en: "Preparing changes…",
    "zh-CN": "正在准备更改…",
  },
  "captureShortcut.action.reviewChanges": {
    en: "Review changes",
    "zh-CN": "查看更改",
  },
  "captureShortcut.status.connecting": {
    en: "Connecting to your desktop…",
    "zh-CN": "正在连接到桌面环境…",
  },
  "captureShortcut.status.restartRequired": {
    en: "Restart AgentRouter to finish connecting your shortcut.",
    "zh-CN": "请重启 AgentRouter 以完成快捷键连接。",
  },
  "captureShortcut.advanced.summary": {
    en: "Advanced",
    "zh-CN": "高级",
  },
  "captureShortcut.advanced.troubleshooting": {
    en: "Troubleshooting",
    "zh-CN": "故障排查",
  },
  "captureShortcut.advanced.settingsFile": {
    en: "Settings file",
    "zh-CN": "配置文件",
  },
  "captureShortcut.advanced.niriIncludes": {
    en: "AgentRouter also reads any files included by this file.",
    "zh-CN": "AgentRouter 也会读取该文件包含的其他文件。",
  },
  "captureShortcut.advanced.linkedTo": {
    en: "Linked to {path}. The link will be kept.",
    "zh-CN": "链接指向 {path}，该符号链接将被保留。",
  },
  "captureShortcut.advanced.chooseDifferentFile": {
    en: "Choose a different file…",
    "zh-CN": "选择其他文件…",
  },
  "captureShortcut.advanced.removeShortcutEllipsis": {
    en: "Remove shortcut…",
    "zh-CN": "移除快捷键…",
  },
  "captureShortcut.advanced.fileHintNiri": {
    en: "Use your desktop's shortcut settings file. A custom --config or NIRI_CONFIG can change its location.",
    "zh-CN": "请使用桌面环境的快捷键配置文件。自定义 --config 或 NIRI_CONFIG 可能会改变其路径。",
  },
  "captureShortcut.advanced.fileHintHyprland": {
    en: "Use your desktop's shortcut settings file. On Omarchy, use your own bindings file, not its defaults.",
    "zh-CN": "请使用桌面环境的快捷键配置文件。在 Omarchy 上请使用你自己的绑定文件，而非默认文件。",
  },
  "captureShortcut.advanced.backupPath": {
    en: "Backup: {path}",
    "zh-CN": "备份：{path}",
  },
  "captureShortcut.advanced.manualSetup": {
    en: "Manual setup",
    "zh-CN": "手动配置",
  },
  "captureShortcut.advanced.manualHintNiri": {
    en: "Paste this inside binds { … } in your Niri config, then save. Change the keys if needed.",
    "zh-CN": "将以下内容粘贴到 Niri 配置文件的 binds { … } 块中并保存。可根据需要修改按键。",
  },
  "captureShortcut.advanced.manualHintHyprland": {
    en: "Add this binding to your Hyprland config, then save. Change the keys if needed.",
    "zh-CN": "将此绑定添加到你的 Hyprland 配置文件中并保存。可根据需要修改按键。",
  },
  "captureShortcut.advanced.copyShortcut": {
    en: "Copy shortcut",
    "zh-CN": "复制快捷键",
  },
  "captureShortcut.advanced.turnOffHint": {
    en: "Turn capture off in AgentRouter to stop it. Remove the shortcut from {desktop} to free up the keys.",
    "zh-CN": "在 AgentRouter 中关闭捕获功能即可停止使用；在 {desktop} 中移除该快捷键即可释放按键。",
  },
  "captureShortcut.advanced.confirmAdded": {
    en: "I've added the shortcut",
    "zh-CN": "我已添加快捷键",
  },

  "deviceSources.status.loading": {
    en: "Loading",
    "zh-CN": "加载中",
  },
  "deviceSources.status.deviceListIncomplete": {
    en: "Device list may be incomplete",
    "zh-CN": "设备列表可能不完整",
  },
  "deviceSources.status.platformListIncomplete": {
    en: "{platform} list may be incomplete",
    "zh-CN": "{platform} 列表可能不完整",
  },
  "deviceSources.status.starting": {
    en: "Starting",
    "zh-CN": "正在启动",
  },
  "deviceSources.status.failed": {
    en: "Failed",
    "zh-CN": "失败",
  },
  "deviceSources.toast.cannotChangeSettings": {
    en: "This connection cannot change settings on {environments}.",
    "zh-CN": "当前连接无法修改 {environments} 上的设置。",
  },
  "deviceSources.toast.sshRemoveFailed": {
    en: "Device host not removed everywhere",
    "zh-CN": "未能从所有环境移除设备主机",
  },
  "deviceSources.toast.sshSaveFailed": {
    en: "Device host not saved everywhere",
    "zh-CN": "未能在所有环境保存设备主机",
  },
  "deviceSources.toast.sshNotSaved": {
    en: "Device host not saved",
    "zh-CN": "设备主机未保存",
  },
  "deviceSources.toast.easRemoveFailed": {
    en: "EAS host not removed everywhere",
    "zh-CN": "未能从所有环境移除 EAS 主机",
  },
  "deviceSources.toast.easSaveFailed": {
    en: "EAS host not saved everywhere",
    "zh-CN": "未能在所有环境保存 EAS 主机",
  },
  "deviceSources.toast.simlockSaveFailed": {
    en: "Simlock host not saved everywhere",
    "zh-CN": "未能在所有环境保存 Simlock 主机",
  },
  "deviceSources.toast.simlockRemoveFailed": {
    en: "Simlock host not removed everywhere",
    "zh-CN": "未能从所有环境移除 Simlock 主机",
  },
  "deviceSources.toast.sshCheckFailedTitle": {
    en: "{label}: {failed} of {total} environments failed",
    "zh-CN": "{label}：{failed}/{total} 个环境连接失败",
  },
  "deviceSources.toast.sshCheckPassedTitle": {
    en: "{label}: connection checks passed",
    "zh-CN": "{label}：连接检查通过",
  },
  "deviceSources.toast.sshCheckFailedFallback": {
    en: "failed",
    "zh-CN": "失败",
  },
  "deviceSources.toast.sshCheckPassedDescription": {
    en: "Connected or already available locally on each selected environment.",
    "zh-CN": "已在每个所选环境连接成功或本地可用。",
  },
  "deviceSources.local.title": {
    en: "Local simulators",
    "zh-CN": "本地模拟器",
  },
  "deviceSources.local.descriptionMultiple": {
    en: "Simulators and emulators installed on each environment's own machine.",
    "zh-CN": "安装在各个环境对应机器上的模拟器与仿真器。",
  },
  "deviceSources.local.descriptionSingle": {
    en: "Simulators and emulators installed on this environment's machine.",
    "zh-CN": "安装在此环境所在机器上的模拟器与仿真器。",
  },
  "deviceSources.action.refresh": {
    en: "Refresh",
    "zh-CN": "刷新",
  },
  "deviceSources.status.testingConnection": {
    en: "Testing connection",
    "zh-CN": "正在测试连接",
  },
  "deviceSources.status.cantConnect": {
    en: "Can't connect",
    "zh-CN": "无法连接",
  },
  "deviceSources.action.testConnection": {
    en: "Test connection",
    "zh-CN": "测试连接",
  },
  "deviceSources.addSource": {
    en: "Add source",
    "zh-CN": "添加来源",
  },
  "deviceSources.addMenu.ssh": {
    en: "Machine over SSH",
    "zh-CN": "通过 SSH 连接的机器",
  },
  "deviceSources.addMenu.eas": {
    en: "EAS Simulator",
    "zh-CN": "EAS 模拟器",
  },
  "deviceSources.addMenu.simlock": {
    en: "Simlock pool (alpha)",
    "zh-CN": "Simlock 设备池（Alpha）",
  },
  "deviceSources.sectionTitle": {
    en: "Device sources",
    "zh-CN": "设备来源",
  },
  "deviceSources.platform.ariaAvailable": {
    en: "{title}: {platform} available",
    "zh-CN": "{title}：{platform} 可用",
  },
  "deviceSources.platform.ariaUnavailable": {
    en: "{title}: {platform} not available",
    "zh-CN": "{title}：{platform} 不可用",
  },
  "deviceSources.platform.availableOnSome": {
    en: "{platform} available on some",
    "zh-CN": "{platform} 在部分环境可用",
  },
  "deviceSources.platform.available": {
    en: "{platform} available",
    "zh-CN": "{platform} 可用",
  },
  "deviceSources.platform.notAvailable": {
    en: "{platform} not available",
    "zh-CN": "{platform} 不可用",
  },
  "deviceSources.platform.headingConnected": {
    en: "Connected",
    "zh-CN": "已连接",
  },
  "deviceSources.platform.headingAvailable": {
    en: "Available",
    "zh-CN": "可用",
  },
  "deviceSources.platform.headingNotAvailable": {
    en: "Not available",
    "zh-CN": "不可用",
  },
  "deviceSources.platform.headingNotAdded": {
    en: "Not added",
    "zh-CN": "未添加",
  },
  "deviceSources.platform.notSetUp": {
    en: "Not set up on this machine.",
    "zh-CN": "未在此机器上配置。",
  },
  "deviceSources.action.details": {
    en: "Details",
    "zh-CN": "详情",
  },

  "integrations.appearance.system": { en: "System", "zh-CN": "跟随系统" },
  "integrations.appearance.light": { en: "Light", "zh-CN": "浅色" },
  "integrations.appearance.dark": { en: "Dark", "zh-CN": "深色" },
  "integrations.viewport.fillPanel": { en: "Fill panel", "zh-CN": "填充面板" },
  "integrations.viewport.responsive": { en: "Responsive", "zh-CN": "响应式" },
  "integrations.viewport.description": {
    en: "Tab size for you and agents. Fill fits the panel; other sizes show the device toolbar.",
    "zh-CN": "你和 Agent 使用的标签页尺寸。“填充面板”自适应面板大小，其他尺寸会显示设备工具栏。",
  },
  "integrations.viewport.resetLabel": {
    en: "default browser viewport",
    "zh-CN": "默认浏览器视口",
  },
  "integrations.viewport.ariaLabel": {
    en: "Default browser viewport",
    "zh-CN": "默认浏览器视口",
  },
  "integrations.viewport.groupStandard": {
    en: "Standard",
    "zh-CN": "标准",
  },
  "integrations.viewport.widthAriaLabel": {
    en: "Default viewport width",
    "zh-CN": "默认视口宽度",
  },
  "integrations.viewport.heightAriaLabel": {
    en: "Default viewport height",
    "zh-CN": "默认视口高度",
  },
  "integrations.viewport.rotateToLandscape": {
    en: "Rotate to landscape",
    "zh-CN": "旋转为横屏",
  },
  "integrations.viewport.rotateToPortrait": {
    en: "Rotate to portrait",
    "zh-CN": "旋转为竖屏",
  },
  "integrations.viewport.rotateTooltip": {
    en: "Rotate",
    "zh-CN": "旋转",
  },
  "integrations.zoom.description": {
    en: "Page zoom applied to new browser tabs.",
    "zh-CN": "应用于新建浏览器标签页的页面缩放比例。",
  },
  "integrations.zoom.resetLabel": {
    en: "default browser zoom",
    "zh-CN": "默认浏览器缩放",
  },
  "integrations.zoom.ariaLabel": {
    en: "Default browser zoom",
    "zh-CN": "默认浏览器缩放",
  },
  "integrations.appearance.description": {
    en: "The color scheme pages are told to prefer. System follows your OS setting.",
    "zh-CN": "告知网页偏好的配色方案。“跟随系统”将与操作系统设置保持一致。",
  },
  "integrations.appearance.resetLabel": {
    en: "default browser appearance",
    "zh-CN": "默认浏览器外观",
  },
  "integrations.appearance.ariaLabel": {
    en: "Default browser appearance",
    "zh-CN": "默认浏览器外观",
  },
  "integrations.recording.keyPressesDescription": {
    en: "Show pressed keys and shortcuts in new recordings. Password fields are excluded.",
    "zh-CN": "在新的录屏中显示按下的按键和快捷键（密码输入框除外）。",
  },
  "integrations.recording.keyPressesAriaLabel": {
    en: "Show key presses in recordings",
    "zh-CN": "在录屏中显示按键",
  },
  "integrations.recording.mousePressesDescription": {
    en: "Highlight mouse presses and held buttons in new recordings.",
    "zh-CN": "在新的录屏中高亮显示鼠标点击和按住的按键。",
  },
  "integrations.recording.mousePressesAriaLabel": {
    en: "Show mouse presses in recordings",
    "zh-CN": "在录屏中显示鼠标点击",
  },
  "integrations.recording.frameRateDescription": {
    en: "Maximum recording rate. 30 fps saves CPU and storage; 60 fps is smoother.",
    "zh-CN": "最高录屏帧率。30 fps 更省 CPU 与存储空间，60 fps 更流畅。",
  },
  "integrations.recording.frameRateResetLabel": {
    en: "browser recording frame rate",
    "zh-CN": "浏览器录屏帧率",
  },
  "integrations.recording.frameRateAriaLabel": {
    en: "Browser recording frame rate",
    "zh-CN": "浏览器录屏帧率",
  },
  "integrations.linkTarget.system": {
    en: "Your default browser",
    "zh-CN": "系统默认浏览器",
  },
  "integrations.linkTarget.app": {
    en: "AgentRouter",
    "zh-CN": "AgentRouter",
  },
  "integrations.linkTarget.description": {
    en: "Where links in the chat and terminal open. Hold ⌘ or Ctrl while clicking a link to open it in your default browser either way.",
    "zh-CN":
      "对话和终端中链接的打开位置。点击链接时按住 ⌘ 或 Ctrl 键可始终在系统默认浏览器中打开。",
  },
  "integrations.linkTarget.resetLabel": {
    en: "link target",
    "zh-CN": "链接打开方式",
  },
  "integrations.linkTarget.ariaLabel": {
    en: "Open links in",
    "zh-CN": "链接打开方式",
  },
  "integrations.searchEngine.custom": {
    en: "Custom",
    "zh-CN": "自定义",
  },
  "integrations.searchEngine.description": {
    en: "What the address bar searches when you type something that isn't a URL.",
    "zh-CN": "在地址栏输入非 URL 内容时使用的搜索引擎。",
  },
  "integrations.searchEngine.resetLabel": {
    en: "search engine",
    "zh-CN": "搜索引擎",
  },
  "integrations.searchEngine.ariaLabel": {
    en: "Search engine",
    "zh-CN": "搜索引擎",
  },
  "integrations.searchEngine.customUrlTitle": {
    en: "Custom search URL",
    "zh-CN": "自定义搜索 URL",
  },
  "integrations.searchEngine.customUrlDescription": {
    en: "Use %s where the search terms go.",
    "zh-CN": "用 %s 表示搜索关键词的位置。",
  },
  "integrations.searchEngine.customUrlInvalid": {
    en: "Enter an http or https URL containing %s. Searches use DuckDuckGo until then.",
    "zh-CN": "请输入包含 %s 的 http 或 https URL。在此之前将使用 DuckDuckGo 搜索。",
  },
  "integrations.prLinks.description": {
    en: "Clicking a pull request link opens it in AgentRouter. Turn off to open pull request links like any other link, on your git host.",
    "zh-CN": "点击 PR 链接时在 AgentRouter 中打开。关闭后将与其他链接一样在 Git 托管平台上打开。",
  },
  "integrations.prLinks.resetLabel": {
    en: "open pull requests in AgentRouter",
    "zh-CN": "在 AgentRouter 中打开 PR",
  },
  "integrations.prLinks.ariaLabel": {
    en: "Open pull requests in AgentRouter",
    "zh-CN": "在 AgentRouter 中打开 PR",
  },
  "integrations.devices.sectionTitle": {
    en: "Devices",
    "zh-CN": "设备",
  },
  "integrations.devices.toastSaveFailedTitle": {
    en: "Device settings not saved on all environments",
    "zh-CN": "未能在所有环境保存设备设置",
  },
  "integrations.devices.toastSaveFailedDescription": {
    en: "Could not update {environments}.",
    "zh-CN": "无法更新 {environments}。",
  },
  "integrations.devices.updating": {
    en: "Updating…",
    "zh-CN": "正在更新…",
  },
  "integrations.devices.update": {
    en: "Update",
    "zh-CN": "更新",
  },
  "integrations.devices.checking": {
    en: "Checking…",
    "zh-CN": "正在检查…",
  },
  "integrations.devices.checkVersions": {
    en: "Check versions",
    "zh-CN": "检查版本",
  },
  "integrations.devices.hubDescriptionPrefix": {
    en: "Open simulators and emulators in the Device panel. Hub:",
    "zh-CN": "在设备面板中打开模拟器和仿真器。Hub：",
  },
  "integrations.devices.hubAriaLabel": {
    en: "Device hub",
    "zh-CN": "设备中心",
  },
  "integrations.devices.agentAccessDescriptionPrefix": {
    en: "New agent sessions can open and drive these devices. agent-device:",
    "zh-CN": "新的 Agent 会话可以打开并控制这些设备。agent-device：",
  },
  "integrations.devices.agentAccessAriaLabel": {
    en: "Agent device access",
    "zh-CN": "Agent 设备访问权限",
  },
  "integrations.agentBrowser.descriptionProject": {
    en: "Allow agents in this project to use the shared browser. Applies when the agent session next starts.",
    "zh-CN": "允许此项目中的 Agent 使用共享浏览器。将在下次启动 Agent 会话时生效。",
  },
  "integrations.agentBrowser.descriptionGlobal": {
    en: "Allow agents to use the shared browser. Projects can override it.",
    "zh-CN": "允许 Agent 使用共享浏览器，各项目可单独覆盖此设置。",
  },
  "integrations.agentBrowser.resetLabel": {
    en: "default browser access",
    "zh-CN": "默认浏览器访问权限",
  },
  "integrations.agentBrowser.ariaLabel": {
    en: "Agent browser access",
    "zh-CN": "Agent 浏览器访问权限",
  },
  "integrations.floatingPreview.description": {
    en: "Show the floating preview when an agent opens a browser or device unless the agent says otherwise.",
    "zh-CN": "当 Agent 打开浏览器或设备时自动显示悬浮预览，除非 Agent 另有指定。",
  },
  "integrations.floatingPreview.resetLabel": {
    en: "auto-show floating preview",
    "zh-CN": "自动显示悬浮预览",
  },
  "integrations.floatingPreview.ariaLabel": {
    en: "Auto-show floating preview",
    "zh-CN": "自动显示悬浮预览",
  },
  "integrations.profiles.toastClearFailedTitle": {
    en: "Could not clear {name}'s data",
    "zh-CN": "无法清除“{name}”的数据",
  },
  "integrations.profiles.toastNotConnected": {
    en: "You're not connected to a server yet.",
    "zh-CN": "你尚未连接到服务器。",
  },
  "integrations.profiles.toastClearedTitle": {
    en: "Cleared {name}'s cookies and cache",
    "zh-CN": "已清除“{name}”的 Cookie 和缓存",
  },
  "integrations.profiles.errorConnectBeforeRemove": {
    en: "Connect to an environment before removing this profile.",
    "zh-CN": "移除此配置文件前，请先连接到一个环境。",
  },
  "integrations.profiles.errorDeleteFailed": {
    en: "Profile data could not be deleted. Try again.",
    "zh-CN": "无法删除配置文件数据，请重试。",
  },
  "integrations.profiles.description": {
    en: "Profiles separate cookies and logins. Incognito data is cleared when the app closes.",
    "zh-CN": "配置文件用于隔离 Cookie 和登录状态。无痕模式的数据会在应用关闭时清除。",
  },
  "integrations.profiles.addProfile": {
    en: "Add profile",
    "zh-CN": "添加配置文件",
  },
  "integrations.profiles.newProfileBaseName": {
    en: "New profile",
    "zh-CN": "新配置文件",
  },
  "integrations.profiles.blankProfile": {
    en: "Blank profile",
    "zh-CN": "空白配置文件",
  },
  "integrations.profiles.limitReached": {
    en: "You’ve reached the profile limit",
    "zh-CN": "已达到配置文件数量上限",
  },
  "integrations.profiles.importFrom": {
    en: "Import from",
    "zh-CN": "导入来源",
  },
  "integrations.profiles.lookingForBrowsers": {
    en: "Looking for browsers…",
    "zh-CN": "正在查找浏览器…",
  },
  "integrations.profiles.noSupportedBrowsers": {
    en: "No supported browsers found",
    "zh-CN": "未找到受支持的浏览器",
  },
  "integrations.profiles.connectToImport": {
    en: "Connect to an environment to import cookies",
    "zh-CN": "连接环境后即可导入 Cookie",
  },
  "integrations.profiles.renameAriaLabel": {
    en: "Rename {name}",
    "zh-CN": "重命名 {name}",
  },
  "integrations.profiles.defaultBadge": {
    en: "Default",
    "zh-CN": "默认",
  },
  "integrations.profiles.optionsAriaLabel": {
    en: "{name} options",
    "zh-CN": "{name} 选项",
  },
  "integrations.profiles.setAsDefault": {
    en: "Set as default",
    "zh-CN": "设为默认",
  },
  "integrations.profiles.clearCookiesAndCache": {
    en: "Clear cookies and cache",
    "zh-CN": "清除 Cookie 和缓存",
  },
  "integrations.profiles.removeProfileAndData": {
    en: "Remove profile and data",
    "zh-CN": "移除配置文件及数据",
  },
  "integrations.profiles.connectToClear": {
    en: "Connect to an environment to clear profile data",
    "zh-CN": "连接环境后即可清除配置文件数据",
  },
  "integrations.profiles.checkingEnvironments": {
    en: "Checking environments…",
    "zh-CN": "正在检查环境…",
  },
  "integrations.profiles.removeDialogTitle": {
    en: "Remove “{name}”?",
    "zh-CN": "移除“{name}”？",
  },
  "integrations.profiles.removeDialogDescription": {
    en: "Its cookies and logins are deleted. Desktop tabs already open in this profile stay open until you close them; server browser tabs close now.",
    "zh-CN":
      "该配置文件的 Cookie 和登录状态将被删除。此配置文件中已打开的桌面标签页将保持打开直到你手动关闭；服务端浏览器标签页将立即关闭。",
  },
  "integrations.profiles.connectToRemove": {
    en: "Connect to an environment to remove this profile and its data.",
    "zh-CN": "连接到环境后即可移除此配置文件及其数据。",
  },
  "integrations.profiles.removing": {
    en: "Removing…",
    "zh-CN": "正在移除…",
  },
  "integrations.profiles.removeProfile": {
    en: "Remove profile",
    "zh-CN": "移除配置文件",
  },
  "integrations.profiles.clearDialogTitle": {
    en: "Clear “{name}”’s cookies and cache?",
    "zh-CN": "清除“{name}”的 Cookie 和缓存？",
  },
  "integrations.profiles.clearDialogDescription": {
    en: "You are signed out of its sites. Server browser tabs open in this profile close now.",
    "zh-CN": "你在相关网站中的登录状态将被退出。此配置文件中已打开的服务端浏览器标签页将立即关闭。",
  },
  "integrations.profiles.clearData": {
    en: "Clear data",
    "zh-CN": "清除数据",
  },
  "integrations.profiles.openSystemSettingsFailedTitle": {
    en: "Could not open System Settings",
    "zh-CN": "无法打开系统设置",
  },
  "integrations.profiles.openSystemSettingsFailedDescription": {
    en: "Open Privacy & Security → Full Disk Access manually.",
    "zh-CN": "请手动前往“隐私与安全性”→“完全磁盘访问权限”进行开启。",
  },
  "integrations.browser.desktopOnly": {
    en: "Only available in the desktop app.",
    "zh-CN": "仅桌面端应用可用。",
  },
  "integrations.browser.sectionAgentAccess": {
    en: "Agent access",
    "zh-CN": "Agent 访问",
  },
  "integrations.browser.sectionBrowsing": {
    en: "Browsing",
    "zh-CN": "浏览",
  },
  "integrations.browser.sectionRecordings": {
    en: "Recordings",
    "zh-CN": "录屏",
  },

  "panelAnimations.replayAriaLabel": {
    en: "Replay panel animation preview",
    "zh-CN": "重播面板动画预览",
  },

  "faviconPicker.searching": {
    en: "Searching project files…",
    "zh-CN": "正在搜索项目文件…",
  },
  "faviconPicker.indexing": {
    en: "Indexing project files…",
    "zh-CN": "正在索引项目文件…",
  },
  "faviconPicker.noMatchingImages": {
    en: "No matching image files.",
    "zh-CN": "没有匹配的图片文件。",
  },
  "faviconPicker.noImagesFound": {
    en: "No image files found.",
    "zh-CN": "未找到图片文件。",
  },
  "faviconPicker.ariaLabel": {
    en: "Choose project icon",
    "zh-CN": "选择项目图标",
  },
  "faviconPicker.selectIcon": {
    en: "Select icon",
    "zh-CN": "选择图标",
  },
  "faviconPicker.toastOpenFailedTitle": {
    en: "Could not open image picker",
    "zh-CN": "无法打开图片选择器",
  },
  "faviconPicker.toastOpenFailedFallback": {
    en: "An error occurred.",
    "zh-CN": "发生错误。",
  },
  "faviconPicker.openInFileManager": {
    en: "Open in {fileManager}",
    "zh-CN": "在 {fileManager} 中打开",
  },
  "faviconPicker.searchPlaceholder": {
    en: "Search image files…",
    "zh-CN": "搜索图片文件…",
  },

  "settingInheritance.writingStyle.repoConventions": {
    en: "Repository conventions",
    "zh-CN": "仓库约定",
  },
  "settingInheritance.writingStyle.conventionalCommits": {
    en: "Conventional Commits",
    "zh-CN": "Conventional Commits",
  },
  "settingInheritance.writingStyle.custom": {
    en: "Custom instructions",
    "zh-CN": "自定义指令",
  },
  "settingInheritance.backgroundActivity.balanced": {
    en: "Balanced",
    "zh-CN": "均衡",
  },
  "settingInheritance.backgroundActivity.performance": {
    en: "Performance",
    "zh-CN": "性能",
  },
  "settingInheritance.backgroundActivity.batterySaver": {
    en: "Battery saver",
    "zh-CN": "节能",
  },
  "settingInheritance.backgroundActivity.custom": {
    en: "Advanced",
    "zh-CN": "高级",
  },
  "settingInheritance.value.lastSelected": {
    en: "Last selected",
    "zh-CN": "上次选择",
  },
  "settingInheritance.value.never": {
    en: "Never",
    "zh-CN": "从不",
  },
  "settingInheritance.value.automatic": {
    en: "Automatic",
    "zh-CN": "自动",
  },
  "settingInheritance.value.textGenerationModel": {
    en: "Text generation model",
    "zh-CN": "文本生成模型",
  },
  "settingInheritance.value.sourceControlWriterModel": {
    en: "Source control writer model",
    "zh-CN": "代码托管文案模型",
  },
  "settingInheritance.value.inherit": {
    en: "Inherit",
    "zh-CN": "继承",
  },
  "settingInheritance.value.notSet": {
    en: "Not set",
    "zh-CN": "未设置",
  },
  "settingInheritance.value.on": {
    en: "On",
    "zh-CN": "开启",
  },
  "settingInheritance.value.off": {
    en: "Off",
    "zh-CN": "关闭",
  },
  "settingInheritance.value.daySingular": {
    en: "{count} day",
    "zh-CN": "{count} 天",
  },
  "settingInheritance.value.dayPlural": {
    en: "{count} days",
    "zh-CN": "{count} 天",
  },
  "settingInheritance.value.empty": {
    en: "Empty",
    "zh-CN": "空",
  },
  "settingInheritance.value.itemSingular": {
    en: "{count} item",
    "zh-CN": "{count} 项",
  },
  "settingInheritance.value.itemPlural": {
    en: "{count} items",
    "zh-CN": "{count} 项",
  },
  "settingInheritance.value.custom": {
    en: "Custom",
    "zh-CN": "自定义",
  },
  "settingInheritance.layer.project": {
    en: "Project",
    "zh-CN": "项目",
  },
  "settingInheritance.layer.inherits": {
    en: "Inherits",
    "zh-CN": "继承",
  },
  "settingInheritance.layer.default": {
    en: "Default",
    "zh-CN": "默认",
  },
  "settingInheritance.layer.environment": {
    en: "Environment",
    "zh-CN": "环境",
  },
  "settingInheritance.overrideSummarySingular": {
    en: "{summary} · {count} project override",
    "zh-CN": "{summary} · {count} 个项目覆盖",
  },
  "settingInheritance.overrideSummaryPlural": {
    en: "{summary} · {count} project overrides",
    "zh-CN": "{summary} · {count} 个项目覆盖",
  },
  "settingInheritance.triggerAriaLabel": {
    en: "{summary}. Show where this value comes from",
    "zh-CN": "{summary}。查看此设置值的来源",
  },
  "settingInheritance.sameOnAllMachines": {
    en: "Same on all machines",
    "zh-CN": "所有机器均相同",
  },
  "settingInheritance.overriddenBy": {
    en: "Overridden by",
    "zh-CN": "已被以下项目覆盖",
  },
  "settingInheritance.resetIt": {
    en: "Reset it",
    "zh-CN": "重置",
  },
  "settingInheritance.resetAll": {
    en: "Reset all",
    "zh-CN": "全部重置",
  },

  "sourceControlAccount.hiddenAccount": {
    en: "Hidden account",
    "zh-CN": "隐藏账号",
  },
  "sourceControlAccount.emptyPrefix": {
    en: "Sign in with",
    "zh-CN": "请在服务器主机上使用",
  },
  "sourceControlAccount.emptySuffix": {
    en: "on the server host, then rescan to choose accounts here.",
    "zh-CN": "登录，然后重新扫描即可在此选择账号。",
  },
  "sourceControlAccount.introPrefix": {
    en: "Choose which",
    "zh-CN": "选择",
  },
  "sourceControlAccount.introSuffix": {
    en: "login each {label} host uses, or turn a host off.",
    "zh-CN": "登录账号（供各 {label} 主机使用），或关闭某个主机。",
  },
  "sourceControlAccount.hideAccountsAriaLabel": {
    en: "Hide {label} accounts",
    "zh-CN": "隐藏 {label} 账号",
  },
  "sourceControlAccount.revealAccountsAriaLabel": {
    en: "Reveal {label} accounts",
    "zh-CN": "显示 {label} 账号",
  },
  "sourceControlAccount.signedInAs": {
    en: "Signed in as",
    "zh-CN": "已登录为",
  },
  "sourceControlAccount.useHostAriaLabel": {
    en: "Use {label} on {host}",
    "zh-CN": "在 {host} 上使用 {label}",
  },
  "sourceControlAccount.accountLabel": {
    en: "Account",
    "zh-CN": "账号",
  },
  "sourceControlAccount.accountSelectAriaLabel": {
    en: "{label} account for {host}",
    "zh-CN": "{host} 的 {label} 账号",
  },
  "sourceControlAccount.activeCliAccount": {
    en: "Active {cliName} account",
    "zh-CN": "当前活跃的 {cliName} 账号",
  },
  "sourceControlAccount.accountIndexLabel": {
    en: "Account {index}",
    "zh-CN": "账号 {index}",
  },
  "sourceControlAccount.stalePinNotice": {
    en: "The chosen login is no longer signed in, so the active {cliName} login is used.",
    "zh-CN": "所选登录账号已退出登录，当前将改用活跃的 {cliName} 账号。",
  },
  "sourceControlAccount.useActiveLogin": {
    en: "Use active login",
    "zh-CN": "使用当前活跃账号",
  },
  "sourceControlAccount.brokenPrefix": {
    en: "can't be used: {reason}",
    "zh-CN": "无法使用：{reason}",
  },
  "sourceControlAccount.brokenFallback": {
    en: "{cliName} reports this login as invalid.",
    "zh-CN": "{cliName} 报告此登录凭据无效。",
  },
  "sourceControlAccount.envVarOverride": {
    en: "{envVar} is set on the server, so it overrides the account chosen here until it is unset.",
    "zh-CN": "服务器上已设置 {envVar}，在取消该环境变量前，它将覆盖此处选择的账号。",
  },

  "sourceControlAppSignIn.signedInAs": {
    en: "Signed in as",
    "zh-CN": "已登录为",
  },
  "sourceControlAppSignIn.signedInAccountAriaLabel": {
    en: "Signed-in GitHub account",
    "zh-CN": "已登录的 GitHub 账号",
  },
  "sourceControlAppSignIn.showAccountTooltip": {
    en: "Show account",
    "zh-CN": "显示账号",
  },
  "sourceControlAppSignIn.hideAccountTooltip": {
    en: "Hide account",
    "zh-CN": "隐藏账号",
  },
  "sourceControlAppSignIn.tokenOverridesNotice": {
    en: "Signed in, but the token saved below is used while it can be read.",
    "zh-CN": "已登录，但在下方保存的 Token 可读取期间将优先使用该 Token。",
  },
  "sourceControlAppSignIn.signedIn": {
    en: "Signed in",
    "zh-CN": "已登录",
  },
  "sourceControlAppSignIn.signOut": {
    en: "Sign out",
    "zh-CN": "退出登录",
  },
  "sourceControlAppSignIn.approveOnGitHub": {
    en: "Approve the app on GitHub to finish signing in.",
    "zh-CN": "请在 GitHub 上批准此应用以完成登录。",
  },
  "sourceControlAppSignIn.rateLimitSubtitle": {
    en: "A far higher GitHub API rate limit than a personal token or gh login.",
    "zh-CN": "相比个人 Token 或 gh 登录，提供高得多的 GitHub API 速率限制。",
  },
  "sourceControlAppSignIn.tryAgain": {
    en: "Try again",
    "zh-CN": "重试",
  },
  "sourceControlAppSignIn.signInWithGitHub": {
    en: "Sign in with GitHub",
    "zh-CN": "使用 GitHub 登录",
  },
  "sourceControlAppSignIn.copyCodeAriaLabel": {
    en: "Copy code",
    "zh-CN": "复制验证码",
  },
  "sourceControlAppSignIn.copyAndOpenGitHub": {
    en: "Copy code & open GitHub",
    "zh-CN": "复制验证码并打开 GitHub",
  },
  "sourceControlAppSignIn.waitingForApproval": {
    en: "Waiting for approval · code expires at {time}",
    "zh-CN": "等待批准 · 验证码将于 {time} 过期",
  },
  "sourceControlAppSignIn.reachesReposNote": {
    en: "Reaches repositories in accounts and organizations that installed the app.",
    "zh-CN": "可访问已安装此应用的账号和组织中的仓库。",
  },
  "sourceControlAppSignIn.installOnOrg": {
    en: "Install on an organization",
    "zh-CN": "安装到组织",
  },
  "sourceControlAppSignIn.manageOnGitHub": {
    en: "Manage on GitHub",
    "zh-CN": "在 GitHub 上管理",
  },

  "sourceControl.auth.authenticated": {
    en: "Authenticated",
    "zh-CN": "已认证",
  },
  "sourceControl.auth.notAuthenticated": {
    en: "Not authenticated",
    "zh-CN": "未认证",
  },
  "sourceControl.auth.statusUnknown": {
    en: "Status unknown",
    "zh-CN": "状态未知",
  },
  "sourceControl.account.toggleVisibilityAriaLabel": {
    en: "Toggle source control account visibility",
    "zh-CN": "切换代码托管账号可见性",
  },
  "sourceControl.account.revealTooltip": {
    en: "Click to reveal account",
    "zh-CN": "点击显示账号",
  },
  "sourceControl.account.hideTooltip": {
    en: "Click to hide account",
    "zh-CN": "点击隐藏账号",
  },
  "sourceControl.summary.comingSoon": {
    en: "Support for {label} is coming soon.",
    "zh-CN": "即将支持 {label}。",
  },
  "sourceControl.summary.notAvailable": {
    en: "Not available on this server: {hint}",
    "zh-CN": "此服务器不可用：{hint}",
  },
  "sourceControl.summary.as": {
    en: "as",
    "zh-CN": "账号：",
  },
  "sourceControl.summary.availableWithHint": {
    en: "Available. {hint}",
    "zh-CN": "可用。{hint}",
  },
  "sourceControl.summary.everyHostOff": {
    en: "Every {label} host is turned off.",
    "zh-CN": "所有 {label} 主机均已关闭。",
  },
  "sourceControl.summary.unauthPrefix": {
    en: "{label} is not authenticated on this server. Sign in or configure credentials using the",
    "zh-CN": "{label} 在此服务器上尚未认证。请在服务器主机上使用",
  },
  "sourceControl.summary.unauthSuffix": {
    en: "tool on the server host to enable change request features.",
    "zh-CN": "工具登录或配置凭据，以启用变更请求功能。",
  },
  "sourceControl.summary.couldNotVerify": {
    en: "Could not verify {label}. {detail}",
    "zh-CN": "无法验证 {label}。{detail}",
  },
  "sourceControl.summary.available": {
    en: "Available",
    "zh-CN": "可用",
  },
  "sourceControl.badge.comingSoon": {
    en: "Coming Soon",
    "zh-CN": "即将推出",
  },
  "sourceControl.toggleDetailsAriaLabel": {
    en: "Toggle {label} details",
    "zh-CN": "切换 {label} 详情",
  },
  "sourceControl.availabilityAriaLabel": {
    en: "{label} availability",
    "zh-CN": "{label} 可用状态",
  },
  "sourceControl.section.serverEnvironment": {
    en: "Server environment",
    "zh-CN": "服务器环境",
  },
  "sourceControl.empty.errorTitle": {
    en: "Could not scan the server environment",
    "zh-CN": "无法扫描服务器环境",
  },
  "sourceControl.empty.title": {
    en: "Nothing detected yet",
    "zh-CN": "尚未检测到任何工具",
  },
  "sourceControl.empty.description": {
    en: "Install Git on the server, add optional hosting integrations or credentials your workspace needs, then rescan.",
    "zh-CN": "请在服务器上安装 Git，添加工作区所需的可选代码托管集成或凭据，然后重新扫描。",
  },
  "sourceControl.action.scan": {
    en: "Scan",
    "zh-CN": "扫描",
  },
  "sourceControl.orUseOwnCredentials": {
    en: "Or use your own credentials",
    "zh-CN": "或使用你自己的凭据",
  },
  "sourceControl.rescanAriaLabel": {
    en: "Rescan server environment",
    "zh-CN": "重新扫描服务器环境",
  },
  "sourceControl.rescanTooltip": {
    en: "Rescan Git and hosting integrations",
    "zh-CN": "重新扫描 Git 和代码托管集成",
  },
  "sourceControl.connectToInspect": {
    en: "Connect an environment to inspect its version control tools and hosting integrations.",
    "zh-CN": "连接环境以检查其版本控制工具和代码托管集成。",
  },
  "sourceControl.section.versionControl": {
    en: "Version Control",
    "zh-CN": "版本控制",
  },
  "sourceControl.section.providers": {
    en: "Source control providers",
    "zh-CN": "代码托管平台",
  },

  "threadTitleInstructions.description": {
    en: "Appended to the prompt for new and regenerated thread titles.",
    "zh-CN": "附加到新建及重新生成会话标题的提示词中。",
  },
  "threadTitleInstructions.resetLabel": {
    en: "thread title instructions",
    "zh-CN": "会话标题指令",
  },
  "threadTitleInstructions.ariaLabel": {
    en: "Thread title instructions",
    "zh-CN": "会话标题指令",
  },
  "threadTitleInstructions.placeholderMixed": {
    en: "Mixed. Enter instructions to apply to all selected targets.",
    "zh-CN": "存在不同设置。输入指令以应用到所有选定目标。",
  },
  "threadTitleInstructions.placeholder": {
    en: "Keep titles to a few words. Lead with the main subject.",
    "zh-CN": "保持标题简短精炼，开头直接点明主题。",
  },

  "updateTrackSwitch.title": {
    en: "Switch to {label}",
    "zh-CN": "切换到 {label}",
  },
  "updateTrackSwitch.releaseNotFound": {
    en: "Could not find the latest {label} release in this environment's npm registry.",
    "zh-CN": "无法在此环境的 npm registry 中找到最新的 {label} 版本。",
  },
  "updateTrackSwitch.checkingReleases": {
    en: "Checking releases…",
    "zh-CN": "正在检查版本…",
  },
  "updateTrackSwitch.toastFailedTitle": {
    en: "Could not switch to {label}",
    "zh-CN": "无法切换到 {label}",
  },
  "updateTrackSwitch.errorInstallTitle": {
    en: "Could not install update",
    "zh-CN": "无法安装更新",
  },
  "updateTrackSwitch.errorDownloadedMismatch": {
    en: "This app downloaded {downloaded}, not {version} or newer.",
    "zh-CN": "此应用下载的是 {downloaded}，而非 {version} 或更新版本。",
  },
  "updateTrackSwitch.nothing": {
    en: "nothing",
    "zh-CN": "空内容",
  },
  "updateTrackSwitch.unexpectedError": {
    en: "An unexpected error occurred.",
    "zh-CN": "发生了意外错误。",
  },
  "updateTrackSwitch.confirmTitle": {
    en: "Switch to {label}?",
    "zh-CN": "切换到 {label}？",
  },
  "updateTrackSwitch.noteAlreadyOnTrack": {
    en: "Every connected machine is already on {label}. This only saves the track.",
    "zh-CN": "所有已连接的机器均已处于 {label} 通道，此操作仅保存通道设置。",
  },
  "updateTrackSwitch.noteUpdatesOff": {
    en: "This app's updates are off here, so reinstall it yourself to switch.",
    "zh-CN": "当前应用的自动更新已关闭，请自行重新安装以完成切换。",
  },
  "updateTrackSwitch.noteMacReopen": {
    en: "If AgentRouter does not reopen after it restarts, open it again.",
    "zh-CN": "如果 AgentRouter 重启后未自动重新打开，请手动再次打开。",
  },
  "updateTrackSwitch.checking": {
    en: "Checking…",
    "zh-CN": "正在检查…",
  },
  "updateTrackSwitch.disabledReason": {
    en: "This app cannot switch: {reason}.",
    "zh-CN": "此应用无法切换：{reason}。",
  },
} as const satisfies MessageCatalog;
