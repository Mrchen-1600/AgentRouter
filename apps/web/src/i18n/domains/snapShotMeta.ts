import type { MessageCatalog } from "../types";

export const snapShotMetaMessages = {
  "status.checking": { en: "Checking snapshots…", "zh-CN": "正在检查截图环境…" },
  "status.notSupported": {
    en: "Not supported on this platform.",
    "zh-CN": "当前平台不支持此功能。",
  },
  "status.turnOnToSetup": {
    en: "Turn this on to set up snapshots.",
    "zh-CN": "开启此开关以配置窗口截图。",
  },
  "summary.needsAttention": { en: "Capture needs attention", "zh-CN": "截图功能需要注意" },
  "summary.checkAccessInSetup": {
    en: "Check capture access in setup",
    "zh-CN": "请在配置向导中检查截图权限",
  },
  "summary.installHelper": {
    en: "Install the capture helper to continue",
    "zh-CN": "请安装截图辅助组件以继续",
  },
  "summary.setupActiveWindow": {
    en: "Set up active-window snapshots",
    "zh-CN": "配置当前窗口截图",
  },
  "summary.manualCaptureOnly": {
    en: "Manual capture only. You'll choose a window each time",
    "zh-CN": "仅支持手动截图，每次截图时需手动选择窗口",
  },
  "summary.enableToContinue": { en: "Enable capture to continue", "zh-CN": "启用截图功能以继续" },
  "summary.connectingShortcut": { en: "Connecting your shortcut…", "zh-CN": "正在连接快捷键…" },
  "summary.waitingPermission": {
    en: "Waiting for shortcut permission",
    "zh-CN": "正在等待快捷键权限确认",
  },
  "summary.ready": { en: "Ready to capture", "zh-CN": "截图已就绪" },
  "summary.useFromAnotherApp": {
    en: "Use your shortcut from another app",
    "zh-CN": "请在其他应用中按下快捷键测试",
  },
  "summary.shortcutSaved": { en: "Shortcut saved", "zh-CN": "快捷键已保存" },
  "summary.finishShortcutSetup": { en: "Finish shortcut setup", "zh-CN": "请完成快捷键配置" },
  "shortcut.approvePrompt": {
    en: "Approve the shortcut permission prompt to continue.",
    "zh-CN": "请批准快捷键权限弹窗以继续。",
  },
  "shortcut.saved": { en: "Shortcut saved.", "zh-CN": "快捷键已保存。" },
  "button.continueSetup": { en: "Continue setup", "zh-CN": "继续配置" },
  "button.manageCapture": { en: "Manage capture", "zh-CN": "管理截图设置" },
  "button.setupDesktopCapture": { en: "Set up {desktop} capture", "zh-CN": "配置 {desktop} 截图" },
  "feedback.unavailable": {
    en: "Capture effects aren't available on this desktop.",
    "zh-CN": "当前桌面环境不支持截图动效。",
  },
  "feedback.installHelper": {
    en: "Install or update the capture helper to enable effects.",
    "zh-CN": "请安装或更新截图辅助组件以启用动效。",
  },
  "feedback.unavailableNiri": {
    en: "Capture effects aren't available on Niri.",
    "zh-CN": "Niri 桌面环境不支持截图动效。",
  },
  "feedback.updateGnome": {
    en: "Update the GNOME extension, then sign out and back in to enable effects.",
    "zh-CN": "请更新 GNOME 扩展，然后注销并重新登录以启用动效。",
  },
  "feedback.finishGnome": {
    en: "Finish extension setup to enable effects.",
    "zh-CN": "请完成扩展配置以启用动效。",
  },
  "description.manualPicker": {
    en: "Automatic capture isn't available here. Choose a window instead.",
    "zh-CN": "当前环境不支持自动捕获，请改为手动选择窗口。",
  },
  "description.default": {
    en: "Capture a window and attach it to your current draft.",
    "zh-CN": "截取任意应用窗口并直接附加到当前草稿。",
  },
  "accessibility.screenshotOnly": {
    en: "This desktop only provides a screenshot.",
    "zh-CN": "当前桌面环境仅提供屏幕截图（不含无障碍元素树）。",
  },
  "unavailable.updateDesktop": {
    en: "Update the desktop app to use snapshots.",
    "zh-CN": "请更新桌面应用以使用窗口截图功能。",
  },
  "unavailable.desktopOnly": {
    en: "Only available in the desktop app.",
    "zh-CN": "仅在桌面端应用中可用。",
  },
  "check.stillUnable": {
    en: "Still unable to check access. See Advanced for help.",
    "zh-CN": "仍无法检查权限，请展开“高级选项”查看帮助。",
  },
  "check.readyPicker": {
    en: "Ready. You'll choose a window each time.",
    "zh-CN": "已就绪，每次截图时你将手动选择目标窗口。",
  },
  "check.waitingSignOut": {
    en: "Still waiting for you to sign out and back in.",
    "zh-CN": "仍在等待你注销并重新登录系统。",
  },
  "check.readyShortcut": {
    en: "Ready. Continue to choose your shortcut.",
    "zh-CN": "已就绪，请继续设置快捷键。",
  },
  "check.notReady": {
    en: "Not ready yet. Finish the step above.",
    "zh-CN": "尚未就绪，请先完成上方步骤。",
  },
} as const satisfies MessageCatalog;
