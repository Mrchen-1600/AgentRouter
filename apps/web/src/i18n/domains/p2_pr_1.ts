import type { MessageCatalog } from "../types";

export const p2Pr1Messages = {
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.save": { en: "Save", "zh-CN": "保存" },
  "common.saving": { en: "Saving...", "zh-CN": "正在保存..." },
  "common.retry": { en: "Retry", "zh-CN": "重试" },
  "common.labels": { en: "Labels", "zh-CN": "标签" },
  "common.fileCountOne": { en: "{count} file", "zh-CN": "{count} 个文件" },
  "common.fileCountMany": { en: "{count} files", "zh-CN": "{count} 个文件" },

  "linkDialog.submitError": {
    en: "Could not link the pull request.",
    "zh-CN": "无法关联此 PR。",
  },
  "linkDialog.validationEmpty": {
    en: "Paste a pull request URL or enter 123 / #123.",
    "zh-CN": "粘贴 PR 的 URL，或输入 123 / #123。",
  },
  "linkDialog.validationInvalid": {
    en: "Use a pull request URL, 123, or #123.",
    "zh-CN": "请输入 PR 的 URL、123 或 #123。",
  },
  "linkDialog.title": { en: "Link pull request", "zh-CN": "关联 PR" },
  "linkDialog.description": {
    en: "Attach a pull request to this thread by its URL, or by its number for this thread's repository.",
    "zh-CN": "通过 URL，或通过当前会话所属仓库的编号，将 PR 关联到此会话。",
  },
  "linkDialog.placeholder": {
    en: "Pull request URL or #42",
    "zh-CN": "PR URL 或 #42",
  },
  "linkDialog.linking": { en: "Linking...", "zh-CN": "正在关联..." },
  "linkDialog.link": { en: "Link", "zh-CN": "关联" },

  "actionsMenu.maintainerAccessSaveError": {
    en: "Could not save maintainer access",
    "zh-CN": "无法保存维护者编辑权限",
  },
  "actionsMenu.tryAgain": { en: "Try again.", "zh-CN": "请重试。" },
  "actionsMenu.refreshingTerm": {
    en: "Refreshing {term}",
    "zh-CN": "正在刷新 {term}",
  },
  "actionsMenu.moreTermActions": {
    en: "More {term} actions",
    "zh-CN": "更多 {term} 操作",
  },
  "actionsMenu.refresh": { en: "Refresh", "zh-CN": "刷新" },
  "actionsMenu.opening": { en: "Opening...", "zh-CN": "正在打开..." },
  "actionsMenu.askQuestion": { en: "Ask a question", "zh-CN": "提问" },
  "actionsMenu.askAttachesDescription": {
    en: "Adds the {term} to this thread's composer.",
    "zh-CN": "将此 {term} 添加到当前会话的输入框。",
  },
  "actionsMenu.askOpensThreadDescription": {
    en: "Opens a thread that knows which {term} you mean.",
    "zh-CN": "打开一个包含此 {term} 上下文的新会话。",
  },
  "actionsMenu.explainShortLabel": {
    en: "Explain this {shortLabel}",
    "zh-CN": "解读此 {shortLabel}",
  },
  "actionsMenu.explainDescription": {
    en: "A walk through the diff and what to read closely.",
    "zh-CN": "带你梳理 Diff 内容及需要重点审查的部分。",
  },
  "actionsMenu.preparing": { en: "Preparing...", "zh-CN": "正在准备..." },
  "actionsMenu.writingGuide": { en: "Writing guide...", "zh-CN": "正在生成导览..." },
  "actionsMenu.writeGuide": { en: "Write guide", "zh-CN": "生成导览" },
  "actionsMenu.rewriteGuide": { en: "Rewrite guide", "zh-CN": "重新生成导览" },
  "actionsMenu.allowMaintainerEdits": {
    en: "Allow edits from maintainers",
    "zh-CN": "允许维护者编辑",
  },
  "actionsMenu.allowMaintainerEditsHint": {
    en: "Maintainers can push to this branch. If your fork has workflows, this can also give access to its secrets.",
    "zh-CN": "维护者可以推送到此分支。如果你的 fork 包含工作流，这也可能授予对其密钥的访问权限。",
  },
  "actionsMenu.savingEllipsis": { en: "Saving…", "zh-CN": "正在保存…" },
  "actionsMenu.readyForReview": { en: "Ready for review", "zh-CN": "标记为可审查" },
  "actionsMenu.convertToDraft": { en: "Convert to draft", "zh-CN": "转为草稿" },
  "actionsMenu.confirmMerge": { en: "Confirm merge?", "zh-CN": "确认合并？" },
  "actionsMenu.mergeNow": { en: "Merge now", "zh-CN": "立即合并" },
  "actionsMenu.disableAutoMerge": { en: "Disable auto-merge", "zh-CN": "禁用自动合并" },
  "actionsMenu.confirmAutoMerge": { en: "Confirm auto-merge?", "zh-CN": "确认自动合并？" },
  "actionsMenu.enableAutoMerge": { en: "Enable auto-merge", "zh-CN": "启用自动合并" },
  "actionsMenu.mergeMethod.merge": { en: "Merge", "zh-CN": "合并提交" },
  "actionsMenu.mergeMethod.squash": { en: "Squash and merge", "zh-CN": "压缩并合并" },
  "actionsMenu.mergeMethod.rebase": { en: "Rebase and merge", "zh-CN": "变基并合并" },
  "actionsMenu.shortLabelLink": {
    en: "{shortLabel} link",
    "zh-CN": "{shortLabel} 链接",
  },
  "actionsMenu.copyLink": { en: "Copy link", "zh-CN": "复制链接" },
  "actionsMenu.shortLabelNumber": {
    en: "{shortLabel} number",
    "zh-CN": "{shortLabel} 编号",
  },
  "actionsMenu.copyShortLabelNumber": {
    en: "Copy {shortLabel} number",
    "zh-CN": "复制 {shortLabel} 编号",
  },
  "actionsMenu.confirmClose": { en: "Confirm close?", "zh-CN": "确认关闭？" },
  "actionsMenu.closeTerm": { en: "Close {term}", "zh-CN": "关闭 {term}" },
  "actionsMenu.reopenTerm": { en: "Reopen {term}", "zh-CN": "重新打开 {term}" },
  "actionsMenu.confirmRevert": { en: "Confirm revert?", "zh-CN": "确认回滚？" },
  "actionsMenu.revertChanges": { en: "Revert changes", "zh-CN": "回滚变更" },
  "actionsMenu.deletingBranch": { en: "Deleting branch...", "zh-CN": "正在删除分支..." },
  "actionsMenu.deleteBranch": { en: "Delete branch", "zh-CN": "删除分支" },
  "actionsMenu.reconnectToDeleteBranch": {
    en: "Reconnect to delete this branch",
    "zh-CN": "重新连接以删除此分支",
  },

  "checksPopover.loadingChecks": { en: "Loading checks…", "zh-CN": "正在加载检查…" },
  "checksPopover.noChecksReported": { en: "No checks reported", "zh-CN": "暂无检查报告" },
  "checksPopover.unableToOpenDetails": {
    en: "Unable to open check details",
    "zh-CN": "无法打开检查详情",
  },
  "checksPopover.details": { en: "Details", "zh-CN": "详情" },
  "checksPopover.showLess": { en: "Show less", "zh-CN": "收起" },
  "checksPopover.showAll": { en: "Show all", "zh-CN": "显示全部" },
  "checksPopover.openChecksAria": {
    en: "Open checks: {label}",
    "zh-CN": "打开检查：{label}",
  },
  "checksPopover.checksAria": {
    en: "Checks: {label}",
    "zh-CN": "检查：{label}",
  },
  "checksPopover.progressCount": {
    en: "{completed}/{total} checks",
    "zh-CN": "{completed}/{total} 项检查",
  },
  "checksPopover.failedCount": {
    en: "{count} failed",
    "zh-CN": "{count} 项失败",
  },
  "checksPopover.staleNotice": {
    en: "Check details are out of date. Refresh the pull request to update them.",
    "zh-CN": "检查详情已过期，请刷新 PR 以获取最新状态。",
  },

  "codeTab.changed": { en: "Changed", "zh-CN": "已变更" },
  "codeTab.viewed": { en: "Viewed", "zh-CN": "已查看" },
  "codeTab.changedSinceViewed": {
    en: "This file has been pushed to since you marked it viewed.",
    "zh-CN": "自你标记为已查看以来，此文件已有新的推送。",
  },
  "codeTab.fixInThread": { en: "Fix in a thread", "zh-CN": "在会话中修复" },
  "codeTab.prReviewSectionTitle": {
    en: "PR #{number} review",
    "zh-CN": "PR #{number} 审查",
  },
  "codeTab.restOfDiffFailed": {
    en: "The rest of this diff could not be loaded.",
    "zh-CN": "无法加载此 Diff 的其余部分。",
  },
  "codeTab.loadingMoreFiles": {
    en: "Loading more files...",
    "zh-CN": "正在加载更多文件...",
  },
  "codeTab.expandDiff": { en: "Expand diff", "zh-CN": "展开 Diff" },
  "codeTab.collapseDiff": { en: "Collapse diff", "zh-CN": "折叠 Diff" },
  "codeTab.moreCommentsLoadError": {
    en: "More comments could not be loaded",
    "zh-CN": "无法加载更多评论",
  },
  "codeTab.replyPostError": {
    en: "Reply could not be posted",
    "zh-CN": "无法发送回复",
  },
  "codeTab.commentSaveError": {
    en: "The comment could not be saved",
    "zh-CN": "无法保存评论",
  },
  "codeTab.conversationUpdateError": {
    en: "The conversation could not be updated",
    "zh-CN": "无法更新此对话",
  },
  "codeTab.addToReview": { en: "Add to review", "zh-CN": "添加到审查" },
  "codeTab.addToAgent": { en: "Add to agent", "zh-CN": "添加到 Agent" },
  "codeTab.allCommits": { en: "All commits", "zh-CN": "全部提交" },
  "codeTab.diffScopeAria": {
    en: "Diff scope: {scope}",
    "zh-CN": "Diff 范围：{scope}",
  },
  "codeTab.showMoreCommits": {
    en: "Show more ({count} left)",
    "zh-CN": "显示更多（剩余 {count} 项）",
  },
  "codeTab.fileCountOne": {
    en: "{count} file{suffix}",
    "zh-CN": "{count}{suffix} 个文件",
  },
  "codeTab.fileCountMany": {
    en: "{count} files{suffix}",
    "zh-CN": "{count}{suffix} 个文件",
  },
  "codeTab.hiddenTestFileOne": {
    en: "{count} test file hidden",
    "zh-CN": "已隐藏 {count} 个测试文件",
  },
  "codeTab.hiddenTestFileMany": {
    en: "{count} test files hidden",
    "zh-CN": "已隐藏 {count} 个测试文件",
  },
  "codeTab.viewedInApp": {
    en: "viewed in {appName}",
    "zh-CN": "已在 {appName} 中查看",
  },
  "codeTab.viewedLower": { en: "viewed", "zh-CN": "已查看" },
  "codeTab.localTicksAria": {
    en: "These ticks are kept here, not on the host",
    "zh-CN": "这些已读标记仅保存在当前环境，不会同步到托管平台",
  },
  "codeTab.localTicksTooltip": {
    en: "This host keeps no shared record of which files you have read, so these ticks are kept by this environment. They follow you between the apps connected to it, but the host's own web UI will not show them.",
    "zh-CN":
      "此托管平台不保存共享的文件已读记录，因此这些标记仅由当前环境保存。它们会在连接到此环境的各个应用之间同步，但不会显示在托管平台自身的网页端。",
  },
  "codeTab.ticksReadErrorAria": {
    en: "Your ticks could not be read",
    "zh-CN": "无法读取你的已读标记",
  },
  "codeTab.ticksReadErrorTooltip": {
    en: "The boxes below are whatever was last read, and empty if nothing has been read yet. {error}",
    "zh-CN": "下方复选框显示的是上次读取的结果，若尚未读取则为空。{error}",
  },
  "codeTab.ticksTruncatedAria": {
    en: "This count covers only part of the change",
    "zh-CN": "此计数仅涵盖部分变更",
  },
  "codeTab.ticksTruncatedTooltip": {
    en: "This change has more files than the host will report ticks for in one read, so the count is short and some boxes below start empty.",
    "zh-CN":
      "此变更包含的文件数量超出托管平台单次可返回的已读标记上限，因此计数偏少且下方部分复选框初始为空。",
  },
  "codeTab.withheldDiffAria": {
    en: "Some of this diff was not shown",
    "zh-CN": "部分 Diff 未显示",
  },
  "codeTab.withheldDiffTooltip": {
    en: "The host withheld part of this diff: a binary file, or a change too large to inline.",
    "zh-CN": "托管平台隐藏了部分 Diff：可能是二进制文件，或变更过大无法内联显示。",
  },
  "codeTab.lineCommentsWholeChangeAria": {
    en: "Line comments are written from the whole change",
    "zh-CN": "行级评论需在完整变更视图中编写",
  },
  "codeTab.lineCommentsWholeChangeTooltip": {
    en: "A comment is anchored to the whole change, so switch to All commits to write one.",
    "zh-CN": "评论基于完整变更锚定，请切换到“全部提交”后再编写评论。",
  },
  "codeTab.diffOptions": { en: "Diff options", "zh-CN": "Diff 选项" },
  "codeTab.hideWhitespaceChanges": {
    en: "Hide whitespace changes",
    "zh-CN": "隐藏空白变更",
  },
  "codeTab.showWhitespaceChanges": {
    en: "Show whitespace changes",
    "zh-CN": "显示空白变更",
  },
  "codeTab.wrapLines": { en: "Wrap lines", "zh-CN": "自动换行" },
  "codeTab.stacked": { en: "Stacked", "zh-CN": "堆叠视图" },
  "codeTab.split": { en: "Split", "zh-CN": "分栏视图" },
  "codeTab.diffLayout": { en: "Diff layout", "zh-CN": "Diff 布局" },
  "codeTab.stackedDiffView": { en: "Stacked diff view", "zh-CN": "堆叠 Diff 视图" },
  "codeTab.splitDiffView": { en: "Split diff view", "zh-CN": "分栏 Diff 视图" },
  "codeTab.disableDiffLineWrapping": {
    en: "Disable diff line wrapping",
    "zh-CN": "关闭 Diff 自动换行",
  },
  "codeTab.enableDiffLineWrapping": {
    en: "Enable diff line wrapping",
    "zh-CN": "开启 Diff 自动换行",
  },
  "codeTab.disableLineWrapping": {
    en: "Disable line wrapping",
    "zh-CN": "关闭自动换行",
  },
  "codeTab.enableLineWrapping": {
    en: "Enable line wrapping",
    "zh-CN": "开启自动换行",
  },
  "codeTab.expandAllFiles": { en: "Expand all files", "zh-CN": "展开全部文件" },
  "codeTab.collapseAllFiles": { en: "Collapse all files", "zh-CN": "折叠全部文件" },
  "codeTab.hideTestFiles": { en: "Hide test files", "zh-CN": "隐藏测试文件" },
  "codeTab.showTestFiles": { en: "Show test files", "zh-CN": "显示测试文件" },
  "codeTab.hideFileTree": { en: "Hide file tree", "zh-CN": "隐藏文件树" },
  "codeTab.showFileTree": { en: "Show file tree", "zh-CN": "显示文件树" },
  "codeTab.loadingTermDiff": {
    en: "Loading {term} diff...",
    "zh-CN": "正在加载 {term} Diff...",
  },
  "codeTab.noFileChangesTerm": {
    en: "This {term} has no file changes.",
    "zh-CN": "此 {term} 没有文件变更。",
  },
  "codeTab.noFileChangesCommit": {
    en: "This commit has no file changes.",
    "zh-CN": "此提交没有文件变更。",
  },
  "codeTab.conversationsNotOnCurrentDiff": {
    en: "Conversations not on the current diff",
    "zh-CN": "未显示在当前 Diff 中的对话",
  },
  "codeTab.conversationsNotOnLoadedDiff": {
    en: "Conversations not on the diff loaded so far",
    "zh-CN": "未显示在已加载 Diff 中的对话",
  },
  "codeTab.conversationCountOne": { en: "1 conversation", "zh-CN": "1 个对话" },
  "codeTab.conversationCountMany": {
    en: "{count} conversations",
    "zh-CN": "{count} 个对话",
  },
  "codeTab.lineNumber": { en: "Line {line}", "zh-CN": "第 {line} 行" },
  "codeTab.resizeCodeFiles": {
    en: "Resize PR Code files",
    "zh-CN": "调整 PR 代码文件栏宽度",
  },
  "codeTab.fileTreeAria": {
    en: "{term} #{number} files",
    "zh-CN": "{term} #{number} 文件",
  },
  "codeTab.loadMoreFiles": { en: "Load more files", "zh-CN": "加载更多文件" },

  "composer.reviewPendingOne": {
    en: "Review {term}, {count} comment pending",
    "zh-CN": "审查 {term}，有 {count} 条待提交评论",
  },
  "composer.reviewPendingMany": {
    en: "Review {term}, {count} comments pending",
    "zh-CN": "审查 {term}，有 {count} 条待提交评论",
  },
  "composer.reviewTerm": { en: "Review {term}", "zh-CN": "审查 {term}" },
  "composer.commentOnTerm": { en: "Comment on {term}", "zh-CN": "评论 {term}" },
  "composer.termComposer": { en: "{term} composer", "zh-CN": "{term} 编辑器" },
  "composer.modeAria": { en: "Composer mode", "zh-CN": "编辑模式" },
  "composer.comment": { en: "Comment", "zh-CN": "评论" },
  "composer.reviewWithCount": { en: "Review ({count})", "zh-CN": "审查 ({count})" },
  "composer.review": { en: "Review", "zh-CN": "审查" },
  "composer.discardPendingLineComments": {
    en: "Discard pending line comments",
    "zh-CN": "丢弃待提交的行级评论",
  },
  "composer.closeComposer": { en: "Close composer", "zh-CN": "关闭编辑器" },

  "detailLayout.receivesChangesFrom": {
    en: "receives changes from",
    "zh-CN": "接收变更自",
  },
  "detailLayout.pullRequestTabs": { en: "Pull request tabs", "zh-CN": "PR 标签页" },

  "ghosts.tabSummary": { en: "Summary", "zh-CN": "概览" },
  "ghosts.tabTimeline": { en: "Timeline", "zh-CN": "时间线" },
  "ghosts.tabCode": { en: "Code", "zh-CN": "代码" },
  "ghosts.loadingPullRequests": {
    en: "Loading pull requests",
    "zh-CN": "正在加载 PR 列表",
  },
  "ghosts.loadingTerm": { en: "Loading {term}", "zh-CN": "正在加载 {term}" },
  "ghosts.backToThreadPrs": {
    en: "Back to this thread's pull requests",
    "zh-CN": "返回当前会话的 PR 列表",
  },
  "ghosts.openTermOnHost": {
    en: "Open {term} #{number} on host",
    "zh-CN": "在托管平台打开 {term} #{number}",
  },
  "ghosts.termActionsLoading": {
    en: "{term} actions loading",
    "zh-CN": "正在加载 {term} 操作",
  },
  "ghosts.collapseTermPanel": {
    en: "Collapse {term} panel",
    "zh-CN": "收起 {term} 面板",
  },
  "ghosts.updated": { en: "updated", "zh-CN": "更新于" },
  "ghosts.checkoutCommandTarget": {
    en: "{term} checkout command",
    "zh-CN": "{term} 检出命令",
  },
  "ghosts.copyCheckoutCommand": {
    en: "Copy checkout command",
    "zh-CN": "复制检出命令",
  },
  "ghosts.checkoutCommandCopied": {
    en: "Checkout command copied",
    "zh-CN": "已复制检出命令",
  },
  "ghosts.branchNameTarget": { en: "branch name", "zh-CN": "分支名称" },
  "ghosts.copyTermBranch": {
    en: "Copy {term} branch",
    "zh-CN": "复制 {term} 分支",
  },
  "ghosts.branchNameCopied": { en: "Branch name copied", "zh-CN": "已复制分支名称" },
  "ghosts.reviewers": { en: "Reviewers", "zh-CN": "审查者" },
  "ghosts.reviewersLoading": { en: "Reviewers loading", "zh-CN": "正在加载审查者" },
  "ghosts.none": { en: "None", "zh-CN": "无" },
  "ghosts.labelsLoading": { en: "Labels loading", "zh-CN": "正在加载标签" },
  "ghosts.description": { en: "Description", "zh-CN": "描述" },
  "ghosts.loadingPeople": { en: "Loading people", "zh-CN": "正在加载人员" },
  "ghosts.loadingTimeline": { en: "Loading timeline", "zh-CN": "正在加载时间线" },
  "ghosts.loadingTermConversation": {
    en: "Loading {term} conversation",
    "zh-CN": "正在加载 {term} 对话",
  },

  "emptyState.noProjectsTitle": {
    en: "No projects in this workspace",
    "zh-CN": "当前工作区没有项目",
  },
  "emptyState.noProjectsDescription": {
    en: "Add a project, and the pull requests from its repository appear here.",
    "zh-CN": "添加项目后，其仓库的 PR 将显示在这里。",
  },
  "emptyState.addProject": { en: "Add project", "zh-CN": "添加项目" },
  "emptyState.searchingHosts": {
    en: "Searching every host for “{query}”",
    "zh-CN": "正在所有托管平台中搜索“{query}”",
  },
  "emptyState.nothingMatches": {
    en: "Nothing matches “{query}”",
    "zh-CN": "没有找到与“{query}”匹配的结果",
  },
  "emptyState.nothingMatchesDescription": {
    en: "The hosts were searched for it. Try fewer words, or search by number, author or branch.",
    "zh-CN": "已在各托管平台中搜索。请尝试减少关键词，或按编号、作者或分支搜索。",
  },
  "emptyState.clearSearch": { en: "Clear search", "zh-CN": "清除搜索" },
  "emptyState.checking": { en: "Checking...", "zh-CN": "正在检查..." },
  "emptyState.checkAgain": { en: "Check again", "zh-CN": "重新检查" },
  "emptyState.nothingUnderFilters": {
    en: "Nothing under these filters",
    "zh-CN": "当前筛选条件下没有结果",
  },
  "emptyState.noPullRequests": { en: "No pull requests", "zh-CN": "暂无 PR" },
  "emptyState.widenFilters": {
    en: "Widen the state, involvement or project filter to see more.",
    "zh-CN": "放宽状态、参与方式或项目筛选条件以查看更多结果。",
  },
  "emptyState.allProjectPrsHere": {
    en: "Pull requests from every project in this workspace appear here.",
    "zh-CN": "当前工作区中所有项目的 PR 都会显示在这里。",
  },
  "emptyState.loading": { en: "Loading...", "zh-CN": "正在加载..." },
  "emptyState.loadMorePullRequests": {
    en: "Load more pull requests",
    "zh-CN": "加载更多 PR",
  },

  "filters.searchPlaceholder": {
    en: "Search pull requests, or label:bug",
    "zh-CN": "搜索 PR，或输入 label:bug",
  },
  "filters.searchAria": { en: "Search pull requests", "zh-CN": "搜索 PR" },
  "filters.all": { en: "All", "zh-CN": "全部" },
  "filters.draftsOnly": { en: "Drafts only", "zh-CN": "仅草稿" },
  "filters.hideDrafts": { en: "Hide drafts", "zh-CN": "隐藏草稿" },
  "filters.approved": { en: "Approved", "zh-CN": "已批准" },
  "filters.changesRequested": { en: "Changes requested", "zh-CN": "需要修改" },
  "filters.reviewRequired": { en: "Review required", "zh-CN": "等待审查" },
  "filters.noReviews": { en: "No reviews", "zh-CN": "暂无审查" },
  "filters.passing": { en: "Passing", "zh-CN": "已通过" },
  "filters.failing": { en: "Failing", "zh-CN": "未通过" },
  "filters.unavailableSuffix": { en: "· Unavailable", "zh-CN": "· 不可用" },
  "filters.searchAuthors": { en: "Search authors", "zh-CN": "搜索作者" },
  "filters.anyone": { en: "Anyone", "zh-CN": "任何人" },
  "filters.mergesLoaded": {
    en: "{count} merges loaded",
    "zh-CN": "已加载 {count} 次合并",
  },
  "filters.noAuthorsFound": { en: "No authors found", "zh-CN": "未找到作者" },
  "filters.authorSearchError": {
    en: "Couldn't search authors on the host",
    "zh-CN": "无法在托管平台上搜索作者",
  },
  "filters.author": { en: "Author", "zh-CN": "作者" },
  "filters.searchLabels": { en: "Search labels", "zh-CN": "搜索标签" },
  "filters.noLabelsFound": { en: "No labels found", "zh-CN": "未找到标签" },
  "filters.labelSearchError": {
    en: "Couldn't search labels on the host",
    "zh-CN": "无法在托管平台上搜索标签",
  },
  "filters.any": { en: "Any", "zh-CN": "不限" },
  "filters.selectedCount": { en: "{count} selected", "zh-CN": "已选 {count} 项" },
  "filters.allProjects": { en: "All projects", "zh-CN": "全部项目" },
  "filters.trigger": { en: "Filters", "zh-CN": "筛选" },
  "filters.state": { en: "State", "zh-CN": "状态" },
  "filters.involvement": { en: "Involvement", "zh-CN": "参与方式" },
  "filters.draft": { en: "Draft", "zh-CN": "草稿" },
  "filters.review": { en: "Review", "zh-CN": "审查" },
  "filters.checks": { en: "Checks", "zh-CN": "检查" },
  "filters.host": { en: "Host", "zh-CN": "托管平台" },
  "filters.server": { en: "Server", "zh-CN": "服务器" },
  "filters.project": { en: "Project", "zh-CN": "项目" },

  "markdownEditor.modeAria": {
    en: "Markdown editor mode",
    "zh-CN": "Markdown 编辑模式",
  },
  "markdownEditor.write": { en: "Write", "zh-CN": "编辑" },
  "markdownEditor.preview": { en: "Preview", "zh-CN": "预览" },
  "markdownEditor.nothingToPreview": {
    en: "Nothing to preview.",
    "zh-CN": "暂无可预览内容。",
  },

  "reviewerPicker.truncatedUnsearchable": {
    en: "This repository has more people with access than are listed here. Ask for the rest on the host.",
    "zh-CN": "此仓库拥有访问权限的人员超出此处显示上限，请在托管平台上邀请其他人员。",
  },
  "reviewerPicker.truncatedSearchable": {
    en: "This repository has more people with access than are listed here. Search to find them.",
    "zh-CN": "此仓库拥有访问权限的人员超出此处显示上限，请通过搜索查找。",
  },
  "reviewerPicker.truncatedSearchFailed": {
    en: "Only the people already listed are matched: the host search failed. {error}",
    "zh-CN": "仅匹配当前已列出的人员：托管平台搜索失败。{error}",
  },
  "reviewerPicker.truncatedSearchTruncated": {
    en: "More people match than the host returned. Keep typing to narrow it down.",
    "zh-CN": "匹配人员数量超出托管平台返回上限，请继续输入以缩小范围。",
  },
  "reviewerPicker.takeBackError": {
    en: "Could not take back the review request to {login}",
    "zh-CN": "无法撤回向 {login} 发出的审查请求",
  },
  "reviewerPicker.askError": {
    en: "Could not ask {login} for a review",
    "zh-CN": "无法邀请 {login} 进行审查",
  },
  "reviewerPicker.hostRefused": {
    en: "The host refused it. Check that you have write access on this repository, and that they still have access to it.",
    "zh-CN": "托管平台拒绝了此操作。请确认你对该仓库具有写入权限，且对方仍拥有访问权限。",
  },
  "reviewerPicker.takeBackSuccess": {
    en: "Review request to {login} taken back",
    "zh-CN": "已撤回向 {login} 发出的审查请求",
  },
  "reviewerPicker.askSuccess": {
    en: "Review requested from {login}",
    "zh-CN": "已向 {login} 发送审查请求",
  },
  "reviewerPicker.requestReview": { en: "Request a review", "zh-CN": "请求审查" },
  "reviewerPicker.needsWriteAccess": {
    en: "Asking someone to review needs write access on this repository",
    "zh-CN": "邀请他人审查需要此仓库的写入权限",
  },
  "reviewerPicker.searchPeople": {
    en: "Search people with access",
    "zh-CN": "搜索有权限的人员",
  },
  "reviewerPicker.emptyLabel": {
    en: "Nobody else has access to this repository.",
    "zh-CN": "没有其他人拥有此仓库的访问权限。",
  },
  "reviewerPicker.noMatchLabel": {
    en: "Nobody with access matches that.",
    "zh-CN": "没有符合条件的有权限人员。",
  },
  "reviewerPicker.errorLabel": {
    en: "The people with access could not be read.",
    "zh-CN": "无法读取有权限的人员列表。",
  },
  "reviewerPicker.team": { en: "team", "zh-CN": "团队" },
  "reviewerPicker.alreadyAsked": { en: "Already asked", "zh-CN": "已邀请" },

  "row.matchedInDescriptionLower": {
    en: "matched in the description",
    "zh-CN": "在描述中匹配",
  },
  "row.matchedInDescription": {
    en: "Matched in the description",
    "zh-CN": "在描述中匹配",
  },

  "threadLinks.unlinkError": {
    en: "Could not unlink the {term}",
    "zh-CN": "无法取消关联此 {term}",
  },
  "threadLinks.linkError": {
    en: "Could not link the {term}",
    "zh-CN": "无法关联此 {term}",
  },
  "threadLinks.linkedCountOne": {
    en: "Linked from {count} thread",
    "zh-CN": "已关联 {count} 个会话",
  },
  "threadLinks.linkedCountMany": {
    en: "Linked from {count} threads",
    "zh-CN": "已关联 {count} 个会话",
  },
  "threadLinks.linkedThreads": { en: "Linked threads", "zh-CN": "已关联的会话" },
  "threadLinks.searchInPalette": {
    en: "{label}. Search in the command palette.",
    "zh-CN": "{label}。在命令面板中搜索。",
  },
  "threadLinks.unlinkFromThisThread": {
    en: "Unlink from this thread",
    "zh-CN": "取消与当前会话的关联",
  },
  "threadLinks.linkToThisThread": {
    en: "Link to this thread",
    "zh-CN": "关联到当前会话",
  },
  "threadLinks.linkToThread": { en: "Link to thread", "zh-CN": "关联到会话" },
  "threadLinks.linkTermDialogTitle": {
    en: "Link {term} to a thread",
    "zh-CN": "将 {term} 关联到会话",
  },
  "threadLinks.chooseThreadAria": { en: "Choose a thread", "zh-CN": "选择会话" },
  "threadLinks.searchPlaceholder": {
    en: "Search threads or projects...",
    "zh-CN": "搜索会话或项目...",
  },
  "threadLinks.noActiveThreads": {
    en: "No active threads found.",
    "zh-CN": "未找到活跃会话。",
  },
  "threadLinks.untitledThread": { en: "Untitled thread", "zh-CN": "未命名会话" },
  "threadLinks.linked": { en: "Linked", "zh-CN": "已关联" },

  "timeline.reviewState.approved": { en: "Approved", "zh-CN": "已批准" },
  "timeline.reviewState.changesRequested": {
    en: "Changes requested",
    "zh-CN": "需要修改",
  },
  "timeline.reviewState.commented": { en: "Commented", "zh-CN": "已评论" },
  "timeline.reviewState.dismissed": { en: "Dismissed", "zh-CN": "已驳回" },
  "timeline.reviewState.pending": { en: "Pending", "zh-CN": "待提交" },
  "timeline.addToChat": { en: "Add to chat", "zh-CN": "添加到对话" },
  "timeline.openActivityOnHost": {
    en: "Open activity on host",
    "zh-CN": "在托管平台打开此动态",
  },
  "timeline.saveCommentError": {
    en: "Could not save the comment",
    "zh-CN": "无法保存评论",
  },
  "timeline.editComment": { en: "Edit comment", "zh-CN": "编辑评论" },
  "timeline.commentCountOne": { en: "{count} comment", "zh-CN": "{count} 条评论" },
  "timeline.commentCountMany": { en: "{count} comments", "zh-CN": "{count} 条评论" },
  "timeline.authorCountOne": { en: "{count} author", "zh-CN": "{count} 位作者" },
  "timeline.authorCountMany": { en: "{count} authors", "zh-CN": "{count} 位作者" },
  "timeline.resolved": { en: "Resolved", "zh-CN": "已解决" },
  "timeline.reviewDismissed": { en: "Review dismissed", "zh-CN": "审查已驳回" },
  "timeline.outdated": { en: "Outdated", "zh-CN": "已过期" },
  "timeline.replyCountOne": { en: "{count} reply", "zh-CN": "{count} 条回复" },
  "timeline.replyCountMany": { en: "{count} replies", "zh-CN": "{count} 条回复" },
  "timeline.viewCommitAria": { en: "View commit {id}", "zh-CN": "查看提交 {id}" },
  "timeline.untitledCommit": { en: "Untitled commit", "zh-CN": "无标题提交" },
  "timeline.lifecycleOpened": { en: "{title} opened", "zh-CN": "{title} 已打开" },
  "timeline.lifecycleMerged": { en: "{title} merged", "zh-CN": "{title} 已合并" },
  "timeline.lifecycleClosed": { en: "{title} closed", "zh-CN": "{title} 已关闭" },
  "timeline.beforeLatestCommits": {
    en: ", before the latest commits",
    "zh-CN": "，早于最新提交",
  },
  "timeline.noActivityYet": { en: "No activity yet.", "zh-CN": "暂无动态。" },

  "titleEditor.saveError": {
    en: "The title could not be saved",
    "zh-CN": "无法保存标题",
  },
  "titleEditor.hostRefused": {
    en: "The host refused the new title.",
    "zh-CN": "托管平台拒绝了新标题。",
  },
  "titleEditor.editTitle": { en: "Edit title", "zh-CN": "编辑标题" },
  "titleEditor.termTitle": { en: "{term} title", "zh-CN": "{term} 标题" },

  "guideRail.lookClosely": { en: "Look closely", "zh-CN": "重点关注" },
  "guideRail.reviewTourAria": { en: "Review tour", "zh-CN": "审查导览" },
  "guideRail.readProgress": {
    en: "{reviewed} of {total} read",
    "zh-CN": "已读 {reviewed} / {total}",
  },
  "guideRail.stopReadAria": {
    en: "Stop {number}, read",
    "zh-CN": "第 {number} 站，已读",
  },

  "guideStop.attention.tradeoff": {
    en: "A tradeoff to weigh",
    "zh-CN": "需要权衡的取舍",
  },
  "guideStop.attention.contract": {
    en: "A contract to check",
    "zh-CN": "需要核对的契约",
  },
  "guideStop.attention.product": {
    en: "A product call",
    "zh-CN": "需要确认的产品决策",
  },
  "guideStop.attention.risk": {
    en: "A risk to judge",
    "zh-CN": "需要评估的风险",
  },
  "guideStop.attention.accessibility": {
    en: "An accessibility call",
    "zh-CN": "需要确认的无障碍决策",
  },
  "guideStop.stopProgress": {
    en: "Stop {current} of {total}",
    "zh-CN": "第 {current} / {total} 站",
  },
  "guideStop.previousStop": { en: "Previous stop", "zh-CN": "上一站" },
  "guideStop.nextStop": { en: "Next stop", "zh-CN": "下一站" },
  "guideStop.alsoInThisStop": { en: "Also in this stop", "zh-CN": "本站其他文件" },
  "guideStop.filesInThisStop": { en: "Files in this stop", "zh-CN": "本站文件" },
  "guideStop.loadingDiff": { en: "Loading the diff...", "zh-CN": "正在加载 Diff..." },
  "guideStop.fileNotInLoadedDiff": {
    en: "This file is not in the loaded diff.",
    "zh-CN": "此文件不在当前已加载的 Diff 中。",
  },
  "guideStop.questionsToConsider": {
    en: "Questions to consider",
    "zh-CN": "值得思考的问题",
  },
  "guideStop.askAgentSrPrefix": {
    en: "Ask an agent: ",
    "zh-CN": "询问 Agent：",
  },
  "guideStop.askAboutThisStop": {
    en: "Ask about this stop",
    "zh-CN": "询问关于本站的问题",
  },
  "guideStop.nextTitle": { en: "Next: {title}", "zh-CN": "下一站：{title}" },
  "guideStop.finishReview": { en: "Finish review", "zh-CN": "完成审查" },
} as const satisfies MessageCatalog;
