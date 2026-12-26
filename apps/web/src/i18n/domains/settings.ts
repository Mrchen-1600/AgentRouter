import type { MessageCatalog } from "../types";

export const settingsMessages = {
  "section.diagnostics": { en: "Diagnostics", "zh-CN": "诊断" },
  "section.projects": { en: "Projects", "zh-CN": "项目" },
  "section.general": { en: "General", "zh-CN": "通用" },
  "section.appearance": { en: "Appearance", "zh-CN": "外观" },
  "section.chat": { en: "Chat", "zh-CN": "对话" },
  "section.diffs": { en: "Diffs & pull requests", "zh-CN": "Diff 与 PR" },
  "section.keybindings": { en: "Keybindings", "zh-CN": "快捷键" },
  "section.providers": { en: "Providers", "zh-CN": "Provider" },
  "section.threads": { en: "Threads", "zh-CN": "会话" },
  "section.browser": { en: "Browser", "zh-CN": "浏览器" },
  "section.devices": { en: "Devices", "zh-CN": "设备" },
  "section.scheduledTasks": { en: "Scheduled tasks", "zh-CN": "定时任务" },
  "section.sourceControl": { en: "Source control", "zh-CN": "源代码管理" },
  "section.worktrees": { en: "Worktrees", "zh-CN": "Worktree" },
  "section.connections": { en: "Environments", "zh-CN": "环境" },
  "section.access": { en: "Sharing & access", "zh-CN": "共享与访问" },
  "section.maintenance": { en: "Maintenance", "zh-CN": "维护" },
  "section.labs": { en: "Labs", "zh-CN": "实验室" },
  "section.about": { en: "About", "zh-CN": "关于" },
  "section.voice": { en: "Voice", "zh-CN": "语音" },
  "section.archived": { en: "Archive", "zh-CN": "归档" },

  "navGroup.agents": { en: "Agents", "zh-CN": "智能体" },
  "navGroup.code": { en: "Code", "zh-CN": "代码" },
  "navGroup.connections": { en: "Connections", "zh-CN": "连接" },

  "searchItem.interface-language": { en: "Interface language", "zh-CN": "界面语言" },
  "searchItem.storage-worktree-keep-when": {
    en: "Keep worktrees with local changes",
    "zh-CN": "保留含本地更改的 Worktree",
  },
  "searchItem.storage-delete-now": { en: "Delete now", "zh-CN": "立即清理" },
  "searchItem.storage-worktrees": { en: "Worktree cleanup", "zh-CN": "Worktree 清理" },
  "searchItem.storage-worktrees-location": { en: "Worktree location", "zh-CN": "Worktree 位置" },
  "searchItem.storage-artifacts": { en: "Artifacts and logs", "zh-CN": "产物与日志" },
  "searchItem.project-defaults": {
    en: "Project defaults and overrides",
    "zh-CN": "项目默认设置与覆盖",
  },
  "searchItem.project-overview": { en: "Project overview", "zh-CN": "项目概览" },
  "searchItem.default-model": { en: "Default model", "zh-CN": "默认模型" },
  "searchItem.fallback-model": { en: "Fallback model", "zh-CN": "备用模型" },
  "searchItem.default-permissions": { en: "Permissions", "zh-CN": "权限" },
  "searchItem.color-scheme": { en: "Color scheme", "zh-CN": "配色方案" },
  "searchItem.theme": { en: "Themes", "zh-CN": "主题" },
  "searchItem.setting-appearance-contrast": { en: "Contrast", "zh-CN": "对比度" },
  "searchItem.setting-glass-opacity": { en: "Glass opacity", "zh-CN": "毛玻璃不透明度" },
  "searchItem.diff-color-scheme": { en: "Diff colors", "zh-CN": "Diff 配色" },
  "searchItem.chat-width": { en: "Chat width", "zh-CN": "对话宽度" },
  "searchItem.thread-details-items": { en: "Thread details", "zh-CN": "会话详情" },
  "searchItem.effort-display": { en: "Effort display", "zh-CN": "推理强度显示" },
  "searchItem.math-rendering": { en: "Render math", "zh-CN": "渲染数学公式" },
  "searchItem.panel-animations": { en: "Panel animations", "zh-CN": "面板动画" },
  "searchItem.environment-identification": {
    en: "Environment identification",
    "zh-CN": "环境标识",
  },
  "searchItem.interface-font": { en: "Interface font", "zh-CN": "界面字体" },
  "searchItem.prompt-font": { en: "Prompt font", "zh-CN": "输入字体" },
  "searchItem.code-font": { en: "Code font", "zh-CN": "代码字体" },
  "searchItem.terminal-font": { en: "Terminal font", "zh-CN": "终端字体" },
  "searchItem.separate-fonts": { en: "Separate fonts", "zh-CN": "独立字体设置" },
  "searchItem.font-smoothing": { en: "Font smoothing", "zh-CN": "字体平滑" },
  "searchItem.word-wrap": { en: "Word wrap", "zh-CN": "自动换行" },
  "searchItem.composer-context": { en: "Composer context", "zh-CN": "输入框上下文栏" },
  "searchItem.project-grouping": { en: "Project grouping", "zh-CN": "项目分组" },
  "searchItem.project-order": { en: "Project order", "zh-CN": "项目排序" },
  "searchItem.snooze-options": { en: "Snooze options", "zh-CN": "延后选项" },
  "searchItem.snooze-limited-threads": {
    en: "Snooze until limits reset",
    "zh-CN": "配额重置前自动延后",
  },
  "searchItem.auto-resume-limited-threads": {
    en: "Resume after usage limits",
    "zh-CN": "配额恢复后自动继续",
  },
  "searchItem.working-shelf": { en: "Working section", "zh-CN": "进行中分组" },
  "searchItem.boring-sidebar": {
    en: "Boring sidebar (group by project)",
    "zh-CN": "经典侧边栏（按项目分组）",
  },
  "searchItem.boring-sidebar-multiline": { en: "Two-line folder rows", "zh-CN": "双行文件夹条目" },
  "searchItem.tool-call-visibility": { en: "Tool calls in chat", "zh-CN": "对话中的工具调用" },
  "searchItem.linked-environments-beta": { en: "Linked environments", "zh-CN": "关联环境" },
  "searchItem.prompt-suggestions-beta": { en: "Suggest next prompt", "zh-CN": "推荐下一条提示词" },
  "searchItem.simlock-hosts": {
    en: "Simlock device hosts (alpha)",
    "zh-CN": "Simlock 设备主机（Alpha）",
  },
  "searchItem.worktree-fast-checkout": {
    en: "Fast worktree checkout",
    "zh-CN": "快速 Worktree 检出",
  },
  "searchItem.voice-transcription-destination": { en: "Transcribe with", "zh-CN": "语音转写服务" },
  "searchItem.voice-microphone": { en: "Microphone", "zh-CN": "麦克风" },
  "searchItem.dictation-shortcut-mode": { en: "Dictation shortcut", "zh-CN": "听写快捷键" },
  "searchItem.speech-language": { en: "Transcription language", "zh-CN": "转写语言" },
  "searchItem.speech-dictionary": { en: "Dictionary", "zh-CN": "词典" },
  "searchItem.speech-project-dictionary": { en: "Project dictionary", "zh-CN": "项目词典" },
  "searchItem.speech-post-processing-model": { en: "Cleanup model", "zh-CN": "文本整理模型" },
  "searchItem.speech-correction-word": { en: "Correction cue", "zh-CN": "纠错提示词" },
  "searchItem.speech-silence-filtering": { en: "Silence filtering", "zh-CN": "静音过滤" },
  "searchItem.remove-filler-words": { en: "Remove filler words", "zh-CN": "去除语气词" },
  "searchItem.speech-post-processing": {
    en: "Clean up transcripts with a provider",
    "zh-CN": "使用 Provider 整理转写文本",
  },
  "searchItem.speech-models": { en: "Transcription models", "zh-CN": "转写模型" },
  "searchItem.speech-hardware": {
    en: "Transcription hardware and model unloading",
    "zh-CN": "转写硬件与模型卸载",
  },
  "searchItem.microphone-test": { en: "Test microphone", "zh-CN": "测试麦克风" },
  "searchItem.transcription-test": { en: "Test model", "zh-CN": "测试模型" },
  "searchItem.auto-settle-inactive-threads": {
    en: "Auto-settle inactive threads",
    "zh-CN": "自动沉淀不活跃会话",
  },
  "searchItem.compact-idle-threads": { en: "Compact idle threads", "zh-CN": "压缩空闲会话" },
  "searchItem.auto-settle-merged-threads": {
    en: "Auto-settle merged threads",
    "zh-CN": "自动沉淀已合并会话",
  },
  "searchItem.keep-threads-with-pull-requests": {
    en: "Keep threads with a PR",
    "zh-CN": "保留含 PR 的会话",
  },
  "searchItem.days-before-auto-settle": {
    en: "Days of inactivity before auto-settle",
    "zh-CN": "自动沉淀前的不活跃天数",
  },
  "searchItem.thread-notifications": { en: "Thread notifications", "zh-CN": "会话通知" },
  "searchItem.in-app-notifications": { en: "In-app notifications", "zh-CN": "应用内通知" },
  "searchItem.automation-hook-knowledge-auto-distill": {
    en: "Auto-capture project knowledge",
    "zh-CN": "自动沉淀项目知识",
  },
  "searchItem.automation-hook-knowledge-refresh-stale": {
    en: "Update linked docs on code edits",
    "zh-CN": "代码改动时自动更新旧知识",
  },
  "searchItem.automation-hook-task-graph-nudge": {
    en: "Remind task-graph nodes to submit",
    "zh-CN": "任务图忘交成果时自动提醒",
  },
  "searchItem.automation-hook-task-graph-readonly": {
    en: "Block edits from read-only roles",
    "zh-CN": "只读角色误改代码自动拦截",
  },
  "searchItem.automation-hook-custom-actions": {
    en: "Custom post-run commands",
    "zh-CN": "自定义触发动作",
  },
  "searchItem.time-format": { en: "Time format", "zh-CN": "时间格式" },
  "searchItem.response-streaming": { en: "Response streaming", "zh-CN": "响应流式输出" },
  "searchItem.hide-whitespace-changes": {
    en: "Hide whitespace changes",
    "zh-CN": "隐藏空白字符变更",
  },
  "searchItem.default-diff-file-state": {
    en: "Default diff file state",
    "zh-CN": "Diff 文件默认展开状态",
  },
  "searchItem.diff-layout": { en: "Diff layout", "zh-CN": "Diff 布局" },
  "searchItem.proactive-panels": {
    en: "Open pull requests and changes panels proactively",
    "zh-CN": "主动打开 PR 与变更面板",
  },
  "searchItem.skills-in-slash-menu": {
    en: "Show skills in slash menu",
    "zh-CN": "在斜杠菜单中显示技能",
  },
  "searchItem.composer-rich-text": { en: "Rich text composer", "zh-CN": "富文本输入框" },
  "searchItem.send-shortcut": { en: "Send shortcut", "zh-CN": "发送快捷键" },
  "searchItem.follow-up-behavior": { en: "Follow-up behavior", "zh-CN": "追问行为" },
  "searchItem.provider-update-checks": {
    en: "Provider update checks",
    "zh-CN": "Provider 更新检查",
  },
  "searchItem.continue-threads-after-server-update": {
    en: "Continue threads after restarts",
    "zh-CN": "重启后自动继续会话",
  },
  "searchItem.background-activity": { en: "Background activity", "zh-CN": "后台活动" },
  "searchItem.new-threads": { en: "New threads", "zh-CN": "新建会话" },
  "searchItem.worktree-submodules": { en: "Submodules", "zh-CN": "子模块" },
  "searchItem.start-from-origin": { en: "Start from remote", "zh-CN": "基于远程分支创建" },
  "searchItem.add-project-starts-in": { en: "Add project starts in", "zh-CN": "添加项目起始目录" },
  "searchItem.ghq-clone-layout": { en: "Clone into host folders", "zh-CN": "按托管域名目录克隆" },
  "searchItem.unpin-confirmation": { en: "Unpin confirmation", "zh-CN": "取消置顶确认" },
  "searchItem.archive-confirmation": { en: "Archive confirmation", "zh-CN": "归档确认" },
  "searchItem.delete-confirmation": { en: "Delete confirmation", "zh-CN": "删除确认" },
  "searchItem.quit-confirmation": { en: "Quit shortcut", "zh-CN": "退出快捷键" },
  "searchItem.text-generation-model": { en: "Text generation model", "zh-CN": "文本生成模型" },
  "searchItem.thread-title-instructions": {
    en: "Thread title instructions",
    "zh-CN": "会话标题生成说明",
  },
  "searchItem.app-version": { en: "Version", "zh-CN": "版本" },
  "searchItem.update-track": { en: "Update track", "zh-CN": "更新通道" },
  "searchItem.cli-command": { en: "agentrouter command", "zh-CN": "agentrouter 命令行工具" },
  "searchItem.mobile-app": { en: "Mobile app", "zh-CN": "移动客户端" },
  "searchItem.telemetry-export": { en: "OpenTelemetry export", "zh-CN": "OpenTelemetry 导出" },
  "searchItem.diagnostics": { en: "Diagnostics", "zh-CN": "诊断" },
  "searchItem.open-source-licenses": { en: "Open source licenses", "zh-CN": "开源许可" },
  "searchItem.keybindings": { en: "Keybindings", "zh-CN": "快捷键" },
  "searchItem.providers": { en: "Providers", "zh-CN": "Provider" },
  "searchItem.usage-providers": { en: "Usage providers", "zh-CN": "用量 Provider" },
  "searchItem.provider-health-check-interval": {
    en: "Health check interval",
    "zh-CN": "健康检查间隔",
  },
  "searchItem.agent-browser-access": { en: "Agent browser access", "zh-CN": "Agent 浏览器访问" },
  "searchItem.device-sources": { en: "Device sources", "zh-CN": "设备来源" },
  "searchItem.agent-device-access": {
    en: "Agents can use devices",
    "zh-CN": "允许 Agent 使用设备",
  },
  "searchItem.device-hub": { en: "Use devices", "zh-CN": "使用设备" },
  "searchItem.device-platform-support": { en: "Local simulators", "zh-CN": "本地模拟器" },
  "searchItem.browser-profiles": { en: "Browser profiles", "zh-CN": "浏览器配置文件" },
  "searchItem.browser-default-profile": {
    en: "Default browser profile",
    "zh-CN": "默认浏览器配置文件",
  },
  "searchItem.browser-default-viewport": {
    en: "Default browser viewport",
    "zh-CN": "默认浏览器视口",
  },
  "searchItem.browser-default-zoom": { en: "Default browser zoom", "zh-CN": "默认浏览器缩放" },
  "searchItem.browser-default-appearance": {
    en: "Default browser appearance",
    "zh-CN": "默认浏览器外观",
  },
  "searchItem.browser-recording-frame-rate": {
    en: "Browser recording frame rate",
    "zh-CN": "浏览器录制帧率",
  },
  "searchItem.browser-recording-key-presses": {
    en: "Show key presses in recordings",
    "zh-CN": "在录制中显示按键",
  },
  "searchItem.browser-recording-mouse-presses": {
    en: "Show mouse presses in recordings",
    "zh-CN": "在录制中显示鼠标点击",
  },
  "searchItem.browser-link-target": { en: "Open links in", "zh-CN": "链接打开方式" },
  "searchItem.browser-search-engine": { en: "Search engine", "zh-CN": "搜索引擎" },
  "searchItem.pull-request-links-open-in-app": {
    en: "Open pull requests in AgentRouter",
    "zh-CN": "在 AgentRouter 中打开 PR",
  },
  "searchItem.browser-auto-show-floating-preview": {
    en: "Auto-show floating preview",
    "zh-CN": "自动显示悬浮预览",
  },
  "searchItem.automatic-pull": { en: "Automatically pull", "zh-CN": "自动拉取" },
  "searchItem.remove-agent-credits-on-merge": {
    en: "Remove agent credits when merging",
    "zh-CN": "合并时移除 Agent 署名",
  },
  "searchItem.pull-request-merge-method": { en: "Default merge method", "zh-CN": "默认合并方式" },
  "searchItem.source-control": { en: "Source control", "zh-CN": "源代码管理" },
  "searchItem.git-fetch-interval": { en: "Git fetch interval", "zh-CN": "Git 拉取间隔" },
  "searchItem.worktree-branch-naming": {
    en: "Worktree branch naming",
    "zh-CN": "Worktree 分支命名",
  },
  "searchItem.source-control-writing-style": {
    en: "Source control writing style",
    "zh-CN": "源代码管理文案风格",
  },
  "searchItem.follow-change-request-templates": {
    en: "Follow change request templates",
    "zh-CN": "遵循变更请求模板",
  },
  "searchItem.source-control-writer-model": {
    en: "Source control writer model",
    "zh-CN": "源代码管理文案模型",
  },
  "searchItem.review-guides": { en: "Review guides (beta)", "zh-CN": "审查指南（Beta）" },
  "searchItem.review-guide-model": { en: "Review guide model", "zh-CN": "审查指南模型" },
  "searchItem.review-guide-instructions": {
    en: "Review guide instructions",
    "zh-CN": "审查指南说明",
  },
  "searchItem.project-actions": { en: "Actions", "zh-CN": "操作脚本" },
  "searchItem.environment-icon": { en: "Environment icon", "zh-CN": "环境图标" },
  "searchItem.local-environment": { en: "Local environment", "zh-CN": "本地环境" },
  "searchItem.network-access": { en: "Network access", "zh-CN": "网络访问" },
  "searchItem.tailscale-https": { en: "Tailscale HTTPS", "zh-CN": "Tailscale HTTPS" },
  "searchItem.wsl-backend": { en: "WSL backend", "zh-CN": "WSL 后端" },
  "searchItem.connections-environment": { en: "This machine", "zh-CN": "本机" },
  "searchItem.linked-environments": { en: "Linked environments", "zh-CN": "关联环境" },
  "searchItem.remote-environments": { en: "Environments", "zh-CN": "环境" },
  "searchItem.load-balancing": { en: "Load balancing", "zh-CN": "负载均衡" },
  "searchItem.pull-request-routing": { en: "Pull request sharing", "zh-CN": "PR 共享" },
  "searchItem.archive": { en: "Archived threads", "zh-CN": "已归档会话" },

  "shell.modalLabel": { en: "Settings", "zh-CN": "设置" },
  "shell.contentAreaLabel": { en: "Settings content", "zh-CN": "设置内容" },
  "shell.restoreDeviceDefaults": { en: "Restore device defaults", "zh-CN": "恢复设备默认设置" },
  "shell.scopeRequiresSupportingEnvChoose": {
    en: "{title} requires a supporting environment. Choose one to continue.",
    "zh-CN": "「{title}」需要支持该功能的环境。请选择一个环境以继续。",
  },
  "shell.scopeRequiresSupportingEnvConnect": {
    en: "{title} requires a supporting environment. Connect or update an environment to continue.",
    "zh-CN": "「{title}」需要支持该功能的环境。请连接或更新环境以继续。",
  },
  "shell.scopeUnavailableForTarget": {
    en: "{title} is not available for the selected target. Choose its owning scope to continue.",
    "zh-CN": "「{title}」在当前所选范围中不可用。请切换到其所属范围以继续。",
  },
  "shell.reconnectEnvironment": {
    en: "Reconnect {label} to change its settings.",
    "zh-CN": "请重新连接 {label} 以修改其设置。",
  },

  "sidebar.navAreaLabel": { en: "Settings sections", "zh-CN": "设置分区" },
  "sidebar.searchPlaceholder": { en: "Search", "zh-CN": "搜索" },
  "sidebar.searchAriaLabel": { en: "Search settings", "zh-CN": "搜索设置" },
  "sidebar.clearSearchAriaLabel": { en: "Clear settings search", "zh-CN": "清除设置搜索" },
  "sidebar.noSettingsFound": { en: "No settings found", "zh-CN": "未找到匹配的设置" },
  "sidebar.searchResultsAriaLabel": { en: "Settings search results", "zh-CN": "设置搜索结果" },

  "layout.policyTooltipAriaLabel": { en: "Background policy details", "zh-CN": "后台策略详情" },
  "layout.environmentFallback": { en: "environment", "zh-CN": "环境" },
  "layout.overrideFallback": { en: "override", "zh-CN": "覆盖项" },
  "layout.resetToInheritedTooltip": { en: "Reset to inherited value", "zh-CN": "恢复为继承值" },
  "layout.selectedEnvironmentFallback": { en: "the selected environment", "zh-CN": "所选环境" },
  "layout.primaryEnvironmentFallback": { en: "the primary environment", "zh-CN": "主环境" },
  "layout.lacksSettingsPermission": {
    en: "This connection lacks permission to change settings on {target}.",
    "zh-CN": "当前连接无权修改 {target} 上的设置。",
  },
  "layout.reconnectSelectedEnvironment": {
    en: "Reconnect the selected environment to change this setting.",
    "zh-CN": "请重新连接所选环境以修改此设置。",
  },
  "layout.primarySettingsUnavailable": {
    en: "This setting is saved on a server, and the hosted app is not anchored to one. Change it from the desktop app or from the server's own address.",
    "zh-CN": "此设置保存在服务端，而托管版应用未绑定服务端。请在桌面端或从服务端自身地址修改。",
  },
  "layout.environmentWideSetting": {
    en: "Environment-wide setting. Select an environment to change it.",
    "zh-CN": "此为环境级设置，请选择一个环境进行修改。",
  },
  "layout.inheritance.mixed": {
    en: "Mixed across selected environments",
    "zh-CN": "在所选环境间存在差异",
  },
  "layout.inheritance.overridden": { en: "Overridden for this project", "zh-CN": "已为此项目覆盖" },
  "layout.inheritance.agentrouterJson": {
    en: "Inherited from the repository's agentrouter.json",
    "zh-CN": "继承自仓库的 agentrouter.json",
  },
  "layout.inheritance.inheritedFrom": { en: "Inherited from {source}", "zh-CN": "继承自 {source}" },
  "layout.inheritance.environment": { en: "Set on the environment", "zh-CN": "已在环境中设置" },
  "layout.inheritance.default": { en: "Built-in default", "zh-CN": "内置默认" },
  "layout.resetToDefaultTooltip": { en: "Reset to default", "zh-CN": "恢复默认" },
  "layout.resetToDefaultAriaLabel": {
    en: "Reset {label} to default",
    "zh-CN": "将 {label} 恢复默认",
  },

  "general.section.language": { en: "Language", "zh-CN": "语言" },
  "general.interfaceLanguage.description": {
    en: "Choose the display language for AgentRouter. Changes take effect immediately.",
    "zh-CN": "选择 AgentRouter 的界面显示语言，切换后立即生效。",
  },
  "general.interfaceLanguage.ariaLabel": { en: "Interface language", "zh-CN": "界面语言" },
  "general.section.notifications": { en: "Notifications", "zh-CN": "通知" },
  "general.inAppNotifications.description": {
    en: "Show a toast when another thread finishes, fails, or needs input or approval while this app has focus.",
    "zh-CN": "当应用处于前台时，如其他会话完成、失败或需要输入与审批，显示应用内提示。",
  },
  "general.inAppNotifications.ariaLabel": { en: "In-app notifications", "zh-CN": "应用内通知" },
  "general.section.sidebar": { en: "Sidebar", "zh-CN": "侧边栏" },
  "general.projectGrouping.description": {
    en: "Combine matching repositories across environments.",
    "zh-CN": "合并不同环境中对应的同一仓库。",
  },
  "general.projectGrouping.resetLabel": { en: "project grouping", "zh-CN": "项目分组" },
  "general.projectGrouping.ariaLabel": { en: "Project grouping", "zh-CN": "项目分组" },
  "general.projectOrder.description": {
    en: "Order of projects in the sidebar project picker and command palette.",
    "zh-CN": "侧边栏项目选择器与命令面板中的项目排列顺序。",
  },
  "general.projectOrder.resetLabel": { en: "project order", "zh-CN": "项目排序" },
  "general.projectOrder.ariaLabel": { en: "Project order", "zh-CN": "项目排序" },
  "general.projectOrder.updated_at": { en: "Last user message", "zh-CN": "最近消息" },
  "general.projectOrder.created_at": { en: "Created at", "zh-CN": "创建时间" },
  "general.projectOrder.manual": { en: "Manual", "zh-CN": "手动排序" },
  "general.workingShelf.description": {
    en: "Fold working and monitoring threads into a Working section. They return to the top of the inbox when they need you. The boring sidebar in Labs has no Working section.",
    "zh-CN":
      "将运行中与监控中的会话折叠到“进行中”分组，需要你处理时会自动回到收件箱顶部。实验室中的经典侧边栏不包含此分组。",
  },
  "general.workingShelf.resetLabel": { en: "working section", "zh-CN": "进行中分组" },
  "general.workingShelf.ariaLabel": { en: "Working section", "zh-CN": "进行中分组" },
  "general.section.confirmations": { en: "Confirmations", "zh-CN": "操作确认" },
  "general.unpinConfirmation.description": {
    en: "Ask before unpinning a thread from the pinned section.",
    "zh-CN": "从置顶区域取消置顶会话前进行确认。",
  },
  "general.unpinConfirmation.resetLabel": { en: "unpin confirmation", "zh-CN": "取消置顶确认" },
  "general.unpinConfirmation.ariaLabel": {
    en: "Confirm thread unpinning",
    "zh-CN": "确认取消置顶会话",
  },
  "general.archiveConfirmation.description": {
    en: "Require a second click on the inline archive action before a thread is archived.",
    "zh-CN": "点击行内归档按钮时，需要再次点击确认才会归档会话。",
  },
  "general.archiveConfirmation.resetLabel": { en: "archive confirmation", "zh-CN": "归档确认" },
  "general.archiveConfirmation.ariaLabel": {
    en: "Confirm thread archiving",
    "zh-CN": "确认归档会话",
  },
  "general.deleteConfirmation.description": {
    en: "Ask before deleting a thread and its chat history.",
    "zh-CN": "删除会话及其对话记录前进行确认。",
  },
  "general.deleteConfirmation.resetLabel": { en: "delete confirmation", "zh-CN": "删除确认" },
  "general.deleteConfirmation.ariaLabel": {
    en: "Confirm thread deletion",
    "zh-CN": "确认删除会话",
  },
  "general.quitConfirmation.description": {
    en: "Hold mode also quits on two quick presses.",
    "zh-CN": "长按模式下也支持快速连按两次退出。",
  },
  "general.quitConfirmation.resetLabel": {
    en: "quit shortcut behavior",
    "zh-CN": "退出快捷键行为",
  },
  "general.quitConfirmation.ariaLabel": { en: "Quit shortcut behavior", "zh-CN": "退出快捷键行为" },
  "general.quitConfirmation.direct": { en: "Direct", "zh-CN": "直接退出" },
  "general.quitConfirmation.hold": { en: "Hold", "zh-CN": "长按退出" },
  "general.quitConfirmation.doubleClick": { en: "Double press", "zh-CN": "双击退出" },
  "general.section.display": { en: "Display", "zh-CN": "显示" },
  "general.timeFormat.description": {
    en: "System default follows your browser or OS clock preference.",
    "zh-CN": "系统默认将跟随浏览器或操作系统的时钟格式偏好。",
  },
  "general.timeFormat.resetLabel": { en: "time format", "zh-CN": "时间格式" },
  "general.timeFormat.ariaLabel": { en: "Timestamp format", "zh-CN": "时间格式" },
  "general.timeFormat.locale": { en: "System default", "zh-CN": "系统默认" },
  "general.timeFormat.12hour": { en: "12-hour", "zh-CN": "12 小时制" },
  "general.timeFormat.24hour": { en: "24-hour", "zh-CN": "24 小时制" },

  "chat.section.composer": { en: "Composer", "zh-CN": "输入框" },
  "chat.richText.description": {
    en: "Show formatted Markdown as you type.",
    "zh-CN": "输入时实时渲染 Markdown 格式。",
  },
  "chat.richText.resetLabel": { en: "rich text composer", "zh-CN": "富文本输入框" },
  "chat.richText.ariaLabel": { en: "Rich text composer", "zh-CN": "富文本输入框" },
  "chat.sendShortcut.description": {
    en: "Choose when Enter sends a prompt or inserts a new line",
    "zh-CN": "选择按 Enter 是发送消息还是换行。",
  },
  "chat.sendShortcut.resetLabel": { en: "send shortcut", "zh-CN": "发送快捷键" },
  "chat.sendShortcut.ariaLabel": { en: "Send shortcut", "zh-CN": "发送快捷键" },
  "chat.sendShortcut.enter": { en: "Enter", "zh-CN": "Enter" },
  "chat.sendShortcut.modEnterMultiline": {
    en: "{modifier} + Enter for multiline prompts",
    "zh-CN": "多行内容时使用 {modifier} + Enter",
  },
  "chat.sendShortcut.modEnter": {
    en: "{modifier} + Enter always",
    "zh-CN": "始终使用 {modifier} + Enter",
  },
  "chat.skillsInSlashMenu.description": {
    en: "Also include skills in the / command menu. Skills always appear when you type $.",
    "zh-CN": "在 / 命令菜单中也显示技能。输入 $ 时始终会显示技能。",
  },
  "chat.skillsInSlashMenu.resetLabel": { en: "skills in slash menu", "zh-CN": "斜杠菜单中的技能" },
  "chat.skillsInSlashMenu.ariaLabel": {
    en: "Show skills in slash menu",
    "zh-CN": "在斜杠菜单中显示技能",
  },
  "chat.section.followUps": { en: "Follow-ups", "zh-CN": "追问" },
  "chat.followUp.descriptionMultiline": {
    en: "Queue follow-ups while the agent runs or steer the current run. Press {modifier} + Enter for single-line prompts or {modifier} + Shift + Enter for multiline prompts to do the opposite for one message.",
    "zh-CN":
      "选择在 Agent 运行时将追问加入队列，还是直接引导当前运行。单行消息按 {modifier} + Enter、多行消息按 {modifier} + Shift + Enter 可单次切换为相反行为。",
  },
  "chat.followUp.descriptionStandard": {
    en: "Queue follow-ups while the agent runs or steer the current run. Press {shortcut} + Enter to do the opposite for one message.",
    "zh-CN":
      "选择在 Agent 运行时将追问加入队列，还是直接引导当前运行。按 {shortcut} + Enter 可单次切换为相反行为。",
  },
  "chat.followUp.resetLabel": { en: "follow-up behavior", "zh-CN": "追问行为" },
  "chat.followUp.ariaLabel": { en: "Follow-up behavior", "zh-CN": "追问行为" },
  "chat.followUp.queue": { en: "Queue", "zh-CN": "排队等待" },
  "chat.followUp.steer": { en: "Steer", "zh-CN": "实时引导" },
  "chat.section.activity": { en: "Activity", "zh-CN": "动态" },
  "chat.toolCalls.description": {
    en: "Hide the commands, edits, and searches agents run. Hide successful keeps failures. Zen shows only final answers. Approvals, questions, and errors always show.",
    "zh-CN":
      "隐藏 Agent 执行的命令、编辑与搜索记录。“隐藏成功项”仅保留失败记录，“专注模式”仅显示最终回复。审批、提问和错误始终可见。",
  },
  "chat.toolCalls.resetLabel": { en: "tool calls in chat", "zh-CN": "对话中的工具调用" },
  "chat.toolCalls.ariaLabel": { en: "Tool calls in chat", "zh-CN": "对话中的工具调用" },
  "chat.toolCalls.showAll": { en: "Show all", "zh-CN": "显示全部" },
  "chat.toolCalls.hideSuccessful": { en: "Hide successful", "zh-CN": "隐藏成功项" },
  "chat.toolCalls.hideAll": { en: "Hide all", "zh-CN": "全部隐藏" },
  "chat.toolCalls.zen": { en: "Zen", "zh-CN": "专注模式" },

  "diffs.section.diffs": { en: "Diffs", "zh-CN": "Diff" },
  "diffs.layout.description": {
    en: "Show diffs stacked or side by side. The toggle in the diff toolbar changes this too.",
    "zh-CN": "以堆叠或并排方式展示 Diff。Diff 工具栏中的切换按钮也会同步修改此项。",
  },
  "diffs.layout.resetLabel": { en: "diff layout", "zh-CN": "Diff 布局" },
  "diffs.layout.ariaLabel": { en: "Diff layout", "zh-CN": "Diff 布局" },
  "diffs.layout.stacked": { en: "Stacked", "zh-CN": "堆叠" },
  "diffs.layout.split": { en: "Split", "zh-CN": "并排" },
  "diffs.whitespace.description": {
    en: "Set whether the diff panel ignores whitespace-only edits by default.",
    "zh-CN": "设置 Diff 面板是否默认忽略仅含空白字符的修改。",
  },
  "diffs.whitespace.resetLabel": { en: "diff whitespace changes", "zh-CN": "Diff 空白字符变更" },
  "diffs.whitespace.ariaLabel": {
    en: "Hide whitespace changes by default",
    "zh-CN": "默认隐藏空白字符变更",
  },
  "diffs.fileState.description": {
    en: "Start with files expanded or collapsed when opening diffs or a pull request's Code tab.",
    "zh-CN": "打开 Diff 或 PR 的代码标签页时，默认展开或折叠文件列表。",
  },
  "diffs.fileState.resetLabel": { en: "default diff file state", "zh-CN": "Diff 文件默认展开状态" },
  "diffs.fileState.ariaLabel": { en: "Default diff file state", "zh-CN": "Diff 文件默认展开状态" },
  "diffs.fileState.expanded": { en: "Expanded", "zh-CN": "展开" },
  "diffs.fileState.collapsed": { en: "Collapsed", "zh-CN": "折叠" },
  "diffs.colors.description": {
    en: "Choose colors for additions and deletions, including change counts.",
    "zh-CN": "选择新增和删除行（含变更计数）的配色方案。",
  },
  "diffs.colors.resetLabel": { en: "diff colors", "zh-CN": "Diff 配色" },
  "diffs.colors.ariaLabel": { en: "Diff colors", "zh-CN": "Diff 配色" },
  "diffs.colors.redGreen": { en: "Red & green", "zh-CN": "红绿配色" },
  "diffs.colors.redGreenDefault": { en: "Red & green (default)", "zh-CN": "红绿配色（默认）" },
  "diffs.colors.blueOrange": { en: "Blue & orange", "zh-CN": "蓝橙配色" },
  "diffs.section.pullRequests": { en: "Pull requests", "zh-CN": "PR" },
  "diffs.proactivePanels.description": {
    en: "Open linked pull requests first. Otherwise, open Changes for edits to at least 3 files or 50 lines.",
    "zh-CN": "优先打开关联的 PR；否则当修改达到至少 3 个文件或 50 行时，自动打开变更面板。",
  },
  "diffs.proactivePanels.resetLabel": { en: "proactive panels", "zh-CN": "主动打开面板" },
  "diffs.proactivePanels.ariaLabel": {
    en: "Open pull requests and changes panels proactively",
    "zh-CN": "主动打开 PR 与变更面板",
  },

  "threads.compactIdle.description": {
    en: "When to compact an idle Claude thread over 200,000 tokens: after you return, just before its prompt cache expires, or never. Each Claude provider can override this.",
    "zh-CN":
      "设置超过 200,000 token 的空闲 Claude 会话何时自动压缩：返回时、提示词缓存过期前或从不。各 Claude Provider 可单独覆盖。",
  },
  "threads.compactIdle.resetLabel": { en: "compact idle threads", "zh-CN": "压缩空闲会话" },
  "threads.compactIdle.ariaLabel": { en: "Compact idle threads", "zh-CN": "压缩空闲会话" },
  "threads.compactIdle.onReturn": { en: "When you return", "zh-CN": "返回会话时" },
  "threads.compactIdle.beforeCacheExpires": {
    en: "Before the cache expires (beta)",
    "zh-CN": "缓存过期前（Beta）",
  },
  "threads.compactIdle.off": { en: "Never", "zh-CN": "从不" },
  "threads.mixed": { en: "Mixed", "zh-CN": "混合值" },
  "threads.section.newProjects": { en: "New projects", "zh-CN": "新建项目" },
  "threads.addProjectBaseDir.description": {
    en: 'Leave empty to use "~/" when the Add Project browser opens.',
    "zh-CN": "留空则在打开“添加项目”目录浏览器时默认定位到“~/”。",
  },
  "threads.addProjectBaseDir.resetLabel": {
    en: "add project base directory",
    "zh-CN": "添加项目起始目录",
  },
  "threads.addProjectBaseDir.ariaLabel": {
    en: "Add project base directory",
    "zh-CN": "添加项目起始目录",
  },
  "threads.ghqCloneLayout.description": {
    en: "Clones go to github.com/owner/repo under the folder above, like ghq.",
    "zh-CN": "参照 ghq 风格，将仓库克隆到上方目录下的 github.com/owner/repo 结构中。",
  },
  "threads.ghqCloneLayout.resetLabel": {
    en: "clone into host folders",
    "zh-CN": "按托管域名目录克隆",
  },
  "threads.ghqCloneLayout.ariaLabel": {
    en: "Clone into host folders",
    "zh-CN": "按托管域名目录克隆",
  },
  "threads.section.snooze": { en: "Snooze", "zh-CN": "延后" },
  "threads.section.usageLimits": { en: "Usage limits", "zh-CN": "用量配额" },
  "threads.autoResume.description": {
    en: "Automatically resume threads when their usage limits reset. You can cancel auto-resume in each thread.",
    "zh-CN": "用量配额重置后自动恢复会话。你也可以在各个会话中单独取消自动恢复。",
  },
  "threads.autoResume.ariaLabel": {
    en: "Resume after usage limits",
    "zh-CN": "配额恢复后自动继续",
  },
  "threads.snoozeLimited.description": {
    en: "Snooze threads until their usage limits reset. Enable auto-resume to continue the agent after the reset.",
    "zh-CN": "在用量配额重置前自动延后会话。开启自动恢复后，重置时将继续运行 Agent。",
  },
  "threads.snoozeLimited.ariaLabel": {
    en: "Snooze until limits reset",
    "zh-CN": "配额重置前自动延后",
  },
  "threads.section.autoSettle": { en: "Auto-settle", "zh-CN": "自动沉淀" },
  "threads.autoSettleMerged.description": {
    en: "Settle a thread when its pull request merges. Closed pull requests still settle automatically.",
    "zh-CN": "PR 合并时自动沉淀对应会话。已关闭的 PR 仍会自动沉淀。",
  },
  "threads.autoSettleMerged.resetLabel": { en: "auto-settle on merge", "zh-CN": "合并时自动沉淀" },
  "threads.autoSettleMerged.ariaLabel": {
    en: "Auto-settle merged threads",
    "zh-CN": "自动沉淀已合并会话",
  },
  "threads.autoSettleInactive.description": {
    en: "Sidebar threads with no activity for this long settle automatically.",
    "zh-CN": "侧边栏中超过此时长无动态的会话将自动沉淀。",
  },
  "threads.autoSettleInactive.resetLabel": { en: "auto-settle", "zh-CN": "自动沉淀" },
  "threads.autoSettleInactive.ariaLabel": {
    en: "Auto-settle inactive threads",
    "zh-CN": "自动沉淀不活跃会话",
  },
  "threads.autoSettleDays.description": {
    en: "Any new activity un-settles a thread automatically.",
    "zh-CN": "出现任何新动态时，会话会自动取消沉淀。",
  },
  "threads.autoSettleDays.ariaLabel": {
    en: "Days of inactivity before auto-settle",
    "zh-CN": "自动沉淀前的不活跃天数",
  },
  "threads.keepPrThreads.title": { en: "Keep threads with a PR", "zh-CN": "保留含 PR 的会话" },
  "threads.keepPrThreads.description": {
    en: "Inactivity does not settle threads with a pull request. Merge and close still do.",
    "zh-CN": "不活跃不会导致含 PR 的会话沉淀，但 PR 合并或关闭后仍会自动沉淀。",
  },
  "threads.section.textGeneration": { en: "Text generation", "zh-CN": "文本生成" },
  "threads.textGenModel.description": {
    en: "Used for thread titles and other generated text on connected devices with this provider. Source control can override it.",
    "zh-CN": "用于在已连接设备上生成会话标题和其他辅助文本。源代码管理设置可单独覆盖。",
  },
  "threads.textGenModel.resetLabel": { en: "text generation model", "zh-CN": "文本生成模型" },
  "threads.textGenModel.connectEnv": {
    en: "Connect an environment to choose its text generation model.",
    "zh-CN": "请先连接一个环境以选择其文本生成模型。",
  },
  "threads.textGenModel.noneAvailable": {
    en: "No text generation providers available.",
    "zh-CN": "暂无可用的文本生成 Provider。",
  },
  "threads.textGenModel.notSavedTitle": {
    en: "Text generation model not saved",
    "zh-CN": "文本生成模型未保存",
  },
  "threads.responseStreaming.mixedDescription": {
    en: "The selected targets use different streaming modes.",
    "zh-CN": "所选目标使用了不同的流式输出模式。",
  },
  "threads.responseStreaming.resetLabel": { en: "response streaming", "zh-CN": "响应流式输出" },
  "threads.responseStreaming.ariaLabel": { en: "Response streaming", "zh-CN": "响应流式输出" },
  "threads.responseStreaming.turn.label": {
    en: "Wait for the full response",
    "zh-CN": "等待完整响应",
  },
  "threads.responseStreaming.turn.description": {
    en: "Text appears once the agent finishes its turn.",
    "zh-CN": "在 Agent 完成本轮回复后一次性显示全部内容。",
  },
  "threads.responseStreaming.paragraph.label": {
    en: "Show finished paragraphs",
    "zh-CN": "按已完成段落显示",
  },
  "threads.responseStreaming.paragraph.description": {
    en: "Each paragraph or code block appears as soon as it is complete.",
    "zh-CN": "每当一个段落或代码块生成完毕时立即显示。",
  },

  "maintenance.section.updates": { en: "Updates", "zh-CN": "更新" },
  "maintenance.providerUpdateChecks.description": {
    en: "Check installed provider CLIs for newer available versions and fetch model catalog updates. When off, new models may not appear.",
    "zh-CN":
      "检查已安装的 Provider CLI 是否有新版本，并拉取最新模型目录。关闭后可能无法看到新模型。",
  },
  "maintenance.providerUpdateChecks.resetLabel": {
    en: "provider update checks",
    "zh-CN": "Provider 更新检查",
  },
  "maintenance.providerUpdateChecks.ariaLabel": {
    en: "Check provider versions",
    "zh-CN": "检查 Provider 版本",
  },
  "maintenance.continueAfterRestart.description": {
    en: "Automatically resume interrupted threads after an update, crash, or machine restart on the selected environments.",
    "zh-CN": "在所选环境完成更新、崩溃恢复或设备重启后，自动继续此前中断的会话。",
  },
  "maintenance.continueAfterRestart.unsupportedStatus": {
    en: "All selected connected environments must support restart continuation.",
    "zh-CN": "所有已连接的所选环境均需支持重启续跑功能。",
  },
  "maintenance.continueAfterRestart.resetLabel": {
    en: "continue threads after restarts",
    "zh-CN": "重启后自动继续会话",
  },
  "maintenance.continueAfterRestart.ariaLabel": {
    en: "Continue threads after restarts",
    "zh-CN": "重启后自动继续会话",
  },
  "maintenance.section.background": { en: "Background activity", "zh-CN": "后台活动" },
  "maintenance.section.diagnostics": { en: "Diagnostics", "zh-CN": "诊断" },
  "maintenance.diagnostics.descriptionSingle": {
    en: "Inspect processes, resource use, and logs on this environment.",
    "zh-CN": "查看此环境的进程、资源占用与运行日志。",
  },
  "maintenance.diagnostics.descriptionMulti": {
    en: "Inspect processes, resource use, and logs on one environment at a time.",
    "zh-CN": "一次查看单个环境的进程、资源占用与运行日志。",
  },
  "maintenance.diagnostics.viewButton": { en: "View diagnostics", "zh-CN": "查看诊断信息" },

  "about.section.app": { en: "App", "zh-CN": "应用" },
  "about.version.currentDescription": {
    en: "Current version of the application.",
    "zh-CN": "当前应用版本。",
  },
  "about.version.updateAvailable": { en: "Update available.", "zh-CN": "有可用更新。" },
  "about.version.action.download": { en: "Download", "zh-CN": "下载" },
  "about.version.action.install": { en: "Install", "zh-CN": "安装" },
  "about.version.status.checking": { en: "Checking…", "zh-CN": "检查中…" },
  "about.version.status.downloading": { en: "Downloading…", "zh-CN": "下载中…" },
  "about.version.status.upToDate": { en: "Up to Date", "zh-CN": "已是最新" },
  "about.version.action.checkForUpdates": { en: "Check for Updates", "zh-CN": "检查更新" },
  "about.version.downloadErrorTitle": { en: "Could not download update", "zh-CN": "无法下载更新" },
  "about.version.downloadErrorFallback": { en: "Download failed.", "zh-CN": "下载失败。" },
  "about.version.confirmErrorTitle": { en: "Could not confirm update", "zh-CN": "无法确认更新" },
  "about.version.confirmErrorFallback": {
    en: "Update confirmation failed.",
    "zh-CN": "更新确认失败。",
  },
  "about.version.installErrorTitle": { en: "Could not install update", "zh-CN": "无法安装更新" },
  "about.version.installErrorFallback": { en: "Install failed.", "zh-CN": "安装失败。" },
  "about.version.checkErrorTitle": { en: "Could not check for updates", "zh-CN": "无法检查更新" },
  "about.version.checkErrorFallback": { en: "Update check failed.", "zh-CN": "检查更新失败。" },
  "about.version.autoUpdatesUnavailable": {
    en: "Automatic updates are not available in this build.",
    "zh-CN": "当前构建不支持自动更新。",
  },
  "about.updateTrack.nightlyDeniedOnNightly": {
    en: "{prefix} Nightly builds are not available; switch to Stable to keep getting updates.",
    "zh-CN": "{prefix} Nightly 版本不可用；请切换至稳定版以继续接收更新。",
  },
  "about.updateTrack.nightlyDenied": {
    en: "{prefix} Nightly builds are not available.",
    "zh-CN": "{prefix} Nightly 版本不可用。",
  },
  "about.updateTrack.unswitchedSingle": {
    en: "1 machine still runs {channel}.",
    "zh-CN": "仍有 1 台设备运行 {channel}。",
  },
  "about.updateTrack.unswitchedPlural": {
    en: "{count} machines still run {channel}.",
    "zh-CN": "仍有 {count} 台设备运行 {channel}。",
  },
  "about.updateTrack.review": { en: "Review", "zh-CN": "查看" },
  "about.updateTrack.descriptionDesktop": {
    en: "Switches this app and every connected machine whose database the target release supports.",
    "zh-CN": "切换当前应用及所有数据库受目标版本支持的已连接设备。",
  },
  "about.updateTrack.descriptionHosted": {
    en: "Switches the hosted app release channel.",
    "zh-CN": "切换托管版应用的发布通道。",
  },
  "about.updateTrack.ariaLabel": { en: "Update track", "zh-CN": "更新通道" },
  "about.updateTrack.stable": { en: "Stable", "zh-CN": "稳定版" },
  "about.updateTrack.latest": { en: "Latest", "zh-CN": "正式版" },
  "about.updateTrack.nightly": { en: "Nightly", "zh-CN": "每夜构建版" },
  "about.section.legal": { en: "Legal", "zh-CN": "法律信息" },
  "about.licenses.description": {
    en: "Notices for dependencies, assets, and optional tools used by AgentRouter.",
    "zh-CN": "AgentRouter 所使用的依赖项、素材及可选工具的许可声明。",
  },
  "about.licenses.viewLicenses": { en: "View licenses", "zh-CN": "查看许可" },

  "restore.confirmTitle": { en: "Restore default settings?", "zh-CN": "恢复默认设置？" },
  "restore.confirmBody": {
    en: "This will reset: {items}.",
    "zh-CN": "以下设置将被重置：{items}。",
  },
  "restore.themeErrorTitle": {
    en: "Couldn’t restore theme settings",
    "zh-CN": "无法恢复主题设置",
  },
  "restore.themeErrorDescription": { en: "Try again.", "zh-CN": "请重试。" },
  "restore.label.theme": { en: "Theme", "zh-CN": "主题" },
  "restore.label.followSystem": { en: "Follow system", "zh-CN": "跟随系统" },
  "restore.label.themeMix": { en: "Theme mix", "zh-CN": "混合主题" },
  "restore.label.projectGrouping": { en: "Project Grouping", "zh-CN": "项目分组" },
  "restore.label.diffWhitespace": { en: "Diff whitespace changes", "zh-CN": "Diff 空白字符变更" },
  "restore.label.newThreadMode": { en: "New thread mode", "zh-CN": "新建会话模式" },
  "restore.label.newWorktreesStartFromOrigin": {
    en: "New worktrees start from remote",
    "zh-CN": "新 Worktree 基于远程分支创建",
  },
  "restore.label.addProjectBaseDirectory": {
    en: "Add project base directory",
    "zh-CN": "添加项目起始目录",
  },

  "appearance.section.colorsAndThemes": { en: "Colors & themes", "zh-CN": "配色与主题" },
  "appearance.section.interface": { en: "Interface", "zh-CN": "界面" },
  "appearance.contrast.description": {
    en: "Adjust the contrast of colors and borders across the interface.",
    "zh-CN": "调整界面配色与边框的对比度。",
  },
  "appearance.contrast.resetLabel": { en: "contrast", "zh-CN": "对比度" },
  "appearance.contrast.ariaLabel": { en: "Contrast", "zh-CN": "对比度" },
  "appearance.glassOpacity.description": {
    en: "Higher values make menus, dialogs, and the composer more solid.",
    "zh-CN": "数值越高，菜单、弹窗与输入框越不透明。",
  },
  "appearance.glassOpacity.resetLabel": { en: "glass opacity", "zh-CN": "毛玻璃不透明度" },
  "appearance.glassOpacity.ariaLabel": { en: "Glass opacity", "zh-CN": "毛玻璃不透明度" },
  "appearance.chatWidth.description": {
    en: "Set how wide messages and the composer can grow on large screens.",
    "zh-CN": "设置在大屏幕上消息区和输入框的最大宽度。",
  },
  "appearance.chatWidth.resetLabel": { en: "chat width", "zh-CN": "对话宽度" },
  "appearance.chatWidth.ariaLabel": { en: "Chat width", "zh-CN": "对话宽度" },
  "appearance.chatWidth.comfortable": { en: "Comfortable", "zh-CN": "舒适" },
  "appearance.chatWidth.comfortableDefault": {
    en: "Comfortable (default)",
    "zh-CN": "舒适（默认）",
  },
  "appearance.chatWidth.wide": { en: "Wide", "zh-CN": "宽屏" },
  "appearance.chatWidth.full": { en: "Full", "zh-CN": "全宽" },
  "appearance.effortDisplay.description": {
    en: "Show reasoning effort in the composer as its name, such as High, or as bars.",
    "zh-CN": "在输入框中以文字（如“高”）或柱状格样式显示推理强度。",
  },
  "appearance.effortDisplay.resetLabel": { en: "effort display", "zh-CN": "推理强度显示" },
  "appearance.effortDisplay.ariaLabel": { en: "Effort display", "zh-CN": "推理强度显示" },
  "appearance.effortDisplay.label": { en: "Word", "zh-CN": "文字" },
  "appearance.effortDisplay.labelDefault": { en: "Word (default)", "zh-CN": "文字（默认）" },
  "appearance.effortDisplay.bars": { en: "Bars", "zh-CN": "柱状格" },
  "appearance.mathRendering.description": {
    en: "Typeset LaTeX math, such as $x^2$ or \\[x^2\\], in messages and Markdown previews. The composer keeps TeX source editable.",
    "zh-CN":
      "在消息与 Markdown 预览中排版渲染 LaTeX 数学公式（如 $x^2$ 或 \\[x^2\\]）。输入框内仍保持 TeX 源码可编辑。",
  },
  "appearance.mathRendering.resetLabel": { en: "math rendering", "zh-CN": "数学公式渲染" },
  "appearance.mathRendering.ariaLabel": { en: "Render math", "zh-CN": "渲染数学公式" },
  "appearance.panelAnimations.description": {
    en: "Set how fast panels open and close.",
    "zh-CN": "设置面板展开与收起的动画时长。",
  },
  "appearance.panelAnimations.resetLabel": { en: "panel animations", "zh-CN": "面板动画" },
  "appearance.panelAnimations.ariaLabel": {
    en: "Panel animation duration",
    "zh-CN": "面板动画时长",
  },
  "appearance.envId.artwork": { en: "Artwork", "zh-CN": "视觉图案" },
  "appearance.envId.nightlyArtwork": { en: "Nightly artwork", "zh-CN": "Nightly 视觉图案" },
  "appearance.envId.devArtwork": { en: "Dev artwork", "zh-CN": "Dev 视觉图案" },
  "appearance.envId.pill": { en: "Version pill", "zh-CN": "版本徽标" },
  "appearance.envId.none": { en: "None", "zh-CN": "无" },
  "appearance.envId.descriptionHiddenStage": {
    en: "Only built-in themes show artwork, so this theme shows the version pill.",
    "zh-CN": "仅内置主题支持显示视觉图案，当前主题将显示版本徽标。",
  },
  "appearance.envId.descriptionHidden": {
    en: "Only built-in themes show artwork.",
    "zh-CN": "仅内置主题支持显示视觉图案。",
  },
  "appearance.envId.descriptionStage": {
    en: "Choose how Dev and Nightly environments are identified.",
    "zh-CN": "选择 Dev 与 Nightly 环境的标识样式。",
  },
  "appearance.envId.descriptionDefault": {
    en: "Show Dev or Nightly artwork in the sidebar header.",
    "zh-CN": "在侧边栏顶部显示 Dev 或 Nightly 视觉图案。",
  },
  "appearance.envId.resetLabel": { en: "environment identification", "zh-CN": "环境标识" },
  "appearance.envId.ariaLabel": { en: "Environment identification", "zh-CN": "环境标识" },
  "appearance.composerContext.description": {
    en: "Keep branch and worktree controls below the composer after a thread starts.",
    "zh-CN": "会话开始后，仍在输入框下方保留分支与 Worktree 控制栏。",
  },
  "appearance.composerContext.resetLabel": { en: "composer context", "zh-CN": "输入框上下文栏" },
  "appearance.composerContext.ariaLabel": {
    en: "Keep composer context visible in active threads",
    "zh-CN": "在活跃会话中保持显示输入框上下文栏",
  },

  "providers.confirmRemovalBody": {
    en: "{question}\nIts saved settings, including any custom binary path, will be removed.{consequence}",
    "zh-CN": "{question}\n其已保存的设置（包含自定义可执行文件路径）将被移除。{consequence}",
  },
  "providers.confirmDeleteQuestion": {
    en: "Remove the {name} provider instance?",
    "zh-CN": "确定要移除 {name} Provider 实例吗？",
  },
  "providers.confirmHideBuiltInConsequence": {
    en: " You can add it back anytime from “Add provider”.",
    "zh-CN": "之后可随时通过“添加 Provider”重新添加回来。",
  },
  "providers.confirmResetQuestion": {
    en: "Reset the {name} provider to its defaults?",
    "zh-CN": "确定要将 {name} Provider 恢复为默认设置吗？",
  },
  "providers.confirmResetTurnsOff": {
    en: " It will also be turned off.",
    "zh-CN": "同时也会将其关闭。",
  },
  "providers.lastCheckedUnavailable": { en: "Checked unavailable", "zh-CN": "检查时间不可用" },
  "providers.lastCheckedPrefix": { en: "Checked", "zh-CN": "已检查" },
  "providers.envDetail.primary": { en: "Primary device", "zh-CN": "主设备" },
  "providers.envDetail.local": { en: "Local device", "zh-CN": "本地设备" },
  "providers.envDetail.remote": { en: "Remote device", "zh-CN": "远程设备" },
  "providers.unavailable.loadingTitle": {
    en: "Loading provider settings",
    "zh-CN": "正在加载 Provider 设置",
  },
  "providers.unavailable.errorTitle": {
    en: "Could not connect to this device",
    "zh-CN": "无法连接到此设备",
  },
  "providers.unavailable.defaultTitle": {
    en: "Provider settings are unavailable",
    "zh-CN": "Provider 设置暂不可用",
  },
  "providers.unavailable.checkingPermissions": {
    en: "Checking what this session is allowed to change.",
    "zh-CN": "正在检查当前会话的修改权限。",
  },
  "providers.unavailable.waitingConfig": {
    en: "Waiting for {label}'s configuration.",
    "zh-CN": "正在等待 {label} 的配置。",
  },
  "providers.devicesAriaLabel": { en: "Devices", "zh-CN": "设备" },
  "providers.deviceUnavailableTitle": { en: "Device unavailable", "zh-CN": "设备不可用" },
  "providers.deviceUnavailableDescription": {
    en: "Reconnect this device to set up its provider, or select another device.",
    "zh-CN": "请重新连接此设备以配置其 Provider，或选择其他设备。",
  },
  "providers.noDevicesTitle": { en: "No connected devices", "zh-CN": "暂无已连接设备" },
  "providers.loadingDevicesTitle": { en: "Loading devices", "zh-CN": "正在加载设备" },
  "providers.noDevicesDescription": {
    en: "Connect an execution environment before configuring providers.",
    "zh-CN": "请先连接一个执行环境，再配置 Provider。",
  },
  "providers.loadingDevicesDescription": {
    en: "Reading connected execution environments.",
    "zh-CN": "正在读取已连接的执行环境。",
  },
  "providers.authExpiredTitle": {
    en: "Authentication request expired",
    "zh-CN": "身份认证请求已过期",
  },
  "providers.authExpiredDescription": {
    en: "Refresh the provider and start the authentication flow again.",
    "zh-CN": "请刷新 Provider 并重新发起认证流程。",
  },
  "providers.authContinueErrorTitle": {
    en: "Could not continue authentication",
    "zh-CN": "无法继续身份认证",
  },
  "providers.authContinueErrorFallback": {
    en: "The authentication request expired.",
    "zh-CN": "身份认证请求已过期。",
  },
  "providers.updateErrorTitle": {
    en: "Could not update {name}",
    "zh-CN": "无法更新 {name}",
  },
  "providers.updateErrorFallback": {
    en: "The provider update command could not be started.",
    "zh-CN": "无法启动 Provider 更新命令。",
  },
  "providers.instanceUpdateErrorTitle": {
    en: "Could not update provider instance",
    "zh-CN": "无法更新 Provider 实例",
  },
  "providers.settingsUpdateFailed": {
    en: "The settings update failed.",
    "zh-CN": "设置更新失败。",
  },
  "providers.instanceDeleteErrorTitle": {
    en: "Could not delete provider instance",
    "zh-CN": "无法删除 Provider 实例",
  },
  "providers.managedFilesRemainTitle": {
    en: "Provider deleted, but managed files remain",
    "zh-CN": "Provider 已删除，但托管文件仍有残留",
  },
  "providers.managedFilesRemainFallback": {
    en: "Managed binary cleanup failed.",
    "zh-CN": "托管可执行文件清理失败。",
  },
  "providers.instanceResetErrorTitle": {
    en: "Could not reset provider instance",
    "zh-CN": "无法重置 Provider 实例",
  },
  "providers.addProvider": { en: "Add provider", "zh-CN": "添加 Provider" },
  "providers.refreshStatus": { en: "Refresh provider status", "zh-CN": "刷新 Provider 状态" },
  "providers.refreshing": { en: "Refreshing providers", "zh-CN": "正在刷新 Provider" },
  "providers.limitedPermissionsTitle": { en: "Limited permissions", "zh-CN": "权限受限" },
  "providers.limitedPermissionsDescription": {
    en: "This session can view {label}'s providers but can't change their settings.",
    "zh-CN": "当前会话仅可查看 {label} 的 Provider，无法修改其设置。",
  },
  "providers.instanceMissing": {
    en: "This provider instance is no longer available on this device.",
    "zh-CN": "此设备上已不存在该 Provider 实例。",
  },
  "providers.noProvidersConfigured": {
    en: "No providers configured.",
    "zh-CN": "尚未配置任何 Provider。",
  },
  "providers.section.advanced": { en: "Advanced", "zh-CN": "高级" },
  "providers.healthCheckInterval.tooltip": {
    en: "This interval is configured here, then the shared Background activity policy decides whether provider probes may run when the timer fires. Custom intervals appear as Advanced in Maintenance settings.",
    "zh-CN":
      "在此配置检测间隔，定时器触发时由全局“后台活动”策略决定是否执行探测。自定义间隔将在“维护”设置中显示为高级模式。",
  },
  "providers.healthCheckInterval.description": {
    en: "Refresh provider status, versions, and models in the background. Set to 0 to disable.",
    "zh-CN": "在后台刷新 Provider 状态、版本与模型列表。设为 0 可禁用。",
  },
  "providers.healthCheckInterval.resetLabel": {
    en: "provider health check interval",
    "zh-CN": "Provider 健康检查间隔",
  },
  "providers.healthCheckInterval.unitSeconds": { en: "seconds", "zh-CN": "秒" },
  "providers.cursorAccountTitle": { en: "Cursor account", "zh-CN": "Cursor 账号" },
  "providers.cursorAccountDescription": {
    en: "Using CURSOR_API_KEY. Remove it from this provider's environment to use browser sign-in.",
    "zh-CN":
      "当前正在使用 CURSOR_API_KEY。如需使用浏览器登录，请先从该 Provider 的环境变量中将其移除。",
  },
  "providers.resetProviderSettingsLabel": {
    en: "{name} provider settings",
    "zh-CN": "{name} Provider 设置",
  },

  "providerCard.email.toggleAriaLabel": {
    en: "Toggle account email visibility",
    "zh-CN": "切换账号邮箱可见性",
  },
  "providerCard.email.revealTooltip": { en: "Click to reveal email", "zh-CN": "点击显示邮箱" },
  "providerCard.email.hideTooltip": { en: "Click to hide email", "zh-CN": "点击隐藏邮箱" },
  "providerCard.envField.clearAriaLabel": { en: "Clear {label}", "zh-CN": "清除 {label}" },
  "providerCard.env.title": { en: "Variables", "zh-CN": "环境变量" },
  "providerCard.env.description": {
    en: "API keys, base URLs, and other per-instance CLI settings.",
    "zh-CN": "用于配置此实例专用的 API Key、Base URL 及其他 CLI 参数。",
  },
  "providerCard.env.addButton": { en: "Add variable", "zh-CN": "添加变量" },
  "providerCard.env.nameAriaLabel": {
    en: "Environment variable name {index}",
    "zh-CN": "环境变量名称 {index}",
  },
  "providerCard.env.removeAriaLabel": {
    en: "Remove environment variable {target}",
    "zh-CN": "移除环境变量 {target}",
  },
  "providerCard.env.sensitiveAriaLabel": {
    en: "Mark environment variable {target} as sensitive",
    "zh-CN": "将环境变量 {target} 标记为敏感值",
  },
  "providerCard.env.sensitiveTooltip": {
    en: "Sensitive, stored separately",
    "zh-CN": "敏感值，单独加密存储",
  },
  "providerCard.env.plainTextTooltip": { en: "Plain text", "zh-CN": "明文" },
  "providerCard.env.valuePlaceholder": { en: "value", "zh-CN": "变量值" },
  "providerCard.env.valueAriaLabel": {
    en: "Environment variable value {index}",
    "zh-CN": "环境变量值 {index}",
  },
  "providerCard.env.sensitiveNote": {
    en: "Sensitive values are stored separately and never returned to the app.",
    "zh-CN": "敏感值会单独存储，且绝不会回传给客户端。",
  },
  "providerCard.env.redactedNote": {
    en: " Enter a new value to rename a saved one or make it plain text.",
    "zh-CN": "如需重命名已保存的敏感变量或将其转为明文，请重新输入新值。",
  },
  "providerCard.projectOverride.project": { en: "Project", "zh-CN": "项目" },
  "providerCard.projectOverride.device": { en: "Device", "zh-CN": "设备" },
  "providerCard.projectOverride.ariaLabel": {
    en: "Overridden for this project. Show where this value comes from",
    "zh-CN": "已为此项目覆盖。查看该值的来源",
  },
  "providerCard.projectOverride.tooltip": {
    en: "Overridden for this project",
    "zh-CN": "已为此项目覆盖",
  },
  "providerCard.projectOverride.on": { en: "On", "zh-CN": "开启" },
  "providerCard.projectOverride.off": { en: "Off", "zh-CN": "关闭" },
  "providerCard.status.disabled": { en: "Disabled", "zh-CN": "已禁用" },
  "providerCard.status.startingUpdate": { en: "Starting update", "zh-CN": "正在开始更新" },
  "providerCard.status.incompatible": { en: "Incompatible", "zh-CN": "不兼容" },
  "providerCard.status.unsupported": { en: "Unsupported", "zh-CN": "不受支持" },
  "providerCard.status.limitedSupport": { en: "Limited support", "zh-CN": "支持受限" },
  "providerCard.status.authenticatedAs": { en: "Authenticated as", "zh-CN": "已登录账号" },
  "providerCard.copyUpdate.successTitle": {
    en: "{providerName} update command copied",
    "zh-CN": "已复制 {providerName} 更新命令",
  },
  "providerCard.copyUpdate.successDescription": {
    en: "Run it in a terminal when you are ready to update.",
    "zh-CN": "准备好更新时，在终端中运行该命令即可。",
  },
  "providerCard.copyUpdate.errorTitle": {
    en: "Could not copy {providerName} update command",
    "zh-CN": "无法复制 {providerName} 更新命令",
  },
  "providerCard.version.updating": { en: "Updating", "zh-CN": "更新中" },
  "providerCard.version.viewDetailsAriaLabel": {
    en: "{label}, view details",
    "zh-CN": "{label}，查看详情",
  },
  "providerCard.version.installTarget": { en: "Install {version}", "zh-CN": "安装 {version}" },
  "providerCard.version.updateNow": { en: "Update now", "zh-CN": "立即更新" },
  "providerCard.version.manualDivider": {
    en: "or, update manually using",
    "zh-CN": "或使用以下命令手动更新",
  },
  "providerCard.version.copyCommandAriaLabel": {
    en: "Copy update command",
    "zh-CN": "复制更新命令",
  },
  "providerCard.version.copyCommandTooltip": { en: "Copy command", "zh-CN": "复制命令" },
  "providerCard.list.selectAriaLabel": { en: "Select {name}", "zh-CN": "选择 {name}" },
  "providerCard.list.updatingProgress": {
    en: "Updating · {progress}",
    "zh-CN": "更新中 · {progress}",
  },
  "providerCard.list.enablementLabel": { en: "{name} enablement", "zh-CN": "{name} 启用状态" },
  "providerCard.list.resetToDeviceTooltip": {
    en: "Reset to the device setting",
    "zh-CN": "恢复为设备设置",
  },
  "providerCard.list.enableAriaLabel": { en: "Enable {name}", "zh-CN": "启用 {name}" },
  "providerCard.list.deleteAriaLabel": { en: "Remove {name}", "zh-CN": "删除 {name}" },
  "providerCard.list.deleteTooltip": { en: "Remove provider", "zh-CN": "移除 Provider" },
  "providerCard.editor.deleteAriaLabel": {
    en: "Delete instance {instanceId}",
    "zh-CN": "删除实例 {instanceId}",
  },
  "providerCard.editor.continueAuth": { en: "Continue authentication", "zh-CN": "继续身份认证" },
  "providerCard.editor.driverTitle": { en: "Driver", "zh-CN": "驱动" },
  "providerCard.editor.driverUnavailableBefore": {
    en: "This instance uses ",
    "zh-CN": "此实例使用 ",
  },
  "providerCard.editor.driverUnavailableAfter": {
    en: ", which is not available in this build. Its configuration is preserved.",
    "zh-CN": "，当前构建中不可用，但其配置已保留。",
  },
  "providerCard.editor.statusTitle": { en: "Status", "zh-CN": "状态" },
  "providerCard.editor.displayNameTitle": { en: "Display name", "zh-CN": "显示名称" },
  "providerCard.editor.displayNamePlaceholder": { en: "Instance label", "zh-CN": "实例名称" },
  "providerCard.editor.section.setup": { en: "Setup", "zh-CN": "配置" },
  "providerCard.editor.section.runtime": { en: "Runtime", "zh-CN": "运行时" },
  "providerCard.editor.section.environment": { en: "Environment", "zh-CN": "环境变量" },
  "providerCard.editor.section.models": { en: "Models", "zh-CN": "模型" },
  "providerCard.editor.modelsDescription": {
    en: "Model preferences and custom models are saved on the selected environment and shared across connected devices.",
    "zh-CN": "模型偏好与自定义模型保存在所选环境中，并在已连接设备间共享。",
  },

  "project.grouping.repository": { en: "Group by repository", "zh-CN": "按仓库分组" },
  "project.grouping.repository_path": { en: "Group by repository path", "zh-CN": "按仓库路径分组" },
  "project.grouping.separate": { en: "Keep separate", "zh-CN": "保持独立" },
  "project.grouping.defaultValue": { en: "Default ({mode})", "zh-CN": "默认（{mode}）" },
  "project.grouping.useGlobalDefault": { en: "Use global default", "zh-CN": "使用全局默认" },
  "project.grouping.ariaLabel": {
    en: "Grouping rule for {workspaceRoot} on {environment}",
    "zh-CN": "{environment} 上 {workspaceRoot} 的分组规则",
  },
  "project.grouping.saveErrorTitle": {
    en: "Could not save grouping rule",
    "zh-CN": "无法保存分组规则",
  },
  "project.grouping.saveErrorFallback": { en: "An error occurred.", "zh-CN": "发生了错误。" },
  "project.empty.noProjects": {
    en: "Add a project from the sidebar to configure it here.",
    "zh-CN": "请先从侧边栏添加项目，再在此处进行配置。",
  },
  "project.empty.unavailable": {
    en: "This project is no longer available.",
    "zh-CN": "该项目已不可用。",
  },
  "project.empty.checkoutUnavailable": {
    en: "This checkout is no longer available in the selected project and environment.",
    "zh-CN": "在所选项目与环境中已找不到此检出目录。",
  },
  "project.toast.emptyTitle": {
    en: "Project title cannot be empty",
    "zh-CN": "项目名称不能为空",
  },
  "project.toast.renameFailed": { en: "Failed to rename project", "zh-CN": "重命名项目失败" },
  "project.toast.iconFailed": { en: "Failed to update project icon", "zh-CN": "更新项目图标失败" },
  "project.toast.removeFailed": { en: "Failed to remove project", "zh-CN": "移除项目失败" },
  "project.toast.removeMemberFailed": {
    en: 'Failed to remove "{title}"',
    "zh-CN": "移除「{title}」失败",
  },
  "project.toast.pinFailed": { en: "Failed to pin project", "zh-CN": "置顶项目失败" },
  "project.toast.unpinFailed": { en: "Failed to unpin project", "zh-CN": "取消置顶项目失败" },
  "project.toast.archiveFailed": { en: "Failed to archive project", "zh-CN": "归档项目失败" },
  "project.toast.unarchiveFailed": {
    en: "Failed to unarchive project",
    "zh-CN": "取消归档项目失败",
  },
  "project.checkouts.sectionTitle": { en: "Checkouts", "zh-CN": "检出目录" },
  "project.checkouts.description": {
    en: "Grouping rule decides how each checkout joins project groups in the sidebar. Changing it can move a checkout to a different project.",
    "zh-CN":
      "分组规则决定每个检出目录如何归入侧边栏的项目分组。更改规则可能会将检出目录移动到其他项目。",
  },
  "project.checkouts.environmentFallback": { en: "Environment", "zh-CN": "环境" },
  "project.checkouts.removeAriaLabel": {
    en: "Remove checkout {workspaceRoot}",
    "zh-CN": "移除检出目录 {workspaceRoot}",
  },
  "project.checkouts.removeButton": { en: "Remove", "zh-CN": "移除" },
  "project.banner.scopeTip": {
    en: "Can't find a setting? Keep this project picked above and hop to any other settings page.",
    "zh-CN": "找不到某项设置？保持顶部选中此项目，然后切换到其他设置页即可按项目配置。",
  },
  "project.overview.sectionTitle": { en: "Project", "zh-CN": "项目" },
  "project.overview.noEditMulti": {
    en: "Shared settings require permission to change every checkout in this group.",
    "zh-CN": "修改共享设置需要具备此分组内所有检出目录的修改权限。",
  },
  "project.overview.noEditSingle": {
    en: "This connection cannot change this project.",
    "zh-CN": "当前连接无权修改此项目。",
  },
  "project.name.title": { en: "Name", "zh-CN": "名称" },
  "project.name.description": {
    en: "The shared name for this project group in the sidebar and thread lists.",
    "zh-CN": "此项目分组在侧边栏与会话列表中显示的共享名称。",
  },
  "project.name.resetLabel": { en: "project name", "zh-CN": "项目名称" },
  "project.name.ariaLabel": { en: "Project name", "zh-CN": "项目名称" },
  "project.icon.title": { en: "Project icon", "zh-CN": "项目图标" },
  "project.icon.automatic": { en: "Automatic", "zh-CN": "自动" },
  "project.icon.resetLabel": { en: "project icon", "zh-CN": "项目图标" },
  "project.icon.chooseIconAriaLabel": { en: "Choose a project icon", "zh-CN": "选择项目图标" },
  "project.icon.chooseIcon": { en: "Choose icon", "zh-CN": "选择图标" },
  "project.icon.chooseFileAriaLabel": {
    en: "Choose a project icon file",
    "zh-CN": "选择项目图标文件",
  },
  "project.icon.chooseFile": { en: "Choose file", "zh-CN": "选择文件" },
  "project.pin.title": { en: "Pin", "zh-CN": "置顶" },
  "project.pin.description": {
    en: "Pinned projects come first in project pickers.",
    "zh-CN": "置顶项目会优先显示在项目选择器顶部。",
  },
  "project.pin.ariaLabel": { en: "Pin project", "zh-CN": "置顶项目" },
  "project.archive.title": { en: "Archive", "zh-CN": "归档" },
  "project.archive.descriptionArchived": {
    en: "Hidden from project pickers. Threads and files are kept.",
    "zh-CN": "已从项目选择器隐藏，会话与本地文件均会保留。",
  },
  "project.archive.descriptionActive": {
    en: "Hides the project from project pickers. Threads and files are kept.",
    "zh-CN": "从项目选择器中隐藏此项目，会话与本地文件均会保留。",
  },
  "project.archive.unarchive": { en: "Unarchive", "zh-CN": "取消归档" },
  "project.archive.archive": { en: "Archive", "zh-CN": "归档" },
  "project.danger.sectionTitle": { en: "Danger", "zh-CN": "危险操作" },
  "project.danger.removeCheckout": { en: "Remove checkout", "zh-CN": "移除检出目录" },
  "project.danger.removeEverywhere": {
    en: "Remove this project everywhere",
    "zh-CN": "从所有环境移除此项目",
  },
  "project.danger.removeProject": { en: "Remove project", "zh-CN": "移除项目" },
  "project.danger.removeAllEntries": { en: "Remove all entries", "zh-CN": "移除所有记录" },
  "project.danger.descriptionOtherMembers": {
    en: "Deletes the selected machine's checkout entries and their threads. Other machines and files on disk are not touched.",
    "zh-CN": "删除所选设备的检出记录及其会话，不影响其他设备，也不会删除磁盘上的文件。",
  },
  "project.danger.descriptionMulti": {
    en: "Deletes all {count} checkout entries and their threads on every machine. Files on disk are not touched.",
    "zh-CN": "删除所有设备上全部 {count} 条检出记录及其会话，不会删除磁盘上的文件。",
  },
  "project.danger.descriptionSingle": {
    en: "Deletes the project entry and its threads. Files on disk are not touched.",
    "zh-CN": "删除该项目记录及其会话，不会删除磁盘上的文件。",
  },
  "project.list.showAllEnvironments": { en: "Show all environments", "zh-CN": "显示全部环境" },
  "project.list.chooseProjectNotice": {
    en: "Choose a project to manage its name, icon, checkouts and actions.",
    "zh-CN": "选择一个项目以管理其名称、图标、检出目录和操作脚本。",
  },
  "breadcrumb.ariaLabel": { en: "Settings breadcrumb", "zh-CN": "设置面包屑导航" },
  "breadcrumb.settings": { en: "Settings", "zh-CN": "设置" },
  "breadcrumb.openSourceLicenses": { en: "Open source licenses", "zh-CN": "开源许可证" },
  "notifications.description": {
    en: "System alerts when a thread finishes, fails, or needs input or approval. Applies to this device while AgentRouter is open.",
    "zh-CN": "当会话完成、失败或需要输入与审批时发送系统通知。在当前设备打开 AgentRouter 时生效。",
  },
  "notifications.ariaLabel": { en: "Thread notifications", "zh-CN": "会话通知" },
  "notifications.error.httpsRequired": {
    en: "Notifications need a supported browser over HTTPS, or the desktop app. Sound only is still available.",
    "zh-CN": "系统通知需要在 HTTPS 下受支持的浏览器或桌面端中使用。你仍可选择“仅提示音”。",
  },
  "notifications.error.unavailable": {
    en: "Notifications are unavailable in this browser. Sound only is still available.",
    "zh-CN": "当前浏览器不支持系统通知。你仍可选择“仅提示音”。",
  },
  "notifications.error.denied": {
    en: "Allow notifications in your browser or system settings, then choose this option again. Sound only is still available.",
    "zh-CN": "请在浏览器或系统设置中允许通知后再重新选择。你仍可选择“仅提示音”。",
  },
  "notifications.mode.off": { en: "Off", "zh-CN": "关闭" },
  "notifications.mode.notifications": { en: "Notifications only", "zh-CN": "仅系统通知" },
  "notifications.mode.sound": { en: "Sound only", "zh-CN": "仅提示音" },
  "notifications.mode.notificationsAndSound": {
    en: "Notifications with sound",
    "zh-CN": "系统通知和提示音",
  },
  "notifications.webhook.title": {
    en: "Webhook alerts",
    "zh-CN": "外部消息通知（Webhook）",
  },
  "notifications.webhook.description": {
    en: "Receive alerts in Feishu, DingTalk, Slack, or your own webhook when you leave the app. Payloads never include code or message bodies.",
    "zh-CN":
      "当你离开页面或关闭浏览器时，通过 Webhook（如飞书、钉钉、Slack 或自建服务）发送提醒，推送内容不包含代码或对话正文。",
  },
  "notifications.webhook.urlLabel": {
    en: "Webhook URL",
    "zh-CN": "Webhook 接收地址",
  },
  "notifications.webhook.urlPlaceholder": {
    en: "https://hooks.example.com/agentrouter",
    "zh-CN": "https://hooks.example.com/agentrouter",
  },
  "notifications.webhook.secretLabel": {
    en: "Signing secret (optional)",
    "zh-CN": "签名密钥（可选）",
  },
  "notifications.webhook.secretPlaceholder": {
    en: "Used for X-AgentRouter-Signature (HMAC-SHA256)",
    "zh-CN": "用于生成 X-AgentRouter-Signature 验签头",
  },
  "notifications.webhook.secretSavedPlaceholder": {
    en: "Saved securely · enter a new secret to replace",
    "zh-CN": "已加密保存 · 输入新密钥可替换",
  },
  "notifications.webhook.secretClear": {
    en: "Clear secret",
    "zh-CN": "清除密钥",
  },
  "notifications.webhook.secretCleared": {
    en: "Signing secret cleared.",
    "zh-CN": "签名密钥已清除。",
  },
  "notifications.webhook.eventsLabel": {
    en: "Notify on",
    "zh-CN": "触发通知的场景",
  },
  "notifications.webhook.event.approval.requested": {
    en: "Approval needed",
    "zh-CN": "需要审批操作",
  },
  "notifications.webhook.event.input.requested": {
    en: "Input needed",
    "zh-CN": "需要补充信息",
  },
  "notifications.webhook.event.run.failed": {
    en: "Run failed",
    "zh-CN": "运行失败",
  },
  "notifications.webhook.event.run.usage_limit": {
    en: "Usage limit reached",
    "zh-CN": "触发模型限流",
  },
  "notifications.webhook.event.run.guardrail_stopped": {
    en: "Run limit reached",
    "zh-CN": "触发运行上限",
  },
  "notifications.webhook.event.run.completed": {
    en: "Run completed",
    "zh-CN": "运行完成",
  },
  "notifications.webhook.event.task_graph.blocked": {
    en: "Task graph blocked",
    "zh-CN": "任务图阻塞待处理",
  },
  "notifications.webhook.event.task_graph.completed": {
    en: "Task graph completed",
    "zh-CN": "任务图全部完成",
  },
  "notifications.webhook.event.budget.warning": {
    en: "Budget warning",
    "zh-CN": "预算预警",
  },
  "notifications.webhook.event.budget.exceeded": {
    en: "Budget limit reached",
    "zh-CN": "超出预算上限",
  },
  "notifications.webhook.save": { en: "Save", "zh-CN": "保存配置" },
  "notifications.webhook.saved": { en: "Webhook settings saved.", "zh-CN": "通知配置已保存。" },
  "notifications.webhook.test": { en: "Send test alert", "zh-CN": "发送测试通知" },
  "notifications.webhook.testing": { en: "Sending…", "zh-CN": "发送中…" },
  "notifications.webhook.testOk": {
    en: "Test alert delivered (HTTP {status}).",
    "zh-CN": "测试通知已送达（HTTP {status}）。",
  },
  "notifications.webhook.testFailed": {
    en: "Test alert failed: {error}",
    "zh-CN": "测试通知失败：{error}",
  },
  "guardrails.sectionTitle": {
    en: "Autonomous run limits",
    "zh-CN": "自动运行限制",
  },
  "guardrails.maxTurns.title": {
    en: "Max turns per autonomous task",
    "zh-CN": "单个任务最多运行回合数",
  },
  "guardrails.maxTurns.description": {
    en: "Caps how many turns a scheduled task or task graph node can run in one session to prevent loops. Leave empty for unlimited.",
    "zh-CN":
      "限制定时任务或任务图节点在同一会话内最多连续运行的回合数，防止陷入死循环。留空表示不限制。",
  },
  "guardrails.maxWallClock.title": {
    en: "Run timeout (minutes)",
    "zh-CN": "单次运行超时时间（分钟）",
  },
  "guardrails.maxWallClock.description": {
    en: "Automatically stops a single run if it runs longer than this limit. Leave empty for unlimited.",
    "zh-CN": "单次运行超过该时长后自动停止，避免长时间卡死。留空表示不限制。",
  },
  "guardrails.maxSubagentDepth.title": {
    en: "Max subagent nesting depth",
    "zh-CN": "子 Agent 最多嵌套层级",
  },
  "guardrails.maxSubagentDepth.description": {
    en: "Limits how many levels deep subagents can delegate to further subagents.",
    "zh-CN": "限制子 Agent 逐层继续委派的深度，防止无限嵌套调用。",
  },
  "guardrails.maxActiveSubagents.title": {
    en: "Max concurrent subagents per thread",
    "zh-CN": "同时运行的子 Agent 上限",
  },
  "guardrails.maxActiveSubagents.description": {
    en: "Caps how many subagents can run in parallel under the same parent thread.",
    "zh-CN": "限制同一个主会话下同时并行运行的子 Agent 数量。",
  },
  "guardrails.maxCostUsd.title": {
    en: "Max estimated cost for unattended runs (USD)",
    "zh-CN": "无人值守估算费用上限（USD）",
  },
  "guardrails.maxCostUsd.description": {
    en: "Hard budget cap for unattended execution (task graphs, scheduled tasks, subagent delegation, and autonomous MCP calls) based on provider-reported cost or estimated API list price. Interactive user turns are never blocked and show budget status only. Leave empty for unlimited.",
    "zh-CN":
      "为任务图、定时任务、子 Agent 委派与自主 MCP 调用等无人值守执行设置估算费用上限（按供应商实报或 API 挂牌价），超限后自动拦截后续调度；人工交互对话不受拦截，仅展示预算状态。留空表示不限制。",
  },
  "guardrails.maxTotalTokens.title": {
    en: "Max total tokens for unattended runs",
    "zh-CN": "无人值守总 Token 上限",
  },
  "guardrails.maxTotalTokens.description": {
    en: "Hard token budget for unattended execution (task graphs, scheduled tasks, subagent delegation, and autonomous MCP calls), ideal for subscription plans. Interactive user turns are never blocked. Leave empty for unlimited.",
    "zh-CN":
      "为任务图、定时任务、子 Agent 委派与自主 MCP 调用设置累计总 Token 上限（更贴合订阅制配额管理）；人工交互对话不受拦截。留空表示不限制。",
  },
  "guardrails.budgetSoftAlertPercent.title": {
    en: "Budget warning threshold (%)",
    "zh-CN": "预算软告警阈值（%）",
  },
  "guardrails.budgetSoftAlertPercent.description": {
    en: "Sends a warning notification when estimated cost or token usage reaches this percentage of the budget.",
    "zh-CN": "当估算费用或 Token 用量达到预算的该比例时触发一次预警通知（默认 80%）。",
  },
  "guardrails.unlimitedPlaceholder": {
    en: "No limit",
    "zh-CN": "不限制",
  },
  "modelRouting.sectionTitle": {
    en: "Policy model routing",
    "zh-CN": "策略模型路由",
  },
  "modelRouting.enabled.title": {
    en: "Enable policy routing",
    "zh-CN": "启用策略路由",
  },
  "modelRouting.enabled.description": {
    en: "Applies tier routing, cross-family review, and healthy instance pooling at new thread/node boundaries. Explicit model picks always win.",
    "zh-CN":
      "在新建会话或任务图节点启动边界应用档位路由、跨家族审查与多实例健康池择优。手动指定的模型永远优先，绝不在活跃对话中途切模型。",
  },
  "modelRouting.crossFamilyReview.title": {
    en: "Cross-family code review",
    "zh-CN": "代码审查自动跨家族",
  },
  "modelRouting.crossFamilyReview.description": {
    en: "In Task Graphs, routes review nodes to a different model family than the upstream implementation nodes to avoid blind spots.",
    "zh-CN":
      "任务图中的审查节点会自动避开上游写代码所用的模型家族（如 Claude 写则优先交给 Codex/Gemini 审），消除同源盲区。",
  },
  "modelRouting.healthyPool.title": {
    en: "Healthy multi-instance pooling",
    "zh-CN": "多账号实例健康池择优",
  },
  "modelRouting.healthyPool.description": {
    en: "When multiple local instances serve the same model, prefers the healthiest instance with higher remaining quota at session start.",
    "zh-CN":
      "当本地配置了多个同类模型实例时，新建任务自动选择更健康且剩余配额更充裕的实例，避免撞到 100% 限流后再回退。",
  },
  "modelRouting.tier.fast.title": {
    en: "Fast tier model",
    "zh-CN": "轻量快模型档位（Fast）",
  },
  "modelRouting.tier.fast.description": {
    en: "Used for background knowledge distillation and lightweight research nodes when not explicitly overridden.",
    "zh-CN": "用于后台知识提炼与代码调研（research）等轻量任务，未配置时沿用默认模型。",
  },
  "modelRouting.tier.balanced.title": {
    en: "Balanced tier model",
    "zh-CN": "主力编码档位（Balanced）",
  },
  "modelRouting.tier.balanced.description": {
    en: "Default target for implementation, frontend, backend, debugger, and test roles.",
    "zh-CN": "用于开发、前后端实现、排查修复与测试节点，未配置时沿用默认模型。",
  },
  "modelRouting.tier.strong.title": {
    en: "Strong reasoning tier model",
    "zh-CN": "强推理档位（Strong）",
  },
  "modelRouting.tier.strong.description": {
    en: "Default target for architecture design and independent code review nodes.",
    "zh-CN": "用于方案设计与独立代码审查节点，未配置时沿用默认模型。",
  },
  "modelRouting.tier.unset": {
    en: "Inherit default model",
    "zh-CN": "沿用默认模型",
  },
  "automationHooks.sectionTitle": {
    en: "Post-run automations",
    "zh-CN": "任务与对话自动动作",
  },
  "automationHooks.knowledgeAutoDistill.description": {
    en: "After substantive turns or task graphs finish, automatically draft reusable project knowledge.",
    "zh-CN": "对话或任务图有实质产出后，自动提炼长期可复用的规则与结论到项目知识库。",
  },
  "automationHooks.knowledgeAutoDistill.ariaLabel": {
    en: "Auto-capture project knowledge",
    "zh-CN": "自动沉淀项目知识",
  },
  "automationHooks.knowledgeAutoDistill.debounceLabel": {
    en: "Wait before evaluating (seconds)",
    "zh-CN": "对话停止后等待时间（秒）",
  },
  "automationHooks.knowledgeAutoDistill.debounceHint": {
    en: "Coalesces back-to-back turns so rapid follow-ups do not trigger repeated drafts.",
    "zh-CN": "连续追问时会自动合并等待，避免每说一句都重复触发（5–300 秒）。",
  },
  "automationHooks.knowledgeAutoDistill.instructionsLabel": {
    en: "What to prioritize capturing (optional)",
    "zh-CN": "重点沉淀方向（可选）",
  },
  "automationHooks.knowledgeAutoDistill.instructionsPlaceholder": {
    en: "e.g. Capture API contracts, database invariants, and compliance rules; skip minor UI tweaks.",
    "zh-CN": "例如：重点记录接口约定、数据库规则、业务合规标准与踩坑根因；忽略局部样式微调。",
  },
  "automationHooks.knowledgeAutoRefreshStale.description": {
    en: "When a turn edits files referenced by project knowledge, draft a targeted update proposal.",
    "zh-CN": "改到已被项目知识引用的代码文件时，自动生成文档同步更新建议。",
  },
  "automationHooks.knowledgeAutoRefreshStale.ariaLabel": {
    en: "Update linked docs on code edits",
    "zh-CN": "代码改动时自动更新旧知识",
  },
  "automationHooks.taskGraphAutoNudgeNeedsReport.description": {
    en: "When a task-graph node finishes without submitting its report, automatically prompt it in-thread.",
    "zh-CN": "任务图节点说完但未正式提交成果时，自动在原节点内发消息催交。",
  },
  "automationHooks.taskGraphAutoNudgeNeedsReport.ariaLabel": {
    en: "Remind task-graph nodes to submit",
    "zh-CN": "任务图忘交成果时自动提醒",
  },
  "automationHooks.taskGraphAutoNudgeNeedsReport.maxNudgesLabel": {
    en: "Max reminders:",
    "zh-CN": "最多提醒次数：",
  },
  "automationHooks.taskGraphAutoNudgeNeedsReport.maxNudgesValue": {
    en: "Up to {count}x",
    "zh-CN": "最多 {count} 次",
  },
  "automationHooks.taskGraphCheckReadOnlyRoles.description": {
    en: "Blocks handoff if a protected read-only task-graph role modifies workspace files.",
    "zh-CN": "受保护的只读节点若修改了工作区文件，自动拦截交接并报错。",
  },
  "automationHooks.taskGraphCheckReadOnlyRoles.ariaLabel": {
    en: "Block edits from read-only roles",
    "zh-CN": "只读角色误改代码自动拦截",
  },
  "automationHooks.taskGraphCheckReadOnlyRoles.rolesLabel": {
    en: "Protected roles:",
    "zh-CN": "受保护角色：",
  },
  "automationHooks.readOnlyRole.review": { en: "Code review", "zh-CN": "代码审查" },
  "automationHooks.readOnlyRole.research": { en: "Research", "zh-CN": "代码调研" },
  "automationHooks.readOnlyRole.design": { en: "Design", "zh-CN": "方案设计" },
  "automationHooks.custom.description": {
    en: "Run your own local shell command or script automatically after turns, edits, or task graphs finish.",
    "zh-CN": "在对话结束、改完代码或任务图完成时，自动在项目目录执行你自己的本地命令或脚本。",
  },
  "automationHooks.custom.addButton": { en: "Add action", "zh-CN": "新增动作" },
  "automationHooks.custom.empty": {
    en: "No custom actions yet. Add a command (for example, auto-lint or run a check script after edits).",
    "zh-CN": "暂无自定义动作。可添加一个本地命令（例如改完代码自动跑 lint 或自定义检查脚本）。",
  },
  "automationHooks.custom.trigger.turnWithEdits": {
    en: "After code edits",
    "zh-CN": "有代码改动后",
  },
  "automationHooks.custom.trigger.turnCompleted": {
    en: "After every turn",
    "zh-CN": "每轮对话结束后",
  },
  "automationHooks.custom.trigger.taskGraphCompleted": {
    en: "After task graph completes",
    "zh-CN": "任务图完成后",
  },
  "automationHooks.custom.field.name": { en: "Name", "zh-CN": "动作名称" },
  "automationHooks.custom.field.namePlaceholder": {
    en: "e.g. Auto-format changed files",
    "zh-CN": "例如：改动后自动检查格式",
  },
  "automationHooks.custom.field.trigger": { en: "When to run", "zh-CN": "触发时机" },
  "automationHooks.custom.field.command": { en: "Command", "zh-CN": "执行命令" },
  "automationHooks.custom.field.commandPlaceholder": {
    en: "e.g. pnpm lint",
    "zh-CN": "例如：pnpm lint 或 node scripts/post-check.mjs",
  },
  "automationHooks.custom.field.envHint": {
    en: "Available env vars: AGENTROUTER_CHANGED_FILES, AGENTROUTER_CWD, AGENTROUTER_THREAD_ID, AGENTROUTER_HOOK_EVENT.",
    "zh-CN":
      "自动注入环境变量：AGENTROUTER_CHANGED_FILES、AGENTROUTER_CWD、AGENTROUTER_THREAD_ID、AGENTROUTER_HOOK_EVENT。",
  },
  "automationHooks.custom.field.filePatterns": {
    en: "File filter (optional)",
    "zh-CN": "仅匹配这些文件时触发（可选）",
  },
  "automationHooks.custom.field.filePatternsPlaceholder": {
    en: "e.g. *.ts, *.tsx, src/api/**",
    "zh-CN": "例如：*.ts, *.tsx, src/api/**（留空表示全部）",
  },
  "automationHooks.custom.field.timeout": { en: "Timeout (seconds)", "zh-CN": "超时时间（秒）" },
  "automationHooks.custom.error.nameRequired": {
    en: "Please enter a name for this action.",
    "zh-CN": "请填写动作名称。",
  },
  "automationHooks.custom.error.commandRequired": {
    en: "Please enter a command to run.",
    "zh-CN": "请填写要执行的命令。",
  },
  "automationHooks.custom.error.tooLong": {
    en: "Input exceeds the maximum length of {max} characters.",
    "zh-CN": "输入内容超出 {max} 字符上限。",
  },
  "automationHooks.custom.save": { en: "Save", "zh-CN": "保存" },
  "automationHooks.custom.cancel": { en: "Cancel", "zh-CN": "取消" },
  "automationHooks.custom.edit": { en: "Edit action", "zh-CN": "编辑动作" },
  "automationHooks.custom.delete": { en: "Delete action", "zh-CN": "删除动作" },
  "advanced.toggle": { en: "Advanced", "zh-CN": "高级选项" },
} as const satisfies MessageCatalog;
