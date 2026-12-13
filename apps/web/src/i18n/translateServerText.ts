import { getUiLocale } from "./store";
import type { UiLocale } from "./types";

const EXACT_ZH_MAP: Readonly<Record<string, string>> = {
  "Not started": "未开始",
  Queued: "排队中",
  Preparing: "准备中",
  Starting: "启动中",
  Pending: "待处理",
  Running: "运行中",
  Waiting: "等待中",
  Completed: "已完成",
  Failed: "失败",
  Cancelled: "已取消",
  Interrupted: "已中断",
  Unknown: "未知",
  "Read only": "只读",
  "Read-only": "只读",
  Supervised: "受监管",
  Auto: "自动",
  "Full access": "完全访问",
  Plan: "规划",
  Default: "默认",
  Connected: "已连接",
  Connecting: "连接中",
  Reconnecting: "重连中",
  Disconnected: "已断开",
  Offline: "离线",
  Online: "在线",
  "Authentication required": "需要身份认证",
  "Permission denied": "权限不足",
  "Connection lost": "连接已断开",
  "Request timed out": "请求超时",
  "Not found": "未找到",
  "New thread": "新建会话",
  Monthly: "月度",
  Weekly: "每周",
  Daily: "每日",
  Hourly: "每小时",
  "5-hour": "5 小时",
  Session: "当前会话",
};

const PREFIX_ZH_RULES: ReadonlyArray<readonly [RegExp, (match: RegExpMatchArray) => string]> = [
  [
    /^Outcome unknown after restart\. Verify the result before retrying\.$/i,
    () => "重启后结果状态未知，重试前请先核验本地产物。",
  ],
  [/^Connection failed:\s*(.+)$/i, (m) => `连接失败：${m[1]}`],
  [/^Failed to connect(?:\s+to\s+(.+))?\.?$/i, (m) => (m[1] ? `无法连接到 ${m[1]}` : "连接失败")],
  [/^Authentication failed:\s*(.+)$/i, (m) => `身份认证失败：${m[1]}`],
  [/^Invalid pairing code\.?$/i, () => "配对码无效"],
  [/^Pairing code expired\.?$/i, () => "配对码已过期"],
  [/^Thread not found\.?$/i, () => "未找到该会话"],
  [/^Project not found\.?$/i, () => "未找到该项目"],
];

export function translateServerText(text: string, locale: UiLocale = getUiLocale()): string {
  if (locale !== "zh-CN" || !text) return text;
  const trimmed = text.trim();
  const exact = EXACT_ZH_MAP[trimmed];
  if (exact) return exact;
  for (const [pattern, replace] of PREFIX_ZH_RULES) {
    const match = trimmed.match(pattern);
    if (match) return replace(match);
  }
  return text;
}
