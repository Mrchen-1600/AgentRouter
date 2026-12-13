import type { MessageCatalog } from "../types";

export const p2UsageMessages = {
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.cost": { en: "Cost", "zh-CN": "费用" },
  "common.tokens": { en: "Tokens", "zh-CN": "Tokens" },
  "common.limits": { en: "Limits", "zh-CN": "限额" },
  "common.total": { en: "Total", "zh-CN": "合计" },
  "common.totals": { en: "Totals", "zh-CN": "总计" },
  "common.unpriced": { en: "Unpriced", "zh-CN": "未定价" },
  "common.unavailable": { en: "Unavailable", "zh-CN": "不可用" },

  "breakdown.input": { en: "Input", "zh-CN": "输入" },
  "breakdown.cacheRead": { en: "Cache read", "zh-CN": "缓存读取" },
  "breakdown.cacheWrite": { en: "Cache write", "zh-CN": "缓存写入" },
  "breakdown.output": { en: "Output", "zh-CN": "输出" },
  "breakdown.other": { en: "Other", "zh-CN": "其他" },
  "breakdown.standard": { en: "Standard", "zh-CN": "标准" },
  "breakdown.fast": { en: "Fast", "zh-CN": "快速" },
  "breakdown.ultrafast": { en: "Ultrafast", "zh-CN": "极速" },
  "breakdown.costByType": { en: "Cost by type", "zh-CN": "按类型统计费用" },
  "breakdown.tokensByType": { en: "Tokens by type", "zh-CN": "按类型统计 Tokens" },
  "breakdown.costBySpeed": { en: "Cost by speed", "zh-CN": "按速度档位统计费用" },

  "limits.pace.ahead": {
    en: "Ahead of pace: spending faster than the window elapses",
    "zh-CN": "消耗偏快：使用速度超过当前窗口进度",
  },
  "limits.pace.on": {
    en: "On pace with the window",
    "zh-CN": "进度正常：与当前窗口节奏一致",
  },
  "limits.pace.under": {
    en: "Under pace: headroom left for the rest of the window",
    "zh-CN": "消耗偏慢：当前窗口仍有充裕余量",
  },
  "limits.windowSummaryBase": {
    en: "{label}: {remaining}% left",
    "zh-CN": "{label}：剩余 {remaining}%",
  },
  "limits.windowSummaryTimeLeft": {
    en: ", {timeLeft}% of the window left",
    "zh-CN": "，窗口剩余 {timeLeft}%",
  },
  "limits.windowSummaryResets": {
    en: ", {resetsIn}",
    "zh-CN": "，{resetsIn}",
  },
  "limits.percentLeft": {
    en: "{remaining}% left",
    "zh-CN": "剩余 {remaining}%",
  },
  "limits.percentLeftWithTime": {
    en: "{remaining}% left · {timeLeft}% of the window left",
    "zh-CN": "剩余 {remaining}% · 窗口剩余 {timeLeft}%",
  },
  "limits.evenSpendingHint": {
    en: "The line is where even spending would be.",
    "zh-CN": "刻度线表示均匀消耗时的预期位置。",
  },
  "limits.resetsAt": {
    en: "Resets {resetsAt}",
    "zh-CN": "重置时间：{resetsAt}",
  },
  "limits.resetsAtWithIn": {
    en: "Resets {resetsAt} · {resetsIn}",
    "zh-CN": "重置时间：{resetsAt} · {resetsIn}",
  },
  "limits.outcome.reset": {
    en: "Reset applied. Your windows have cleared.",
    "zh-CN": "已应用重置，当前额度窗口已清零。",
  },
  "limits.outcome.nothingToReset": {
    en: "Nothing to reset right now.",
    "zh-CN": "当前没有可重置的额度。",
  },
  "limits.outcome.noCredit": {
    en: "No reset credit left.",
    "zh-CN": "没有剩余的重置额度。",
  },
  "limits.outcome.alreadyRedeemed": {
    en: "That credit was already redeemed.",
    "zh-CN": "该重置额度已被兑换。",
  },
  "limits.outcome.error": {
    en: "Could not use the reset credit.",
    "zh-CN": "无法使用重置额度。",
  },
  "limits.dialog.title": {
    en: "Use a reset credit?",
    "zh-CN": "使用一次重置额度？",
  },
  "limits.dialog.description": {
    en: "This redeems one credit on your account and clears the current rate-limit windows. It cannot be undone.",
    "zh-CN": "此操作将消耗账号中的 1 次重置额度，并清空当前的限额窗口，且无法撤销。",
  },
  "limits.dialog.confirm": {
    en: "Use credit",
    "zh-CN": "使用重置额度",
  },
  "limits.credits.none": {
    en: "No reset credits banked",
    "zh-CN": "暂无可用重置额度",
  },
  "limits.credits.compact": {
    en: "{count} banked",
    "zh-CN": "已存 {count} 次",
  },
  "limits.credits.compactExpires": {
    en: "{count} banked · expires in {expiresIn}",
    "zh-CN": "已存 {count} 次 · {expiresIn} 后过期",
  },
  "limits.credits.one": {
    en: "{count} reset credit banked",
    "zh-CN": "已存 {count} 次重置额度",
  },
  "limits.credits.oneExpires": {
    en: "{count} reset credit banked · next expires in {expiresIn}",
    "zh-CN": "已存 {count} 次重置额度 · 下次将在 {expiresIn} 后过期",
  },
  "limits.credits.many": {
    en: "{count} reset credits banked",
    "zh-CN": "已存 {count} 次重置额度",
  },
  "limits.credits.manyExpires": {
    en: "{count} reset credits banked · next expires in {expiresIn}",
    "zh-CN": "已存 {count} 次重置额度 · 下次将在 {expiresIn} 后过期",
  },
  "limits.using": {
    en: "Using…",
    "zh-CN": "使用中…",
  },
  "limits.useReset": {
    en: "Use reset",
    "zh-CN": "使用重置",
  },

  "limitsPooled.accountAria": {
    en: "Account {initials}",
    "zh-CN": "账号 {initials}",
  },
  "limitsPooled.toggleEmailAria": {
    en: "Toggle account email visibility",
    "zh-CN": "切换账号邮箱可见性",
  },
  "limitsPooled.revealEmail": {
    en: "Click to reveal email",
    "zh-CN": "点击显示邮箱",
  },
  "limitsPooled.hideEmail": {
    en: "Click to hide email",
    "zh-CN": "点击隐藏邮箱",
  },
  "limitsPooled.plan": { en: "Plan", "zh-CN": "套餐" },
  "limitsPooled.signedIn": { en: "Signed in", "zh-CN": "已登录" },
  "limitsPooled.via": { en: "Via", "zh-CN": "来源" },
  "limitsPooled.left": { en: "Left", "zh-CN": "剩余" },
  "limitsPooled.resets": { en: "Resets", "zh-CN": "重置" },
  "limitsPooled.resetsInDuration": {
    en: " · in {duration}",
    "zh-CN": " · {duration} 后",
  },
  "limitsPooled.evenPace": { en: "Even pace", "zh-CN": "均匀节奏" },
  "limitsPooled.leftByNow": {
    en: "{timeLeft}% left by now",
    "zh-CN": "当前应剩余 {timeLeft}%",
  },
  "limitsPooled.restores": { en: "Restores", "zh-CN": "预计恢复" },
  "limitsPooled.restoresOfPool": {
    en: "+{percent}% of pool",
    "zh-CN": "额度池 +{percent}%",
  },
  "limitsPooled.usingResetCredit": {
    en: "Using reset credit…",
    "zh-CN": "正在使用重置额度…",
  },
  "limitsPooled.summaryCreditOne": {
    en: ", {count} reset credit banked",
    "zh-CN": "，已存 {count} 次重置额度",
  },
  "limitsPooled.summaryCreditMany": {
    en: ", {count} reset credits banked",
    "zh-CN": "，已存 {count} 次重置额度",
  },
  "limitsPooled.segmentPrefix": {
    en: "Segment ",
    "zh-CN": "分段 ",
  },
  "limitsPooled.leftUnit": { en: "left", "zh-CN": "剩余" },
  "limitsPooled.empty": {
    en: "No provider on the selected environments reports subscription limits.",
    "zh-CN": "所选环境中没有 Provider 上报订阅限额。",
  },
  "limitsPooled.chatGptUsageHint": {
    en: "View usage in ChatGPT with your connected account.",
    "zh-CN": "使用已连接的账号在 ChatGPT 中查看用量。",
  },
  "limitsPooled.manageUsage": { en: "Manage usage", "zh-CN": "管理用量" },

  "modelDialog.perMillionTokens": { en: "Per 1M tokens", "zh-CN": "每百万 Tokens" },
  "modelDialog.cacheHit": { en: "Cache hit", "zh-CN": "缓存命中率" },
  "modelDialog.shareOfCost": {
    en: " · {share} of cost",
    "zh-CN": " · 占总费用 {share}",
  },
  "modelDialog.unpricedTokensNotice": {
    en: "{count} tokens have no known price",
    "zh-CN": "有 {count} 个 Tokens 暂无已知价格",
  },
  "modelDialog.setPrice": { en: "Set price", "zh-CN": "设置价格" },
  "modelDialog.premium": { en: "Premium", "zh-CN": "加速溢价" },

  "page.title": { en: "Usage", "zh-CN": "用量" },
  "page.breadcrumbAria": { en: "Usage breadcrumb", "zh-CN": "用量导航" },
  "page.windowRange": { en: "{start} to {end}", "zh-CN": "{start} 至 {end}" },
  "page.periodAria": { en: "Usage period", "zh-CN": "用量时间范围" },
  "page.metricAria": { en: "Usage metric", "zh-CN": "用量指标" },
  "page.refreshLimits": { en: "Refresh limits", "zh-CN": "刷新限额" },
  "page.refreshUsage": { en: "Refresh usage", "zh-CN": "刷新用量" },
  "page.period.day": { en: "Past 24h", "zh-CN": "过去 24 小时" },
  "page.period.week": { en: "7 days", "zh-CN": "7 天" },
  "page.period.month": { en: "30 days", "zh-CN": "30 天" },
  "page.period.quarter": { en: "90 days", "zh-CN": "90 天" },
  "page.connectEnvironmentLimits": {
    en: "Connect an environment to see limits.",
    "zh-CN": "连接环境以查看限额。",
  },
  "page.connectEnvironmentUsage": {
    en: "Connect an environment to see usage.",
    "zh-CN": "连接环境以查看用量。",
  },
  "page.selectEnvironmentLimits": {
    en: "Select an environment to see limits.",
    "zh-CN": "选择环境以查看限额。",
  },
  "page.selectEnvironmentUsage": {
    en: "Select an environment to see usage.",
    "zh-CN": "选择环境以查看用量。",
  },

  "overview.sessionOne": { en: "{count} session", "zh-CN": "{count} 次会话" },
  "overview.sessionsMany": { en: "{count} sessions", "zh-CN": "{count} 次会话" },
  "overview.apiEstimate": { en: " · API estimate", "zh-CN": " · API 估算" },
  "overview.unpricedDetailsAria": {
    en: "Unpriced usage details",
    "zh-CN": "未定价用量详情",
  },
  "overview.unpricedDetails": {
    en: "API estimate excludes {share} unpriced records.",
    "zh-CN": "API 估算未计入 {share} 的未定价记录。",
  },
  "overview.chatGptSharedUsage": {
    en: "ChatGPT shared usage",
    "zh-CN": "ChatGPT 共享用量",
  },
  "overview.providerCostShare": {
    en: "{share} of cost · {tokens} tokens",
    "zh-CN": "占总费用 {share} · {tokens} Tokens",
  },
  "overview.providerTokenShare": {
    en: "{share} of tokens · {cost}",
    "zh-CN": "占总 Tokens {share} · {cost}",
  },
  "overview.chartHeading.hourlyTokens": {
    en: "Hourly processed tokens",
    "zh-CN": "每小时处理 Token 数",
  },
  "overview.chartHeading.hourlyCost": {
    en: "Hourly cost",
    "zh-CN": "每小时费用",
  },
  "overview.chartHeading.dailyTokens": {
    en: "Daily processed tokens",
    "zh-CN": "每日处理 Token 数",
  },
  "overview.chartHeading.dailyCost": {
    en: "Daily cost",
    "zh-CN": "每日费用",
  },
  "overview.metric.processedTokens": {
    en: "Processed tokens",
    "zh-CN": "已处理 Tokens",
  },
  "overview.metric.cachedInput": {
    en: "Cached input",
    "zh-CN": "缓存输入",
  },
  "overview.metric.uncachedInput": {
    en: "Uncached input",
    "zh-CN": "非缓存输入",
  },
  "overview.metric.cacheSavings": {
    en: "Cache savings",
    "zh-CN": "缓存节省",
  },
  "overview.breakdown": { en: "Breakdown", "zh-CN": "明细" },
  "overview.breakdownAria": { en: "Usage breakdown", "zh-CN": "用量明细" },
  "overview.breakdownByTimeAria": {
    en: "Usage breakdown by time",
    "zh-CN": "按时间统计的用量明细",
  },
  "overview.model": { en: "Model", "zh-CN": "模型" },
  "overview.hour": { en: "Hour", "zh-CN": "小时" },
  "overview.day": { en: "Day", "zh-CN": "天" },
  "overview.share": { en: "Share", "zh-CN": "占比" },
  "overview.noActivity": {
    en: "No activity in this window.",
    "zh-CN": "当前时间范围内无活动记录。",
  },

  "coverage.duplicateSources": {
    en: "Counted once across environments sharing a transcript directory: {sources}",
    "zh-CN": "共享记录目录的环境仅计入一次：{sources}",
  },

  "filter.allEnvironments": { en: "All environments", "zh-CN": "所有环境" },
  "filter.environmentsCount": { en: "{count} environments", "zh-CN": "{count} 个环境" },
  "filter.environmentIssueAria": {
    en: "Some environments could not report usage",
    "zh-CN": "部分环境无法上报用量",
  },
  "filter.status.updateRequired": { en: "Update required", "zh-CN": "需要更新" },
  "filter.status.connecting": { en: "Connecting…", "zh-CN": "连接中…" },
  "filter.status.scanning": { en: "Scanning…", "zh-CN": "扫描中…" },
  "filter.status.refreshing": { en: "Refreshing…", "zh-CN": "刷新中…" },
  "filter.status.ready": { en: "Ready", "zh-CN": "就绪" },
  "filter.noEnvironmentsConnected": {
    en: "No environments connected.",
    "zh-CN": "未连接任何环境。",
  },
  "filter.partialTotals": {
    en: "Totals are partial while selected environments scan.",
    "zh-CN": "所选环境正在扫描，当前总计为部分数据。",
  },
  "filter.modelPrices": { en: "Model prices", "zh-CN": "模型价格" },
  "filter.allProviders": { en: "All providers", "zh-CN": "所有 Provider" },
  "filter.noProviders": { en: "No providers", "zh-CN": "无 Provider" },
  "filter.providersCount": { en: "{count} providers", "zh-CN": "{count} 个 Provider" },

  "priceOverrides.unavailable.offline": { en: "Offline", "zh-CN": "离线" },
  "priceOverrides.unavailable.notLoaded": {
    en: "Prices not loaded",
    "zh-CN": "价格未加载",
  },
  "priceOverrides.unavailable.checkingPermissions": {
    en: "Checking permissions…",
    "zh-CN": "正在检查权限…",
  },
  "priceOverrides.unavailable.readOnly": {
    en: "Read-only access",
    "zh-CN": "只读权限",
  },
  "priceOverrides.unavailable.removed": {
    en: "Environment removed",
    "zh-CN": "环境已移除",
  },
  "priceOverrides.error.enterModelId": {
    en: "Enter a model ID.",
    "zh-CN": "请输入模型 ID。",
  },
  "priceOverrides.error.duplicateModel": {
    en: "This model already has a row. Edit its prices there.",
    "zh-CN": "该模型已存在配置行，请在对应行中编辑价格。",
  },
  "priceOverrides.title": { en: "Custom model prices", "zh-CN": "自定义模型价格" },
  "priceOverrides.description": {
    en: "Prices and mappings apply to all past and future usage on the environments you select.",
    "zh-CN": "价格和映射规则将应用于所选环境的全部历史及未来用量。",
  },
  "priceOverrides.applyTo": { en: "Apply to", "zh-CN": "应用于" },
  "priceOverrides.unit": { en: "USD / million tokens", "zh-CN": "美元 / 百万 Tokens" },
  "priceOverrides.connectEnvironment": {
    en: "Connect an environment to set model prices.",
    "zh-CN": "连接环境以设置模型价格。",
  },
  "priceOverrides.selectEnvironment": {
    en: "Select an environment to see and change its model prices.",
    "zh-CN": "选择环境以查看和修改其模型价格。",
  },
  "priceOverrides.column.modelId": { en: "Model ID", "zh-CN": "模型 ID" },
  "priceOverrides.column.mapTo": { en: "Map to", "zh-CN": "映射到" },
  "priceOverrides.addRowAria": { en: "Add model price", "zh-CN": "添加模型价格" },
  "priceOverrides.emptyUnavailable": {
    en: "Some environment prices are unavailable.",
    "zh-CN": "部分环境的价格信息不可用。",
  },
  "priceOverrides.empty": {
    en: "No custom prices or mappings. Add a row to set one.",
    "zh-CN": "暂无自定义价格或映射。添加一行以开始配置。",
  },
  "priceOverrides.newModelIdAria": { en: "New model ID", "zh-CN": "新模型 ID" },
  "priceOverrides.automaticAfterSaving": {
    en: "Automatic pricing after saving",
    "zh-CN": "保存后恢复自动定价",
  },
  "priceOverrides.newModelFallback": { en: "new model", "zh-CN": "新模型" },
  "priceOverrides.mapToAria": {
    en: "Map {model} to model",
    "zh-CN": "将 {model} 映射到模型",
  },
  "priceOverrides.placeholder.optional": { en: "Optional", "zh-CN": "可选" },
  "priceOverrides.placeholder.mixed": { en: "Mixed", "zh-CN": "混合" },
  "priceOverrides.placeholder.none": { en: "None", "zh-CN": "无" },
  "priceOverrides.placeholder.automatic": { en: "Automatic", "zh-CN": "自动" },
  "priceOverrides.placeholder.inputRate": { en: "Input rate", "zh-CN": "同输入价格" },
  "priceOverrides.countedAs": { en: "Counted as {alias}", "zh-CN": "按 {alias} 计费" },
  "priceOverrides.fieldPriceAria": {
    en: "{field} price for {model}",
    "zh-CN": "{model} 的{field}价格",
  },
  "priceOverrides.undoResetAria": {
    en: "Undo reset for {model}",
    "zh-CN": "撤销重置 {model}",
  },
  "priceOverrides.removeNewAria": {
    en: "Remove new model",
    "zh-CN": "移除新模型",
  },
  "priceOverrides.resetAutomaticAria": {
    en: "Reset price for {model} to automatic",
    "zh-CN": "将 {model} 的价格重置为自动",
  },
  "priceOverrides.undoReset": { en: "Undo reset", "zh-CN": "撤销重置" },
  "priceOverrides.removeRow": { en: "Remove row", "zh-CN": "移除行" },
  "priceOverrides.resetAutomatic": {
    en: "Reset to automatic",
    "zh-CN": "重置为自动",
  },
  "priceOverrides.hint": {
    en: "Blank cache rates use the input price. Enter 0 for free tokens. A mapped model’s usage counts as the model it maps to.",
    "zh-CN": "留空的缓存费率将沿用输入价格；免费 Tokens 请填 0。映射模型的用量将计入其目标模型。",
  },
  "priceOverrides.hintMixed": {
    en: "Blank cache rates use the input price. Enter 0 for free tokens. A mapped model’s usage counts as the model it maps to. Mixed cells keep each environment’s rate until you edit them.",
    "zh-CN":
      "留空的缓存费率将沿用输入价格；免费 Tokens 请填 0。映射模型的用量将计入其目标模型。标记为“混合”的单元格在修改前将保留各环境原有费率。",
  },
  "priceOverrides.notSaved": { en: "Not saved · {error}", "zh-CN": "未保存 · {error}" },
  "priceOverrides.saved": { en: "Saved", "zh-CN": "已保存" },
  "priceOverrides.saving": { en: "Saving…", "zh-CN": "正在保存…" },
  "priceOverrides.changesApplyTo": {
    en: "Changes apply to {destination}",
    "zh-CN": "更改将应用于 {destination}",
  },
  "priceOverrides.discardPending": {
    en: "Discard pending changes",
    "zh-CN": "放弃待保存的更改",
  },
  "priceOverrides.discard": { en: "Discard changes", "zh-CN": "放弃更改" },
  "priceOverrides.retryFailed": { en: "Retry failed saves", "zh-CN": "重试失败项" },
  "priceOverrides.save": { en: "Save changes", "zh-CN": "保存更改" },

  "chart.aria.hourlyTokens": {
    en: "Hourly processed tokens by provider",
    "zh-CN": "按 Provider 统计的每小时处理 Token 数",
  },
  "chart.aria.hourlyCost": {
    en: "Hourly cost by provider",
    "zh-CN": "按 Provider 统计的每小时费用",
  },
  "chart.aria.dailyTokens": {
    en: "Daily processed tokens by provider",
    "zh-CN": "按 Provider 统计的每日处理 Token 数",
  },
  "chart.aria.dailyCost": {
    en: "Daily cost by provider",
    "zh-CN": "按 Provider 统计的每日费用",
  },
} as const satisfies MessageCatalog;
