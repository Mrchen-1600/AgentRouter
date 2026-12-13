import type { MessageCatalog, UiLocale } from "../types";
import { getUiLocale } from "../store";

export const providerMetaMessages = {
  "status.checkingHeadline": { en: "Checking provider status", "zh-CN": "正在检查 Provider 状态" },
  "status.checkingDetail": {
    en: "Waiting for the server to report installation and authentication details.",
    "zh-CN": "正在等待服务端返回安装与认证状态。",
  },
  "status.disabledHeadline": { en: "Disabled", "zh-CN": "已禁用" },
  "status.disabledDetail": {
    en: "This provider is installed but disabled for new sessions in AgentRouter.",
    "zh-CN": "该 Provider 已安装，但在 AgentRouter 中已禁用新会话使用。",
  },
  "status.notFoundHeadline": { en: "Not found", "zh-CN": "未找到" },
  "status.notFoundDetail": { en: "CLI not detected on PATH.", "zh-CN": "未在 PATH 中检测到 CLI。" },
  "status.notAuthenticatedWithLabel": {
    en: "Not authenticated · {label}",
    "zh-CN": "未认证 · {label}",
  },
  "status.notAuthenticated": { en: "Not authenticated", "zh-CN": "未认证" },
  "status.installedSignInUnchecked": {
    en: "Installed · Sign-in not checked",
    "zh-CN": "已安装 · 尚未检查登录状态",
  },
  "status.needsAttentionHeadline": { en: "Needs attention", "zh-CN": "需要注意" },
  "status.needsAttentionDetail": {
    en: "The provider is installed, but the server could not fully verify it.",
    "zh-CN": "该 Provider 已安装，但服务端无法完整验证其状态。",
  },
  "status.unavailableHeadline": { en: "Unavailable", "zh-CN": "不可用" },
  "status.unavailableDetail": {
    en: "The provider failed its startup checks.",
    "zh-CN": "该 Provider 未通过启动检查。",
  },
  "status.authenticatedWithLabel": {
    en: "Authenticated · {label}",
    "zh-CN": "已认证 · {label}",
  },
  "status.authenticated": { en: "Authenticated", "zh-CN": "已认证" },
  "status.available": { en: "Available", "zh-CN": "可用" },
  "compat.graceful": { en: "Limited support", "zh-CN": "部分支持" },
  "compat.unsupported": { en: "Unsupported version", "zh-CN": "不支持的版本" },
  "compat.broken": { en: "Known broken version", "zh-CN": "已知损坏版本" },
  "compat.useRecommendation": {
    en: "Use {recommendation} for full support.",
    "zh-CN": "建议使用 {recommendation} 以获得完整支持。",
  },
  "compat.updateForFullSupport": {
    en: "Update for full support.",
    "zh-CN": "请更新以获得完整支持。",
  },
  "advisory.updateAvailable": { en: "Update available", "zh-CN": "有可用更新" },
  "advisory.installVersion": {
    en: "Update available: install {version}.",
    "zh-CN": "有可用更新：请安装 {version}。",
  },
  "advisory.installLatest": {
    en: "Update available: install the latest provider version.",
    "zh-CN": "有可用更新：请安装最新的 Provider 版本。",
  },
  "wizard.step.provider": { en: "Provider", "zh-CN": "Provider" },
  "wizard.step.identity": { en: "Identity", "zh-CN": "身份标识" },
  "wizard.step.config": { en: "Config", "zh-CN": "配置" },
  "wizard.step.signIn": { en: "Sign in", "zh-CN": "登录认证" },
  "interval.decreaseAria": { en: "Decrease {label}", "zh-CN": "减少{label}" },
  "interval.increaseAria": { en: "Increase {label}", "zh-CN": "增加{label}" },
  "interval.inputAria": { en: "{label} in seconds", "zh-CN": "{label}（秒）" },
} as const satisfies MessageCatalog;

const PROVIDER_FIELD_TEXT_ZH: Readonly<Record<string, string>> = {
  "Binary path": "可执行文件路径",
  "Path to the Codex binary used by this instance.": "此实例使用的 Codex 可执行文件路径。",
  "CODEX_HOME path": "CODEX_HOME 目录",
  "Custom Codex home and config directory.": "自定义 Codex 主目录与配置目录。",
  "Shadow home path": "独立配置目录（Shadow Home）",
  "Account-specific Codex home. Keeps auth.json separate while sharing state from CODEX_HOME.":
    "按账号隔离的 Codex 主目录，单独保存 auth.json，同时共享 CODEX_HOME 中的通用状态。",
  "Launch arguments": "启动参数",
  "Additional CLI arguments passed to codex app-server on session start.":
    "会话启动时传递给 codex app-server 的附加 CLI 参数。",
  "When you return": "回到会话时",
  "Before the cache expires (beta)": "缓存过期前（Beta）",
  Never: "从不",
  "Use default": "使用默认设置",
  "Path to the Claude binary used by this instance.": "此实例使用的 Claude 可执行文件路径。",
  "CLAUDE_CONFIG_DIR path": "CLAUDE_CONFIG_DIR 目录",
  "Custom Claude home and config directory. Keeps .claude.json and .claude separate.":
    "自定义 Claude 主目录与配置目录，将 .claude.json 与 .claude 单独隔离。",
  "Additional CLI arguments passed on session start.": "会话启动时传递的附加 CLI 参数。",
  "e.g. --chrome": "例如 --chrome",
  "Auto-compact after": "自动压缩阈值",
  "Compact after 100,000 to 1,000,000 tokens. Leave empty to use Claude's default.":
    "在 100,000 至 1,000,000 Token 后自动压缩上下文；留空则使用 Claude 默认值。",
  "e.g. 300000": "例如 300000",
  "Compact idle threads": "空闲会话自动压缩",
  "When to compact an idle thread over 200,000 tokens: after you return, just before its prompt cache expires, or never. Overrides the default in Providers > Advanced.":
    "当空闲会话超过 200,000 Token 时的压缩时机：回到会话时、提示词缓存过期前或从不。将覆盖“Provider > 高级选项”中的默认设置。",
  "Google account": "Google 账号",
  "Gemini Enterprise": "Gemini Enterprise",
  "Gemini API key": "Gemini API Key",
  "Agent Platform (Vertex AI)": "Agent Platform (Vertex AI)",
  "Sign-in method": "登录方式",
  "Google accounts use your subscription; API keys and Agent Platform bill usage.":
    "Google 账号使用你的订阅额度；API Key 与 Agent Platform 按实际用量计费。",
  "API key": "API Key",
  "Gemini or Vertex AI express key. Stored separately on the host.":
    "Gemini 或 Vertex AI 快速密钥，将单独安全存储在宿主主机上。",
  Optional: "可选",
  "GCP project": "GCP 项目 ID",
  "Required for Gemini Enterprise. Agent Platform uses it when no API key is set.":
    "Gemini Enterprise 必填；未设置 API Key 时 Agent Platform 也会使用该项。",
  "GCP location": "GCP 区域",
  "Region for Gemini Enterprise or Agent Platform.":
    "Gemini Enterprise 或 Agent Platform 所在区域。",
  "Custom ACP executable. Leave empty to select automatically.":
    "自定义 ACP 可执行文件路径；留空则自动选择。",
  Automatic: "自动",
  "ACP source": "ACP 来源",
  "ACP Registry": "ACP 注册表",
  "Local command": "本地命令",
  "Registry agent ID": "注册表 Agent ID",
  "Agent identifier from the official ACP Registry, for example 'devin'.":
    "来自官方 ACP 注册表的 Agent 标识，例如 'devin'。",
  "Executable override": "可执行文件覆盖路径",
  "Executable on this environment. For registry agents, this overrides the distribution executable while keeping its arguments and environment.":
    "当前环境中的可执行文件路径。对于注册表 Agent，此项会覆盖分发包的可执行文件，同时保留原有参数与环境变量。",
  "Registry default": "注册表默认",
  "Authentication method": "认证方式",
  "Optional ACP authentication method ID. By default, the first agent-managed method is selected.":
    "可选的 ACP 认证方式 ID；默认选择首个由 Agent 托管的认证方式。",
  "Path to the fx binary. All fx instances on this machine share its fx login.":
    "fx 可执行文件路径。本机所有 fx 实例共享同一个 fx 登录状态。",
  "Path to the Grok CLI binary.": "Grok CLI 可执行文件路径。",
  "Path to the Kiro CLI binary.": "Kiro CLI 可执行文件路径。",
  "Path to the Muse Code binary on this environment. Sign in with muse login on that host.":
    "当前环境中的 Muse Code 可执行文件路径。请在宿主主机上通过 muse login 登录。",
  "Path to the OpenCode binary.": "OpenCode 可执行文件路径。",
  "Server URL": "服务端 URL",
  "Leave blank to let AgentRouter spawn the server when needed.":
    "留空则由 AgentRouter 在需要时自动启动服务端。",
  "Server password": "服务端密码",
  "Stored separately on the host.": "将单独安全存储在宿主主机上。",
  "Path to the Pi coding agent binary.": "Pi 编程 Agent 可执行文件路径。",
  "Additional CLI arguments passed to pi --mode rpc on session start.":
    "会话启动时传递给 pi --mode rpc 的附加 CLI 参数。",
  "ChatGPT Free Subscription": "ChatGPT 免费订阅",
  "ChatGPT Plus Subscription": "ChatGPT Plus 订阅",
  "ChatGPT Pro Subscription": "ChatGPT Pro 订阅",
  "ChatGPT Team Subscription": "ChatGPT Team 订阅",
  "ChatGPT Enterprise Subscription": "ChatGPT Enterprise 订阅",
  "Antigravity ACP runtime is not installed. Install it in this environment's provider settings or set a custom ACP executable path. The Antigravity app, IDE, and CLI are separate installations.":
    "尚未安装 Antigravity ACP 运行时。请在此环境的 Provider 设置中安装，或指定自定义 ACP 可执行文件路径（Antigravity 应用、IDE 与 CLI 为独立安装项）。",
};

export function translateProviderMetaText(text: string, locale: UiLocale = getUiLocale()): string {
  if (locale !== "zh-CN" || !text) return text;
  return PROVIDER_FIELD_TEXT_ZH[text] ?? text;
}
