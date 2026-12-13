import type { MessageCatalog } from "../types";

export const p2DevicePreviewMessages = {
  "browserDeviceToolbar.responsive": { en: "Responsive", "zh-CN": "自适应" },
  "browserDeviceToolbar.toolbarLabel": {
    en: "Browser device toolbar",
    "zh-CN": "浏览器设备工具栏",
  },
  "browserDeviceToolbar.dimensions": { en: "Dimensions", "zh-CN": "尺寸" },
  "browserDeviceToolbar.devicePreset": {
    en: "Browser device preset",
    "zh-CN": "浏览器设备预设",
  },
  "browserDeviceToolbar.standardGroup": { en: "Standard", "zh-CN": "标准" },
  "browserDeviceToolbar.viewportDimensions": {
    en: "Viewport dimensions",
    "zh-CN": "视口尺寸",
  },
  "browserDeviceToolbar.viewportWidth": { en: "Viewport width", "zh-CN": "视口宽度" },
  "browserDeviceToolbar.viewportHeight": { en: "Viewport height", "zh-CN": "视口高度" },
  "browserDeviceToolbar.lockViewportAspectRatio": {
    en: "Lock viewport aspect ratio",
    "zh-CN": "锁定视口宽高比",
  },
  "browserDeviceToolbar.unlockViewportAspectRatio": {
    en: "Unlock viewport aspect ratio",
    "zh-CN": "解锁视口宽高比",
  },
  "browserDeviceToolbar.lockAspectRatio": {
    en: "Lock aspect ratio",
    "zh-CN": "锁定宽高比",
  },
  "browserDeviceToolbar.unlockAspectRatio": {
    en: "Unlock aspect ratio",
    "zh-CN": "解锁宽高比",
  },
  "browserDeviceToolbar.rotateViewport": { en: "Rotate viewport", "zh-CN": "旋转视口" },
  "browserDeviceToolbar.closeToolbar": {
    en: "Close device toolbar",
    "zh-CN": "关闭设备工具栏",
  },

  "browserViewportResize.ariaLabel": {
    en: "{label}. Use arrow keys to resize.",
    "zh-CN": "{label}。使用方向键调整大小。",
  },
  "browserViewportResize.west": {
    en: "Resize browser viewport from left edge",
    "zh-CN": "从左边缘调整浏览器视口大小",
  },
  "browserViewportResize.east": {
    en: "Resize browser viewport from right edge",
    "zh-CN": "从右边缘调整浏览器视口大小",
  },
  "browserViewportResize.south": {
    en: "Resize browser viewport from bottom edge",
    "zh-CN": "从底边缘调整浏览器视口大小",
  },
  "browserViewportResize.southwest": {
    en: "Resize browser viewport from bottom-left corner",
    "zh-CN": "从左下角调整浏览器视口大小",
  },
  "browserViewportResize.southeast": {
    en: "Resize browser viewport from bottom-right corner",
    "zh-CN": "从右下角调整浏览器视口大小",
  },

  "serverBrowser.pageCopiedText": {
    en: "The page copied text",
    "zh-CN": "页面已复制文本",
  },
  "serverBrowser.copy": { en: "Copy", "zh-CN": "复制" },
  "serverBrowser.downloadedFile": {
    en: "Downloaded {fileName}",
    "zh-CN": "已下载 {fileName}",
  },
  "serverBrowser.save": { en: "Save", "zh-CN": "保存" },
  "serverBrowser.uploadFailed": {
    en: "Could not send the files to the page",
    "zh-CN": "无法将文件发送到页面",
  },
  "serverBrowser.releaseControl": { en: "Release control", "zh-CN": "释放控制" },
  "serverBrowser.takeControl": { en: "Take control", "zh-CN": "接管控制" },
  "serverBrowser.pdfDocument": { en: "PDF document", "zh-CN": "PDF 文档" },
  "serverBrowser.browserPage": { en: "Browser page", "zh-CN": "浏览器页面" },
  "serverBrowser.leavePageDescription": {
    en: "Press Shift+Escape to leave the browser page.",
    "zh-CN": "按 Shift+Escape 退出浏览器页面焦点。",
  },
  "serverBrowser.chooseFilesDialog": {
    en: "Choose files for the page",
    "zh-CN": "为页面选择文件",
  },
  "serverBrowser.asksForFiles": {
    en: "The page asks for files.",
    "zh-CN": "页面请求选择多个文件。",
  },
  "serverBrowser.asksForFile": {
    en: "The page asks for a file.",
    "zh-CN": "页面请求选择一个文件。",
  },
  "serverBrowser.cancel": { en: "Cancel", "zh-CN": "取消" },
  "serverBrowser.chooseFiles": { en: "Choose files", "zh-CN": "选择文件" },
  "serverBrowser.chooseFile": { en: "Choose file", "zh-CN": "选择文件" },
  "serverBrowser.browserDialog": { en: "Browser dialog", "zh-CN": "浏览器对话框" },
  "serverBrowser.dialogResponse": { en: "Dialog response", "zh-CN": "对话框回复" },
  "serverBrowser.dismiss": { en: "Dismiss", "zh-CN": "取消" },
  "serverBrowser.accept": { en: "Accept", "zh-CN": "确定" },
  "serverBrowser.takeControlToRespond": {
    en: "Take control to respond.",
    "zh-CN": "接管控制后即可响应。",
  },
  "serverBrowser.tryAgain": { en: "Try again", "zh-CN": "重试" },
  "serverBrowser.connectionRefused": {
    en: "Browser connection was refused.",
    "zh-CN": "浏览器连接被拒绝。",
  },
  "serverBrowser.reconnect": { en: "Reconnect", "zh-CN": "重新连接" },

  "deviceAndroidFold.timedOut": {
    en: "Fold command timed out.",
    "zh-CN": "折叠命令已超时。",
  },
  "deviceAndroidFold.changeFailed": {
    en: "Could not change fold posture.",
    "zh-CN": "无法切换折叠形态。",
  },
  "deviceAndroidFold.controlsLabel": {
    en: "Android fold controls",
    "zh-CN": "Android 折叠控制",
  },
  "deviceAndroidFold.foldDevice": { en: "Fold device", "zh-CN": "折叠设备" },
  "deviceAndroidFold.unfoldDevice": { en: "Unfold device", "zh-CN": "展开设备" },

  "deviceControls.railLabel": { en: "Device controls", "zh-CN": "设备控制" },
  "deviceControls.home": { en: "Home", "zh-CN": "主屏幕" },
  "deviceControls.back": { en: "Back", "zh-CN": "返回" },
  "deviceControls.recents": { en: "Recents", "zh-CN": "最近任务" },
  "deviceControls.rotateDevice": { en: "Rotate device", "zh-CN": "旋转设备" },
  "deviceControls.portrait": { en: "Portrait", "zh-CN": "竖屏" },
  "deviceControls.landscape": { en: "Landscape", "zh-CN": "横屏" },
  "deviceControls.switchToLight": {
    en: "Switch device to light mode",
    "zh-CN": "将设备切换为浅色模式",
  },
  "deviceControls.switchToDark": {
    en: "Switch device to dark mode",
    "zh-CN": "将设备切换为深色模式",
  },
  "deviceControls.textSize": { en: "Device text size", "zh-CN": "设备文字大小" },
  "deviceControls.deviceTools": { en: "Device tools", "zh-CN": "设备工具" },
  "deviceControls.capturingScreenshot": {
    en: "Capturing screenshot",
    "zh-CN": "正在截屏",
  },
  "deviceControls.saveScreenshot": { en: "Save screenshot", "zh-CN": "保存截图" },
  "deviceControls.moreActions": { en: "More device actions", "zh-CN": "更多设备操作" },
  "deviceControls.floatOverChat": {
    en: "Float device over chat",
    "zh-CN": "在会话上方悬浮显示设备",
  },
  "deviceControls.closePanel": { en: "Close device panel", "zh-CN": "关闭设备面板" },
  "deviceControls.returnToPool": {
    en: "Return device to the pool",
    "zh-CN": "归还设备到设备池",
  },
  "deviceControls.powerOff": { en: "Power off device", "zh-CN": "关闭设备电源" },
  "deviceControls.view3d": { en: "3D view", "zh-CN": "3D 视图" },
  "deviceControls.viewFlat": { en: "Flat view", "zh-CN": "平面视图" },
  "deviceControls.detachMagicKeyboard": {
    en: "Detach Magic Keyboard",
    "zh-CN": "断开妙控键盘",
  },
  "deviceControls.attachMagicKeyboard": {
    en: "Attach Magic Keyboard",
    "zh-CN": "连接妙控键盘",
  },
  "deviceControls.restore3dView": { en: "Restore 3D view", "zh-CN": "重置 3D 视图" },

  "device.textSizeSmall": { en: "Small", "zh-CN": "小" },
  "device.textSizeDefault": { en: "Default", "zh-CN": "默认" },
  "device.textSizeLarge": { en: "Large", "zh-CN": "大" },
  "device.textSizeExtraLarge": { en: "Extra large", "zh-CN": "超大" },
  "device.hostFallback": { en: "Device host", "zh-CN": "设备主机" },

  "deviceDuo.laptopStand": { en: "Laptop stand", "zh-CN": "笔记本支架" },
  "deviceDuo.tentStand": { en: "Tent stand", "zh-CN": "帐篷支架" },
  "deviceDuo.closed": { en: "Closed", "zh-CN": "合拢" },
  "deviceDuo.book": { en: "Book", "zh-CN": "书本模式" },
  "deviceDuo.laptop": { en: "Laptop", "zh-CN": "笔记本模式" },
  "deviceDuo.open": { en: "Open", "zh-CN": "展开" },
  "deviceDuo.standsLabel": { en: "iPhone Duo stands", "zh-CN": "iPhone Duo 支架" },
  "deviceDuo.foldShapeLabel": { en: "Fold shape", "zh-CN": "折叠形态" },
  "deviceDuo.deviceStanceLabel": { en: "Device stance", "zh-CN": "设备姿态" },
  "deviceDuo.viewportAriaLabel": {
    en: "Interactive 3D iPhone Duo. Drag the screen to interact. Drag outside it or swipe with two fingers to turn. Pinch over the device to open or close its hinge.",
    "zh-CN":
      "可交互 3D iPhone Duo。拖动屏幕进行交互。在屏幕外拖动或双指滑动可旋转视角。在设备上双指捏合可开合铰链。",
  },

  "devicePhone.viewportAriaLabel": {
    en: "Interactive 3D device. Drag the screen to interact. Drag outside it or swipe with two fingers to turn.",
    "zh-CN": "可交互 3D 设备。拖动屏幕进行交互。在屏幕外拖动或双指滑动可旋转视角。",
  },

  "devicePanel.iosSimulators": { en: "iOS Simulators", "zh-CN": "iOS 模拟器" },
  "devicePanel.androidEmulators": { en: "Android Emulators", "zh-CN": "Android 模拟器" },
  "devicePanel.startingDevicesBanner": {
    en: "Starting {devices}… This can take a minute.",
    "zh-CN": "正在启动 {devices}… 这可能需要一分钟。",
  },
  "devicePanel.devicesTitle": { en: "Devices", "zh-CN": "设备" },
  "devicePanel.openingDevice": { en: "Opening device…", "zh-CN": "正在打开设备…" },
  "devicePanel.startingDevice": { en: "Starting device…", "zh-CN": "正在启动设备…" },
  "devicePanel.installingSupport": {
    en: "Installing device support…",
    "zh-CN": "正在安装设备支持…",
  },
  "devicePanel.findingDevices": { en: "Finding devices…", "zh-CN": "正在查找设备…" },
  "devicePanel.retry": { en: "Retry", "zh-CN": "重试" },
  "devicePanel.hubFailedToStart": {
    en: "The device hub failed to start.",
    "zh-CN": "设备中心启动失败。",
  },
  "devicePanel.noDevicesFound": {
    en: "No simulators or emulators were found on this environment.",
    "zh-CN": "此环境中未找到任何模拟器。",
  },
  "devicePanel.running": { en: "Running", "zh-CN": "运行中" },
  "devicePanel.stopped": { en: "Stopped", "zh-CN": "已停止" },
  "devicePanel.open": { en: "Open", "zh-CN": "打开" },
  "devicePanel.start": { en: "Start", "zh-CN": "启动" },
  "devicePanel.openDeviceAria": { en: "Open {name}", "zh-CN": "打开 {name}" },
  "devicePanel.startDeviceAria": { en: "Start {name}", "zh-CN": "启动 {name}" },
  "devicePanel.noAndroidAvdHint": {
    en: "No Android virtual devices found. Create one in Android Studio's Device Manager, then refresh.",
    "zh-CN":
      "未找到 Android 虚拟设备。请在 Android Studio 的 Device Manager 中创建一个，然后刷新。",
  },
  "devicePanel.refreshDevices": { en: "Refresh devices", "zh-CN": "刷新设备" },
  "devicePanel.dismissError": {
    en: "Dismiss device error",
    "zh-CN": "关闭设备错误提示",
  },
  "devicePanel.listAnd": { en: " and ", "zh-CN": " 和 " },
  "devicePanel.incompleteListSingle": {
    en: "{platform} list on {label} may be incomplete.",
    "zh-CN": "{label} 上的 {platform} 列表可能不完整。",
  },
  "devicePanel.incompleteListMultiple": {
    en: "{platforms} lists on {label} may be incomplete.",
    "zh-CN": "{label} 上的 {platforms} 列表可能不完整。",
  },
  "devicePanel.discoveryWarning": {
    en: "Device discovery on {label} reported a warning.",
    "zh-CN": "{label} 上的设备发现报告了警告。",
  },
  "devicePanel.retryDiscoveryAria": {
    en: "Retry device discovery on {label}",
    "zh-CN": "重试 {label} 上的设备发现",
  },
  "devicePanel.retrying": { en: "Retrying…", "zh-CN": "正在重试…" },
  "devicePanel.detailsForAria": {
    en: "Details for {label}",
    "zh-CN": "{label} 的详细信息",
  },
  "devicePanel.details": { en: "Details", "zh-CN": "详情" },
  "devicePanel.dismissWarningAria": {
    en: "Dismiss device warning for {label}",
    "zh-CN": "关闭 {label} 的设备警告",
  },

  "deviceSetup.hubDescription": {
    en: "Enable this environment to open simulators and emulators, whether they run here or on a remote device host.",
    "zh-CN": "启用此环境以打开模拟器，无论其运行在本地还是远程设备主机上。",
  },
  "deviceSetup.agentDescription": {
    en: "Allow new agent sessions in this environment to start and control local and remote devices, with required tools set up automatically.",
    "zh-CN": "允许此环境中的新 Agent 会话启动并控制本地与远程设备，并自动配置所需工具。",
  },
  "deviceSetup.androidListIncomplete": {
    en: "The Android device list may be incomplete. Check the device host and try again.",
    "zh-CN": "Android 设备列表可能不完整。请检查设备主机后重试。",
  },
  "deviceSetup.supportNotDetected": {
    en: "{platform} support was not detected.",
    "zh-CN": "未检测到 {platform} 支持。",
  },
  "deviceSetup.noDevicesDiscoveryProblem": {
    en: "No {platform} devices were listed because device discovery reported a problem.",
    "zh-CN": "由于设备发现报告了问题，未能列出 {platform} 设备。",
  },
  "deviceSetup.iosNoRuntime": {
    en: "Xcode is installed, but no iOS Simulator is available. Install a runtime in Xcode Settings → Components.",
    "zh-CN":
      "已安装 Xcode，但没有可用的 iOS 模拟器。请在 Xcode Settings → Components 中安装运行时。",
  },
  "deviceSetup.androidNoAvd": {
    en: "The Android SDK is installed, but no virtual device exists. Create one in Android Studio → Device Manager.",
    "zh-CN":
      "已安装 Android SDK，但尚未创建虚拟设备。请在 Android Studio → Device Manager 中创建一个。",
  },
  "deviceSetup.easIosAvailable": {
    en: "{hostLabel} starts iOS Simulators in the cloud with EAS Simulator.",
    "zh-CN": "{hostLabel} 使用 EAS Simulator 在云端启动 iOS 模拟器。",
  },
  "deviceSetup.easAndroidAvailable": {
    en: "{hostLabel} starts Android emulators in the cloud with EAS Simulator.",
    "zh-CN": "{hostLabel} 使用 EAS Simulator 在云端启动 Android 模拟器。",
  },
  "deviceSetup.iosAvailableLocal": {
    en: "Xcode and iOS Simulator are available.",
    "zh-CN": "Xcode 和 iOS 模拟器可用。",
  },
  "deviceSetup.iosAvailableRemote": {
    en: "Xcode and iOS Simulator are available on {hostLabel}.",
    "zh-CN": "{hostLabel} 上的 Xcode 和 iOS 模拟器可用。",
  },
  "deviceSetup.androidAvailableLocal": {
    en: "The Android SDK and Emulator are available.",
    "zh-CN": "Android SDK 和模拟器可用。",
  },
  "deviceSetup.androidAvailableRemote": {
    en: "The Android SDK and Emulator are available on {hostLabel}.",
    "zh-CN": "{hostLabel} 上的 Android SDK 和模拟器可用。",
  },
  "deviceSetup.title": { en: "Set up devices", "zh-CN": "设置设备" },
  "deviceSetup.description": {
    en: "Review what runs on this environment before using simulators and emulators.",
    "zh-CN": "在使用模拟器之前，请检查此环境中的运行配置。",
  },
  "deviceSetup.stepHub": { en: "Device hub", "zh-CN": "设备中心" },
  "deviceSetup.stepSimulators": { en: "Simulators", "zh-CN": "模拟器" },
  "deviceSetup.stepAgentAccess": { en: "Agent access", "zh-CN": "Agent 访问权限" },
  "deviceSetup.enableHubHeading": { en: "Enable the device hub", "zh-CN": "启用设备中心" },
  "deviceSetup.enableHubAria": { en: "Enable device hub", "zh-CN": "启用设备中心" },
  "deviceSetup.checkSimulatorHeading": {
    en: "Check simulator support",
    "zh-CN": "检查模拟器支持",
  },
  "deviceSetup.allowAgentHeading": { en: "Allow agent control", "zh-CN": "允许 Agent 控制" },
  "deviceSetup.allowAgentAria": {
    en: "Allow agents to control devices",
    "zh-CN": "允许 Agent 控制设备",
  },
  "deviceSetup.agentAccessHint": {
    en: "Leave this off to keep manual device controls without giving agents access.",
    "zh-CN": "保持关闭状态即可仅保留手动设备控制，而不向 Agent 开放访问权限。",
  },
  "deviceSetup.cancel": { en: "Cancel", "zh-CN": "取消" },
  "deviceSetup.back": { en: "Back", "zh-CN": "返回" },
  "deviceSetup.continue": { en: "Continue", "zh-CN": "继续" },
  "deviceSetup.saving": { en: "Saving…", "zh-CN": "保存中…" },
  "deviceSetup.done": { en: "Done", "zh-CN": "完成" },
  "deviceSetup.installingCompact": { en: "Installing…", "zh-CN": "安装中…" },
  "deviceSetup.installingHub": { en: "Installing device hub…", "zh-CN": "正在安装设备中心…" },
  "deviceSetup.startingCompact": { en: "Starting…", "zh-CN": "启动中…" },
  "deviceSetup.startingHub": { en: "Starting device hub…", "zh-CN": "正在启动设备中心…" },
  "deviceSetup.updatingCompact": { en: "Updating…", "zh-CN": "更新中…" },
  "deviceSetup.updatingHub": { en: "Updating device hub…", "zh-CN": "正在更新设备中心…" },
  "deviceSetup.hubReady": { en: "Device hub is ready.", "zh-CN": "设备中心已就绪。" },
  "deviceSetup.eitherPlatformHint": {
    en: "You can use either platform. Fixing a missing platform does not block the other one.",
    "zh-CN": "两个平台可任选其一使用。修复缺失平台不会影响另一平台的正常使用。",
  },
  "deviceSetup.checking": { en: "Checking…", "zh-CN": "检查中…" },
  "deviceSetup.checkAgain": { en: "Check again", "zh-CN": "重新检查" },
  "deviceSetup.installingAgentTools": {
    en: "Installing agent tools…",
    "zh-CN": "正在安装 Agent 工具…",
  },
  "deviceSetup.startingAgentTools": {
    en: "Starting agent tools…",
    "zh-CN": "正在启动 Agent 工具…",
  },
  "deviceSetup.updatingAgentAccess": {
    en: "Updating agent access…",
    "zh-CN": "正在更新 Agent 访问权限…",
  },
  "deviceSetup.agentToolsReady": {
    en: "Agent tools are ready.",
    "zh-CN": "Agent 工具已就绪。",
  },
  "deviceSetup.platformReady": { en: "Ready", "zh-CN": "已就绪" },

  "deviceToolVersions.deviceHub": { en: "Device hub", "zh-CN": "设备中心" },
  "deviceToolVersions.agentDevice": { en: "Agent device", "zh-CN": "Agent 设备" },
  "deviceToolVersions.ariaVersion": {
    en: "{label}: version {version}. Show details",
    "zh-CN": "{label}：版本 {version}。查看详情",
  },
  "deviceToolVersions.ariaNotInstalled": {
    en: "{label}: not installed. Show details",
    "zh-CN": "{label}：未安装。查看详情",
  },
  "deviceToolVersions.ariaVersionUnknown": {
    en: "{label}: version unknown. Show details",
    "zh-CN": "{label}：版本未知。查看详情",
  },
  "deviceToolVersions.notInstalled": { en: "Not installed", "zh-CN": "未安装" },
  "deviceToolVersions.versionUnknown": { en: "Version unknown", "zh-CN": "版本未知" },
  "deviceToolVersions.versionsUnavailable": {
    en: "Versions unavailable",
    "zh-CN": "版本不可用",
  },
  "deviceToolVersions.versions": { en: "Versions", "zh-CN": "版本" },
  "deviceToolVersions.deviceTools": { en: "Device tools", "zh-CN": "设备工具" },
  "deviceToolVersions.running": { en: "Running", "zh-CN": "运行中" },
  "deviceToolVersions.notRunning": { en: "Not running", "zh-CN": "未运行" },
  "deviceToolVersions.required": { en: "Required", "zh-CN": "所需版本" },
  "deviceToolVersions.installed": { en: "Installed", "zh-CN": "已安装" },
  "deviceToolVersions.none": { en: "None", "zh-CN": "无" },
  "deviceToolVersions.notChecked": {
    en: "Versions have not been checked.",
    "zh-CN": "尚未检查版本。",
  },
  "deviceToolVersions.autoUpdateManagedBy": {
    en: "Managed by {owner}. Tools update automatically on this host when needed.",
    "zh-CN": "由 {owner} 管理。此主机上的工具将在需要时自动更新。",
  },
  "deviceToolVersions.autoUpdate": {
    en: "Tools update automatically on this host when needed.",
    "zh-CN": "此主机上的工具将在需要时自动更新。",
  },

  "deviceTools.colorFilterNone": { en: "None", "zh-CN": "无" },
  "deviceTools.colorFilterGrayscale": { en: "Grayscale", "zh-CN": "灰度" },
  "deviceTools.colorFilterRedGreen": {
    en: "Red / green (protanopia)",
    "zh-CN": "红/绿（红色盲）",
  },
  "deviceTools.colorFilterGreenRed": {
    en: "Green / red (deuteranopia)",
    "zh-CN": "绿/红（绿色盲）",
  },
  "deviceTools.colorFilterBlueYellow": {
    en: "Blue / yellow (tritanopia)",
    "zh-CN": "蓝/黄（蓝色盲）",
  },
  "deviceTools.orientationPortrait": { en: "Portrait", "zh-CN": "竖屏" },
  "deviceTools.orientationLandscapeLeft": { en: "Landscape left", "zh-CN": "向左横屏" },
  "deviceTools.orientationUpsideDown": { en: "Upside down", "zh-CN": "倒置竖屏" },
  "deviceTools.orientationLandscapeRight": { en: "Landscape right", "zh-CN": "向右横屏" },
  "deviceTools.permCamera": { en: "Camera", "zh-CN": "相机" },
  "deviceTools.permMicrophone": { en: "Microphone", "zh-CN": "麦克风" },
  "deviceTools.permPhotos": { en: "Photos", "zh-CN": "照片" },
  "deviceTools.permContacts": { en: "Contacts", "zh-CN": "通讯录" },
  "deviceTools.permCalendar": { en: "Calendar", "zh-CN": "日历" },
  "deviceTools.permReminders": { en: "Reminders", "zh-CN": "提醒事项" },
  "deviceTools.permLocation": { en: "Location", "zh-CN": "定位" },
  "deviceTools.permNotifications": { en: "Notifications", "zh-CN": "通知" },
  "deviceTools.permMotion": { en: "Motion", "zh-CN": "运动与健身" },
  "deviceTools.permMediaLibrary": { en: "Media library", "zh-CN": "媒体资料库" },
  "deviceTools.permFaceId": { en: "Face ID", "zh-CN": "面容 ID" },
  "deviceTools.permPhysicalActivity": { en: "Physical activity", "zh-CN": "健身运动" },
  "deviceTools.locationSanFrancisco": { en: "San Francisco", "zh-CN": "旧金山" },
  "deviceTools.locationNewYork": { en: "New York", "zh-CN": "纽约" },
  "deviceTools.locationLondon": { en: "London", "zh-CN": "伦敦" },
  "deviceTools.locationStockholm": { en: "Stockholm", "zh-CN": "斯德哥尔摩" },
  "deviceTools.locationTokyo": { en: "Tokyo", "zh-CN": "东京" },
  "deviceTools.title": { en: "Tools", "zh-CN": "工具" },
  "deviceTools.closeTools": { en: "Close tools", "zh-CN": "关闭工具面板" },
  "deviceTools.readingSettings": {
    en: "Reading device settings…",
    "zh-CN": "正在读取设备设置…",
  },
  "deviceTools.hostDiagnostics": { en: "Host diagnostics", "zh-CN": "主机诊断" },
  "deviceTools.sectionApp": { en: "App", "zh-CN": "应用" },
  "deviceTools.foreground": { en: "Foreground", "zh-CN": "前台应用" },
  "deviceTools.terminate": { en: "Terminate", "zh-CN": "终止" },
  "deviceTools.relaunch": { en: "Relaunch", "zh-CN": "重新启动" },
  "deviceTools.openUrlPlaceholder": {
    en: "https://… or myapp://",
    "zh-CN": "https://… 或 myapp://",
  },
  "deviceTools.open": { en: "Open", "zh-CN": "打开" },
  "deviceTools.bundleIdPlaceholder": {
    en: "Bundle ID to launch",
    "zh-CN": "要启动的 Bundle ID",
  },
  "deviceTools.packageNamePlaceholder": {
    en: "Package name to launch",
    "zh-CN": "要启动的包名",
  },
  "deviceTools.launch": { en: "Launch", "zh-CN": "启动" },
  "deviceTools.sectionSimulator": { en: "Simulator", "zh-CN": "模拟器" },
  "deviceTools.sectionEmulator": { en: "Emulator", "zh-CN": "模拟器" },
  "deviceTools.appearance": { en: "Appearance", "zh-CN": "外观" },
  "deviceTools.appearanceLight": { en: "Light", "zh-CN": "浅色" },
  "deviceTools.appearanceDark": { en: "Dark", "zh-CN": "深色" },
  "deviceTools.textSize": { en: "Text size", "zh-CN": "文字大小" },
  "deviceTools.liquidGlass": { en: "Liquid Glass", "zh-CN": "Liquid Glass" },
  "deviceTools.liquidGlassClear": { en: "Clear", "zh-CN": "通透" },
  "deviceTools.liquidGlassTinted": { en: "Tinted", "zh-CN": "着色" },
  "deviceTools.colorFilter": { en: "Color filter", "zh-CN": "色彩滤镜" },
  "deviceTools.orientation": { en: "Orientation", "zh-CN": "屏幕方向" },
  "deviceTools.rotateToPlaceholder": { en: "Rotate to…", "zh-CN": "旋转至…" },
  "deviceTools.reduceMotion": { en: "Reduce Motion", "zh-CN": "减弱动态效果" },
  "deviceTools.increaseContrast": { en: "Increase Contrast", "zh-CN": "增强对比度" },
  "deviceTools.reduceTransparency": { en: "Reduce Transparency", "zh-CN": "降低透明度" },
  "deviceTools.showBorders": { en: "Show Borders", "zh-CN": "显示边框" },
  "deviceTools.voiceOver": { en: "VoiceOver", "zh-CN": "旁白" },
  "deviceTools.network": { en: "Network", "zh-CN": "网络" },
  "deviceTools.accessibility": { en: "Accessibility", "zh-CN": "辅助功能" },
  "deviceTools.overlayElementFrames": {
    en: "Overlay element frames",
    "zh-CN": "叠加显示元素边框",
  },
  "deviceTools.pushNotification": { en: "Push notification", "zh-CN": "推送通知" },
  "deviceTools.alertTextPlaceholder": { en: "Alert text", "zh-CN": "提醒文本" },
  "deviceTools.send": { en: "Send", "zh-CN": "发送" },
  "deviceTools.openAppFirst": { en: "Open an app first.", "zh-CN": "请先打开一个应用。" },
  "deviceTools.unknown": { en: "Unknown", "zh-CN": "未知" },
  "deviceTools.location": { en: "Location", "zh-CN": "定位" },
  "deviceTools.latitude": { en: "Latitude", "zh-CN": "纬度" },
  "deviceTools.longitude": { en: "Longitude", "zh-CN": "经度" },
  "deviceTools.locationPresetAria": { en: "Location preset", "zh-CN": "位置预设" },
  "deviceTools.presetPlaceholder": { en: "Preset…", "zh-CN": "预设…" },
  "deviceTools.set": { en: "Set", "zh-CN": "设置" },
  "deviceTools.clear": { en: "Clear", "zh-CN": "清除" },
  "deviceTools.permissions": { en: "Permissions", "zh-CN": "权限" },
  "deviceTools.appId": { en: "App ID", "zh-CN": "应用 ID" },
  "deviceTools.permission": { en: "Permission", "zh-CN": "权限" },
  "deviceTools.grant": { en: "Grant", "zh-CN": "授予" },
  "deviceTools.revoke": { en: "Revoke", "zh-CN": "撤销" },
  "deviceTools.reset": { en: "Reset", "zh-CN": "重置" },
  "deviceTools.eventLog": { en: "Event log", "zh-CN": "事件日志" },
  "deviceTools.noEventsYet": { en: "No events yet.", "zh-CN": "暂无事件。" },

  "previewChrome.navigation": { en: "Navigation", "zh-CN": "导航" },
  "previewChrome.back": { en: "Back", "zh-CN": "后退" },
  "previewChrome.forward": { en: "Forward", "zh-CN": "前进" },
  "previewChrome.stop": { en: "Stop", "zh-CN": "停止" },
  "previewChrome.refresh": { en: "Refresh", "zh-CN": "刷新" },
  "previewChrome.loading": { en: "Loading…", "zh-CN": "加载中…" },
  "previewChrome.searchOrEnterUrl": {
    en: "Search or enter URL",
    "zh-CN": "搜索或输入 URL",
  },
  "previewChrome.openInSystemBrowser": {
    en: "Open in system browser",
    "zh-CN": "在系统浏览器中打开",
  },
  "previewChrome.cancelAnnotation": { en: "Cancel annotation", "zh-CN": "取消批注" },
  "previewChrome.annotatePreview": { en: "Annotate preview", "zh-CN": "批注预览" },
  "previewChrome.cancelAnnotationEsc": {
    en: "Cancel annotation (Esc)",
    "zh-CN": "取消批注 (Esc)",
  },
  "previewChrome.annotateTooltip": {
    en: "Annotate elements, regions, and drawings",
    "zh-CN": "批注元素、区域或绘制标记",
  },
  "previewChrome.stopRecording": { en: "Stop recording", "zh-CN": "停止录制" },
  "previewChrome.captureScreenshot": { en: "Capture screenshot", "zh-CN": "截取屏幕" },
  "previewChrome.captureTooltip": {
    en: "Screenshot · Shift-click to record",
    "zh-CN": "截屏 · 按住 Shift 点击可录屏",
  },
  "previewChrome.closeFloatingPreview": {
    en: "Close floating preview",
    "zh-CN": "关闭悬浮预览",
  },
  "previewChrome.floatPreviewOverChat": {
    en: "Float preview over chat",
    "zh-CN": "在会话上方悬浮预览",
  },

  "previewEmpty.title": { en: "No preview yet", "zh-CN": "暂无预览" },
  "previewEmpty.description": {
    en: "Type a URL above, or run a dev script. Local servers this thread starts will show up here automatically.",
    "zh-CN": "在上方输入 URL，或运行开发脚本。当前会话启动的本地服务将自动显示在此处。",
  },
  "previewEmpty.recentlyUsed": { en: "Recently used", "zh-CN": "最近使用" },
  "previewEmpty.localServers": { en: "Local servers", "zh-CN": "本地服务" },
  "previewEmpty.localServersHint": {
    en: "Select a live local server to open it in this browser tab.",
    "zh-CN": "选择正在运行的本地服务以在此浏览器标签页中打开。",
  },

  "previewMoreMenu.colorSchemeSystem": { en: "System", "zh-CN": "跟随系统" },
  "previewMoreMenu.colorSchemeLight": { en: "Light", "zh-CN": "浅色" },
  "previewMoreMenu.colorSchemeDark": { en: "Dark", "zh-CN": "深色" },
  "previewMoreMenu.previewMenuAria": { en: "Preview menu", "zh-CN": "预览菜单" },
  "previewMoreMenu.more": { en: "More", "zh-CN": "更多" },
  "previewMoreMenu.hardReload": { en: "Hard reload", "zh-CN": "强制重新加载" },
  "previewMoreMenu.openDevTools": { en: "Open DevTools", "zh-CN": "打开 DevTools" },
  "previewMoreMenu.closeSeparateWindow": {
    en: "Close separate preview window",
    "zh-CN": "关闭独立预览窗口",
  },
  "previewMoreMenu.openSeparateWindow": {
    en: "Open separate preview window",
    "zh-CN": "在独立窗口中打开预览",
  },
  "previewMoreMenu.hideDeviceToolbar": {
    en: "Hide device toolbar",
    "zh-CN": "隐藏设备工具栏",
  },
  "previewMoreMenu.showDeviceToolbar": {
    en: "Show device toolbar",
    "zh-CN": "显示设备工具栏",
  },
  "previewMoreMenu.appearance": { en: "Appearance", "zh-CN": "外观" },
  "previewMoreMenu.zoom": { en: "Zoom", "zh-CN": "缩放" },
  "previewMoreMenu.zoomOut": { en: "Zoom out", "zh-CN": "缩小" },
  "previewMoreMenu.zoomIn": { en: "Zoom in", "zh-CN": "放大" },
  "previewMoreMenu.resetZoom": { en: "Reset zoom", "zh-CN": "重置缩放" },
  "previewMoreMenu.profileLabel": {
    en: "Profile: {profileName}",
    "zh-CN": "配置文件：{profileName}",
  },
  "previewMoreMenu.clearCookies": { en: "Clear cookies", "zh-CN": "清除 Cookie" },
  "previewMoreMenu.clearCache": { en: "Clear cache", "zh-CN": "清除缓存" },

  "previewUnreachable.fileNotShownTitle": {
    en: "This file can\u2019t be shown here",
    "zh-CN": "无法在此显示该文件",
  },
  "previewUnreachable.fileDownloadedSuffix": {
    en: " from {host} was downloaded instead.",
    "zh-CN": "（来自 {host}）已改为下载。",
  },
  "previewUnreachable.openInBrowser": {
    en: "Open in browser",
    "zh-CN": "在浏览器中打开",
  },
  "previewUnreachable.download": { en: "Download", "zh-CN": "下载" },
  "previewUnreachable.siteUnreachableTitle": {
    en: "This site can\u2019t be reached",
    "zh-CN": "无法访问此网站",
  },
  "previewUnreachable.tryHeading": { en: "Try:", "zh-CN": "请尝试：" },
  "previewUnreachable.tryConnection": {
    en: "Checking your connection",
    "zh-CN": "检查网络连接",
  },
  "previewUnreachable.tryDevServer": {
    en: "Confirming the dev server is running",
    "zh-CN": "确认开发服务器正在运行",
  },
  "previewUnreachable.tryEnvironmentBrowser": {
    en: "Opening it in the environment\u2019s browser, which reaches its network",
    "zh-CN": "在该环境的浏览器中打开，以访问其所在网络",
  },
  "previewUnreachable.tryProxyFirewall": {
    en: "Checking the proxy and the firewall",
    "zh-CN": "检查代理和防火墙设置",
  },
  "previewUnreachable.hideDetails": { en: "Hide details", "zh-CN": "隐藏详情" },
  "previewUnreachable.details": { en: "Details", "zh-CN": "详情" },
  "previewUnreachable.reload": { en: "Reload", "zh-CN": "重新加载" },

  "miniPlayer.popOutFailed": {
    en: "Unable to pop out preview",
    "zh-CN": "无法弹出预览窗口",
  },
  "miniPlayer.updatePoppedOutFailed": {
    en: "Unable to update popped-out preview",
    "zh-CN": "无法更新弹出的预览窗口",
  },
  "miniPlayer.genericError": { en: "An error occurred.", "zh-CN": "发生了错误。" },
  "miniPlayer.floatingBrowserLabel": {
    en: "Floating browser preview",
    "zh-CN": "悬浮浏览器预览",
  },
  "miniPlayer.closePoppedOutAria": {
    en: "Close popped-out preview",
    "zh-CN": "关闭弹出的预览窗口",
  },
  "miniPlayer.popIntoSeparateWindowAria": {
    en: "Pop preview into separate window",
    "zh-CN": "将预览弹出至独立窗口",
  },
  "miniPlayer.closeSeparateWindowTooltip": {
    en: "Close separate window",
    "zh-CN": "关闭独立窗口",
  },
  "miniPlayer.popIntoSeparateWindowTooltip": {
    en: "Pop into separate window",
    "zh-CN": "弹出至独立窗口",
  },
  "miniPlayer.reconnectingPreview": {
    en: "Reconnecting preview…",
    "zh-CN": "正在重新连接预览…",
  },
  "miniPlayer.floatingDeviceLabel": {
    en: "Floating device preview",
    "zh-CN": "悬浮设备预览",
  },
  "miniPlayer.recordingPreview": {
    en: "Recording preview",
    "zh-CN": "正在录制预览",
  },
  "miniPlayer.openInRightPanelAria": {
    en: "Open preview in right panel",
    "zh-CN": "在右侧面板中打开预览",
  },
  "miniPlayer.openInRightPanelTooltip": {
    en: "Open in right panel",
    "zh-CN": "在右侧面板中打开",
  },
  "miniPlayer.closeFloatingPreview": {
    en: "Close floating preview",
    "zh-CN": "关闭悬浮预览",
  },
} as const satisfies MessageCatalog;
