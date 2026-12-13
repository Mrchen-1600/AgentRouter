import type { MessageCatalog, UiLocale } from "../types";
import { translateMessage } from "../translate";

export const keybindingsMetaMessages = {
  "group.navigation": { en: "Navigation", "zh-CN": "导航" },
  "group.threads": { en: "Threads", "zh-CN": "会话" },
  "group.composer": { en: "Composer", "zh-CN": "输入框" },
  "group.terminal": { en: "Terminal", "zh-CN": "终端" },
  "group.preview": { en: "Preview & diff", "zh-CN": "预览与 Diff" },
  "group.appearance": { en: "Appearance", "zh-CN": "外观" },
  "group.scripts": { en: "Project scripts", "zh-CN": "项目脚本" },
  "group.other": { en: "Other", "zh-CN": "其他" },
  "when.clearAll": { en: "Clear all conditions", "zh-CN": "清除所有条件" },
  "when.removeCondition": { en: "Remove condition", "zh-CN": "移除条件" },
  "when.removeGroup": { en: "Remove group and its conditions", "zh-CN": "移除条件组及其条件" },
  "when.invalidExpression": {
    en: "Use variables with !, &&, ||, and parentheses.",
    "zh-CN": "请使用变量配合 !、&&、|| 及括号编写条件表达式。",
  },
  "cmd.runScript": { en: "Run Script: {name}", "zh-CN": "运行脚本：{name}" },
  "cmd.usageMetric": { en: "Usage: {label}", "zh-CN": "用量：{label}" },
  "cmd.usagePeriod": { en: "Usage: Period: {label}", "zh-CN": "用量周期：{label}" },
  "cmd.threadJump": { en: "Thread: Jump: {index}", "zh-CN": "会话：跳转到第 {index} 个" },
  "cmd.modelPickerJump": {
    en: "Model Picker: Jump: {index}",
    "zh-CN": "模型选择器：跳转到第 {index} 个",
  },
} as const satisfies MessageCatalog;

const STATIC_COMMAND_ZH: Readonly<Record<string, string>> = {
  "workspace.focusNext": "工作区：聚焦下一个区域",
  "workspace.focusPrevious": "工作区：聚焦上一个区域",
  "sidebar.toggle": "侧边栏：显示/隐藏",
  "navigation.back": "导航：后退",
  "navigation.forward": "导航：前进",
  "terminal.toggle": "终端：显示/隐藏",
  "terminal.split": "终端：水平分屏",
  "terminal.splitVertical": "终端：垂直分屏",
  "terminal.new": "终端：新建终端",
  "terminal.close": "终端：关闭终端",
  "rightPanel.toggle": "右侧面板：显示/隐藏",
  "rightPanel.new": "右侧面板：新建标签页",
  "threadPanel.toggle": "会话详情面板：显示/隐藏",
  "rightPanel.toggleMaximized": "右侧面板：最大化/还原",
  "rightPanel.close": "右侧面板：关闭当前标签页",
  "view.reopenClosed": "视图：重新打开已关闭的标签页",
  "pullRequest.copyNumber": "PR：复制编号",
  "diff.toggle": "Diff：显示/隐藏",
  "preview.toggle": "预览：显示/隐藏",
  "preview.refresh": "预览：刷新页面",
  "preview.focusUrl": "预览：聚焦地址栏",
  "preview.zoomIn": "预览：放大",
  "preview.zoomOut": "预览：缩小",
  "preview.resetZoom": "预览：重置缩放",
  "commandPalette.toggle": "命令面板：打开/关闭",
  "filePicker.toggle": "文件选择器：打开/关闭",
  "projectSearch.toggle": "项目搜索：打开/关闭",
  "usage.open": "用量：打开用量统计",
  "usage.cost": "用量：按费用查看",
  "usage.tokens": "用量：按 Token 查看",
  "usage.limits": "用量：查看限额",
  "usage.period.day": "用量周期：今天",
  "usage.period.week": "用量周期：本周",
  "usage.period.month": "用量周期：本月",
  "usage.period.quarter": "用量周期：本季度",
  "theme.select": "主题：切换主题",
  "appearance.cycle": "外观：切换浅色/深色/跟随系统",
  "themeEditor.toggle": "主题编辑器：打开/关闭",
  "composer.stash": "输入框：暂存当前草稿",
  "composer.sendAlternate": "输入框：执行备用发送/引导操作",
  "composer.sendBackground": "输入框：在后台启动执行",
  "composer.sendAndNewThread": "输入框：发送并新建会话",
  "composer.dictation": "输入框：开始/结束语音听写",
  "composer.host": "输入框：切换执行环境",
  "composer.cycleHost": "输入框：轮换执行环境",
  "composer.effort": "输入框：选择推理强度",
  "composer.increaseEffort": "输入框：提高推理强度",
  "composer.decreaseEffort": "输入框：降低推理强度",
  "composer.mode": "输入框：切换权限模式",
  "composer.workspace": "输入框：切换工作区/Worktree",
  "composer.previousWorktree": "输入框：切换至上一个 Worktree",
  "composer.branch": "输入框：切换 Git 分支",
  "chat.new": "对话：新建会话",
  "chat.newLocal": "对话：在本地新建会话",
  "chat.newWithoutProject": "对话：新建无项目会话",
  "chat.find": "对话：在当前会话中查找",
  "editor.openFavorite": "编辑器：在默认编辑器中打开",
  "modelPicker.toggle": "模型选择器：打开/关闭",
  "modelPicker.previousProvider": "模型选择器：上一个 Provider",
  "modelPicker.nextProvider": "模型选择器：下一个 Provider",
  "thread.stop": "会话：停止当前运行",
  "thread.steerQueuedMessage": "队列：立即发送首条排队消息",
  "thread.editQueuedMessage": "队列：编辑最后一条排队消息",
  "thread.previous": "会话：切换到上一条",
  "thread.next": "会话：切换到下一条",
  "thread.copyReference": "会话：复制 PR 链接或会话引用",
  "thread.settle": "会话：标记为已完结",
  "thread.pin": "会话：置顶/取消置顶",
  "thread.undo": "会话：撤销操作",
};

export function translateKeybindingCommandZh(command: string): string | null {
  const exact = STATIC_COMMAND_ZH[command];
  if (exact) return exact;
  const threadJump = /^thread\.jump\.(\d+)$/.exec(command);
  if (threadJump) {
    return translateMessage(
      keybindingsMetaMessages,
      "cmd.threadJump",
      { index: threadJump[1]! },
      "zh-CN",
    );
  }
  const modelJump = /^modelPicker\.jump\.(\d+)$/.exec(command);
  if (modelJump) {
    return translateMessage(
      keybindingsMetaMessages,
      "cmd.modelPickerJump",
      { index: modelJump[1]! },
      "zh-CN",
    );
  }
  return null;
}

const GROUP_ID_TO_KEY: Readonly<Record<string, keyof typeof keybindingsMetaMessages>> = {
  navigation: "group.navigation",
  threads: "group.threads",
  composer: "group.composer",
  terminal: "group.terminal",
  preview: "group.preview",
  appearance: "group.appearance",
  scripts: "group.scripts",
  other: "group.other",
};

export function translateKeybindingGroupTitle(
  groupId: string,
  fallback: string,
  locale: UiLocale,
): string {
  const key = GROUP_ID_TO_KEY[groupId];
  return key ? translateMessage(keybindingsMetaMessages, key, undefined, locale) : fallback;
}
