import type { MessageCatalog } from "../types";

export const p2Pr2Messages = {
  "common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "common.retry": { en: "Retry", "zh-CN": "重试" },
  "common.preparing": { en: "Preparing...", "zh-CN": "准备中..." },
  "common.addToChat": { en: "Add to chat", "zh-CN": "添加到对话" },
  "common.editComment": { en: "Edit comment", "zh-CN": "编辑评论" },
  "common.fixInThread": { en: "Fix in a thread", "zh-CN": "在会话中修复" },
  "common.all": { en: "All", "zh-CN": "全部" },
  "common.none": { en: "None", "zh-CN": "无" },

  "baseBranch.outOfDate": {
    en: "This branch is out-of-date with {baseBranch}.",
    "zh-CN": "当前分支落后于 {baseBranch}。",
  },
  "baseBranch.outOfDateByOne": {
    en: "This branch is out-of-date with {baseBranch} by {count} commit.",
    "zh-CN": "当前分支落后于 {baseBranch} {count} 个提交。",
  },
  "baseBranch.outOfDateByOther": {
    en: "This branch is out-of-date with {baseBranch} by {count} commits.",
    "zh-CN": "当前分支落后于 {baseBranch} {count} 个提交。",
  },
  "baseBranch.cleanlyMerged": {
    en: "Changes can be cleanly merged.",
    "zh-CN": "更改可直接合并，无冲突。",
  },
  "baseBranch.updateWithRebase": {
    en: "Update with rebase",
    "zh-CN": "通过 Rebase 更新",
  },
  "baseBranch.updateBranch": {
    en: "Update branch",
    "zh-CN": "更新分支",
  },
  "baseBranch.stackedPullRequest": {
    en: "Stacked pull request",
    "zh-CN": "堆叠 PR",
  },
  "baseBranch.stackedOn": {
    en: "Stacked on {baseBranch}",
    "zh-CN": "堆叠于 {baseBranch} 之上",
  },

  "changeBreakdown.kind.code": { en: "Code", "zh-CN": "代码" },
  "changeBreakdown.kind.tests": { en: "Tests", "zh-CN": "测试" },
  "changeBreakdown.kind.mocks": { en: "Mocks", "zh-CN": "Mock" },
  "changeBreakdown.kind.generated": { en: "Generated", "zh-CN": "自动生成" },
  "changeBreakdown.kind.docs": { en: "Docs", "zh-CN": "文档" },
  "changeBreakdown.loading": { en: "Loading breakdown", "zh-CN": "正在加载变更分类" },
  "changeBreakdown.total": { en: "Total", "zh-CN": "总计" },

  "commentForm.postFailed": {
    en: "Could not post the comment",
    "zh-CN": "无法发布评论",
  },
  "commentForm.placeholder": {
    en: "Leave a comment",
    "zh-CN": "添加评论",
  },
  "commentForm.ariaLabel": {
    en: "Comment on this {term}",
    "zh-CN": "评论此 {term}",
  },
  "commentForm.closeWithComment": {
    en: "Close with comment",
    "zh-CN": "评论并关闭",
  },
  "commentForm.closing": {
    en: "Closing...",
    "zh-CN": "正在关闭...",
  },
  "commentForm.confirmClose": {
    en: "Confirm close?",
    "zh-CN": "确认关闭？",
  },
  "commentForm.reopening": {
    en: "Reopening...",
    "zh-CN": "正在重新打开...",
  },
  "commentForm.reopenWithComment": {
    en: "Reopen with comment",
    "zh-CN": "评论并重新打开",
  },
  "commentForm.posting": {
    en: "Posting...",
    "zh-CN": "正在发布...",
  },
  "commentForm.comment": {
    en: "Comment",
    "zh-CN": "评论",
  },

  "detailActions.checkingOut": {
    en: "Checking out...",
    "zh-CN": "正在检出...",
  },
  "detailActions.checkOut": {
    en: "Check out",
    "zh-CN": "检出",
  },
  "detailActions.checkOutTooltip": {
    en: "Check out this {term}",
    "zh-CN": "检出此 {term}",
  },
  "detailActions.separateWorktree": {
    en: "In a separate worktree",
    "zh-CN": "在独立 Worktree 中",
  },
  "detailActions.separateWorktreeDescription": {
    en: "Its own folder and thread. Nothing you have open moves.",
    "zh-CN": "拥有独立目录和会话，不会影响当前打开的内容。",
  },
  "detailActions.inThisRepository": {
    en: "In this repository",
    "zh-CN": "在当前仓库中",
  },
  "detailActions.inThisRepositoryDescription": {
    en: "Switches the branch you are working in.",
    "zh-CN": "切换当前工作目录所在的分支。",
  },
  "detailActions.resolveConflicts": {
    en: "Resolve conflicts",
    "zh-CN": "解决冲突",
  },
  "detailActions.autoMergeArmedTooltip": {
    en: "{label}: the host will merge this on its own once its requirements are met",
    "zh-CN": "{label}：满足条件后，托管平台将自动合并",
  },
  "detailActions.readyForReview": {
    en: "Ready for review",
    "zh-CN": "标记为可审阅",
  },
  "detailActions.enabling": {
    en: "Enabling...",
    "zh-CN": "正在启用...",
  },
  "detailActions.confirmAutoMerge": {
    en: "Confirm auto-merge?",
    "zh-CN": "确认自动合并？",
  },
  "detailActions.merging": {
    en: "Merging...",
    "zh-CN": "正在合并...",
  },
  "detailActions.confirmMerge": {
    en: "Confirm merge?",
    "zh-CN": "确认合并？",
  },
  "detailActions.approving": {
    en: "Approving...",
    "zh-CN": "正在批准...",
  },
  "detailActions.confirmApprove": {
    en: "Confirm approve?",
    "zh-CN": "确认批准？",
  },
  "detailActions.approveWorkflows": {
    en: "Approve workflows to run",
    "zh-CN": "批准运行工作流",
  },

  "detailCrumbs.backAriaLabel": {
    en: "Back to this thread's pull requests",
    "zh-CN": "返回当前会话的 PR 列表",
  },
  "detailCrumbs.backTooltip": {
    en: "Back to pull requests",
    "zh-CN": "返回 PR 列表",
  },
  "detailCrumbs.openNumberOnHost": {
    en: "Open {term} #{number} on host",
    "zh-CN": "在托管平台打开 {term} #{number}",
  },
  "detailCrumbs.openRepository": {
    en: "Open {repository} repository",
    "zh-CN": "打开 {repository} 仓库",
  },

  "labelPicker.removeFailed": {
    en: "Could not take {name} off",
    "zh-CN": "无法移除标签 {name}",
  },
  "labelPicker.addFailed": {
    en: "Could not put {name} on",
    "zh-CN": "无法添加标签 {name}",
  },
  "labelPicker.refusedFallback": {
    en: "The host refused it. Check that you have triage access on this repository.",
    "zh-CN": "托管平台拒绝了此操作。请检查你是否拥有该仓库的 Triage 权限。",
  },
  "labelPicker.changeLabels": {
    en: "Change labels",
    "zh-CN": "更改标签",
  },
  "labelPicker.disabledReason": {
    en: "Changing labels needs triage access on this repository",
    "zh-CN": "更改标签需要此仓库的 Triage 权限",
  },
  "labelPicker.searchLabels": {
    en: "Search labels",
    "zh-CN": "搜索标签",
  },
  "labelPicker.empty": {
    en: "This repository has no labels.",
    "zh-CN": "此仓库没有标签。",
  },
  "labelPicker.noMatch": {
    en: "No label matches that.",
    "zh-CN": "没有匹配的标签。",
  },
  "labelPicker.loadError": {
    en: "The labels could not be read.",
    "zh-CN": "无法加载标签列表。",
  },
  "labelPicker.truncated": {
    en: "This repository has more labels than are listed here. Apply the rest on the host.",
    "zh-CN": "此仓库包含更多未列出的标签，请在托管平台上应用其余标签。",
  },
  "labelPicker.applied": {
    en: "Applied",
    "zh-CN": "已应用",
  },

  "markdown.videoLabel": {
    en: "Pull request video",
    "zh-CN": "PR 视频",
  },
  "markdown.openAttachment": {
    en: "Open attachment on {host}",
    "zh-CN": "在 {host} 上打开附件",
  },

  "reactions.saveFailed": {
    en: "The reaction could not be saved",
    "zh-CN": "无法保存表情回应",
  },
  "reactions.pillAriaLabel": {
    en: "{name}, {count}",
    "zh-CN": "{name}，{count}",
  },
  "reactions.addReaction": {
    en: "Add a reaction",
    "zh-CN": "添加表情回应",
  },

  "reviewAnnotation.pendingHint": {
    en: "Pending. Sent when you submit the review",
    "zh-CN": "待发送，将在提交审阅时一并发送",
  },
  "reviewAnnotation.discardComment": {
    en: "Discard this comment",
    "zh-CN": "丢弃此评论",
  },
  "reviewAnnotation.threadResolvedOne": {
    en: "Resolved · {count} comment",
    "zh-CN": "已解决 · {count} 条评论",
  },
  "reviewAnnotation.threadResolvedOther": {
    en: "Resolved · {count} comments",
    "zh-CN": "已解决 · {count} 条评论",
  },
  "reviewAnnotation.threadOpenOne": {
    en: "Open · {count} comment",
    "zh-CN": "未解决 · {count} 条评论",
  },
  "reviewAnnotation.threadOpenOther": {
    en: "Open · {count} comments",
    "zh-CN": "未解决 · {count} 条评论",
  },
  "reviewAnnotation.outdated": {
    en: "outdated",
    "zh-CN": "已过时",
  },
  "reviewAnnotation.unresolve": {
    en: "Unresolve",
    "zh-CN": "重新打开",
  },
  "reviewAnnotation.resolve": {
    en: "Resolve",
    "zh-CN": "标记为已解决",
  },
  "reviewAnnotation.loading": {
    en: "Loading...",
    "zh-CN": "加载中...",
  },
  "reviewAnnotation.loadMoreComments": {
    en: "Load more comments",
    "zh-CN": "加载更多评论",
  },
  "reviewAnnotation.reply": {
    en: "Reply",
    "zh-CN": "回复",
  },
  "reviewAnnotation.replyAriaLabel": {
    en: "Reply to this conversation",
    "zh-CN": "回复此讨论",
  },

  "reviewForm.verdict.comment": { en: "Comment", "zh-CN": "评论" },
  "reviewForm.verdict.commentSent": { en: "Review submitted", "zh-CN": "审阅已提交" },
  "reviewForm.verdict.approve": { en: "Approve", "zh-CN": "批准" },
  "reviewForm.verdict.approveSent": { en: "{term} approved", "zh-CN": "已批准 {term}" },
  "reviewForm.verdict.requestChanges": { en: "Request changes", "zh-CN": "请求修改" },
  "reviewForm.verdict.requestChangesSent": { en: "Changes requested", "zh-CN": "已请求修改" },
  "reviewForm.submitFailed": {
    en: "The review could not be submitted",
    "zh-CN": "无法提交审阅",
  },
  "reviewForm.submitFailedFallback": {
    en: "The host refused the review. Your draft is still here to try again.",
    "zh-CN": "托管平台拒绝了此审阅。你的草稿仍已保留，可稍后重试。",
  },
  "reviewForm.placeholderOptional": {
    en: "Summarize your review (optional)",
    "zh-CN": "总结你的审阅意见（可选）",
  },
  "reviewForm.placeholderRequiredForChanges": {
    en: "Summarize your review (required to request changes)",
    "zh-CN": "总结你的审阅意见（请求修改时必填）",
  },
  "reviewForm.placeholderDefault": {
    en: "Summarize your review or add line comments",
    "zh-CN": "总结你的审阅意见或添加行内评论",
  },
  "reviewForm.summaryAriaLabel": {
    en: "Review summary",
    "zh-CN": "审阅摘要",
  },
  "reviewForm.verdictAriaLabel": {
    en: "Review verdict",
    "zh-CN": "审阅结论",
  },
  "reviewForm.submitting": {
    en: "Submitting...",
    "zh-CN": "正在提交...",
  },
  "reviewForm.submitReview": {
    en: "Submit review",
    "zh-CN": "提交审阅",
  },

  "stack.merging": { en: "Merging stack...", "zh-CN": "正在合并堆叠..." },
  "stack.rebasing": { en: "Rebasing stack...", "zh-CN": "正在 Rebase 堆叠..." },
  "stack.mergeFailed": { en: "Could not merge the stack", "zh-CN": "无法合并堆叠" },
  "stack.rebaseFailed": { en: "Could not rebase the stack", "zh-CN": "无法 Rebase 堆叠" },
  "stack.mergeFailedFallback": {
    en: "The host refused the merge. Check that you have write access, that the checks it requires have passed, and that the branch is not conflicting.",
    "zh-CN":
      "托管平台拒绝了合并请求。请检查你是否拥有写入权限、必需检查是否已通过，以及分支是否存在冲突。",
  },
  "stack.rebaseFailedFallback": {
    en: "The host refused the rebase. A rebase stops at the first commit that does not apply cleanly.",
    "zh-CN": "托管平台拒绝了 Rebase。遇到首个无法干净应用的提交时，Rebase 会停止。",
  },
  "stack.mergeCompleted": {
    en: "Stack merge request completed",
    "zh-CN": "堆叠合并请求已完成",
  },
  "stack.rebased": { en: "Stack rebased", "zh-CN": "堆叠已完成 Rebase" },
  "stack.mergeCompletedDescription": {
    en: "{hostLabel} merged the stack or added it to its merge queue.",
    "zh-CN": "{hostLabel} 已合并该堆叠或将其加入合并队列。",
  },
  "stack.triggerAriaLabel": {
    en: "Stack {number}, layer {position} of {total}",
    "zh-CN": "堆叠 {number}，第 {position} / {total} 层",
  },
  "stack.triggerTooltip": {
    en: "View stack #{number}, layer {position} of {total}",
    "zh-CN": "查看堆叠 #{number}，第 {position} / {total} 层",
  },
  "stack.retryRefresh": { en: "Retry stack refresh", "zh-CN": "重试刷新堆叠" },
  "stack.mergeStackCount": { en: "Merge stack ({count})", "zh-CN": "合并堆叠 ({count})" },
  "stack.rebaseStack": { en: "Rebase stack", "zh-CN": "Rebase 堆叠" },
  "stack.mergeBlockedHint": {
    en: "Every layer being merged must be open and ready for review.",
    "zh-CN": "待合并的每一层都必须处于打开且可审阅状态。",
  },
  "stack.mergeStack": { en: "Merge stack", "zh-CN": "合并堆叠" },
  "stack.mergeTooltip": {
    en: "Merge stack through #{number} into {base} ({count} {term})",
    "zh-CN": "将截至 #{number} 的堆叠合并到 {base}（共 {count} 个 {term}）",
  },
  "stack.confirmMergeTitle": {
    en: "Merge {count} {term}?",
    "zh-CN": "确认合并 {count} 个 {term}？",
  },
  "stack.confirmRebaseTitle": {
    en: "Rebase {count} {term}?",
    "zh-CN": "确认 Rebase {count} 个 {term}？",
  },
  "stack.confirmMergeDescription": {
    en: "Merge #{number} and its unmerged layers below into {base} using {mergeMethod}. {hostLabel} checks their rules before merging or queueing them and rebases the remaining stack after merging.",
    "zh-CN":
      "使用 {mergeMethod} 将 #{number} 及其下方未合并的层级合并到 {base}。{hostLabel} 会在合并或加入队列前校验规则，并在合并后对其余堆叠执行 Rebase。",
  },
  "stack.confirmRebaseDescription": {
    en: "Rebase the remote branches from bottom to top onto {base}. This rewrites branch history and may restart checks. If a layer fails, earlier updates remain.",
    "zh-CN":
      "从底层到顶层依次将远程分支 Rebase 到 {base}。这会重写分支历史并可能重新触发检查；若某一层失败，先前的更新将保留。",
  },
  "stack.loading": { en: "Loading stack…", "zh-CN": "正在加载堆叠…" },
  "stack.noLongerInStack": {
    en: "This pull request is no longer in a stack.",
    "zh-CN": "此 PR 已不再属于任何堆叠。",
  },

  "summaryTab.openCommentOnHost": {
    en: "{time} · Open comment on host",
    "zh-CN": "{time} · 在托管平台打开评论",
  },
  "summaryTab.outdated": { en: "Outdated", "zh-CN": "已过时" },
  "summaryTab.reviewState.commented": { en: "Commented", "zh-CN": "已评论" },
  "summaryTab.reviewState.pending": { en: "Pending", "zh-CN": "待处理" },
  "summaryTab.replyCountOne": { en: "{count} reply", "zh-CN": "{count} 条回复" },
  "summaryTab.replyCountOther": { en: "{count} replies", "zh-CN": "{count} 条回复" },
  "summaryTab.fixCheck": { en: "Fix", "zh-CN": "修复" },
  "summaryTab.showOlderConversationsOne": {
    en: "Show {shown} older conversation ({hidden} hidden)",
    "zh-CN": "显示更早的 {shown} 条讨论（已隐藏 {hidden} 条）",
  },
  "summaryTab.showOlderConversationsOther": {
    en: "Show {shown} older conversations ({hidden} hidden)",
    "zh-CN": "显示更早的 {shown} 条讨论（已隐藏 {hidden} 条）",
  },
  "summaryTab.unableToOpenCheck": {
    en: "Unable to open check details",
    "zh-CN": "无法打开检查详情",
  },
  "summaryTab.saveDescriptionFailed": {
    en: "Could not save the description",
    "zh-CN": "无法保存描述",
  },
  "summaryTab.saveCommentFailed": {
    en: "Could not save the comment",
    "zh-CN": "无法保存评论",
  },
  "summaryTab.resolved": { en: "Resolved", "zh-CN": "已解决" },
  "summaryTab.reviewDismissed": { en: "Review dismissed", "zh-CN": "审阅已忽略" },
  "summaryTab.reviewers": { en: "Reviewers", "zh-CN": "审阅者" },
  "summaryTab.labels": { en: "Labels", "zh-CN": "标签" },
  "summaryTab.description": { en: "Description", "zh-CN": "描述" },
  "summaryTab.descriptionLabel": { en: "{term} description", "zh-CN": "{term} 描述" },
  "summaryTab.descriptionPlaceholder": { en: "Describe this {term}", "zh-CN": "描述此 {term}" },
  "summaryTab.noDescriptionProvided": {
    en: "_No description provided._",
    "zh-CN": "_未提供描述。_",
  },
  "summaryTab.editDescription": { en: "Edit description", "zh-CN": "编辑描述" },
  "summaryTab.checks": { en: "Checks", "zh-CN": "检查" },
  "summaryTab.checksStale": {
    en: "Check details are out of date.",
    "zh-CN": "检查详情已过期。",
  },
  "summaryTab.refresh": { en: "Refresh", "zh-CN": "刷新" },
  "summaryTab.noChecks": { en: "No checks reported.", "zh-CN": "暂无检查报告。" },
  "summaryTab.commentsTitle": { en: "Comments ({count})", "zh-CN": "评论 ({count})" },
  "summaryTab.filterComments": { en: "Filter comments", "zh-CN": "筛选评论" },
  "summaryTab.hiddenCount": { en: "{count} hidden", "zh-CN": "已隐藏 {count} 条" },
  "summaryTab.filter": { en: "Filter", "zh-CN": "筛选" },
  "summaryTab.show": { en: "Show", "zh-CN": "显示" },
  "summaryTab.botComments": { en: "Bot comments", "zh-CN": "机器人评论" },
  "summaryTab.resolvedOrDismissed": {
    en: "Resolved or dismissed",
    "zh-CN": "已解决或已忽略",
  },
  "summaryTab.showOldestFirst": {
    en: "Show oldest comments first",
    "zh-CN": "按最早评论优先显示",
  },
  "summaryTab.showNewestFirst": {
    en: "Show newest comments first",
    "zh-CN": "按最新评论优先显示",
  },
  "summaryTab.newestFirst": { en: "Newest first", "zh-CN": "最新优先" },
  "summaryTab.oldestFirst": { en: "Oldest first", "zh-CN": "最早优先" },
  "summaryTab.conversationPartiallyLoadedOne": {
    en: "This conversation is only partially loaded. {count} comment is loaded; open it on the host to read the rest.",
    "zh-CN": "此讨论仅加载了部分内容，当前已加载 {count} 条评论；请在托管平台上打开查看完整内容。",
  },
  "summaryTab.conversationPartiallyLoadedOther": {
    en: "This conversation is only partially loaded. {count} comments are loaded; open it on the host to read the rest.",
    "zh-CN": "此讨论仅加载了部分内容，当前已加载 {count} 条评论；请在托管平台上打开查看完整内容。",
  },
  "summaryTab.noCommentsYet": { en: "No comments yet.", "zh-CN": "暂无评论。" },
  "summaryTab.onlyCommentHidden": {
    en: "The only comment is hidden by the filter.",
    "zh-CN": "唯一的评论已被筛选条件隐藏。",
  },
  "summaryTab.allCommentsHidden": {
    en: "All {count} comments are hidden by the filter.",
    "zh-CN": "全部 {count} 条评论均已被筛选条件隐藏。",
  },
  "summaryTab.showOnlyRecent": {
    en: "Show only {count} recent conversations",
    "zh-CN": "仅显示最近的 {count} 条讨论",
  },

  "column.searchPullRequests": { en: "Search pull requests", "zh-CN": "搜索 PR" },
  "column.title": { en: "Pull requests", "zh-CN": "PR 列表" },
  "column.scopeAriaLabel": { en: "Pull request scope", "zh-CN": "PR 范围" },
  "column.filterByState": { en: "Filter by state", "zh-CN": "按状态筛选" },
  "column.filterByInvolvement": { en: "Filter by involvement", "zh-CN": "按参与关系筛选" },
  "column.filterByHost": { en: "Filter by host", "zh-CN": "按托管平台筛选" },
  "column.breadcrumbAriaLabel": { en: "Pull requests breadcrumb", "zh-CN": "PR 导航" },
  "column.filterByProvider": { en: "Filter by provider", "zh-CN": "按 Provider 筛选" },
  "column.refreshPullRequests": { en: "Refresh pull requests", "zh-CN": "刷新 PR 列表" },

  "page.selectPullRequestFirst": {
    en: "Select a pull request first",
    "zh-CN": "请先选择一个 PR",
  },
  "page.loadingPullRequests": {
    en: "Loading pull requests…",
    "zh-CN": "正在加载 PR…",
  },
  "page.unavailableTitle": {
    en: "Pull requests unavailable",
    "zh-CN": "PR 功能不可用",
  },
  "page.unavailableError": {
    en: "Update your AgentRouter servers to browse pull requests.",
    "zh-CN": "请更新 AgentRouter 服务器以浏览 PR。",
  },
  "page.showingLastLoaded": {
    en: "{error} Showing the last pull requests loaded.",
    "zh-CN": "{error} 当前显示上次加载的 PR。",
  },
  "page.updatingPullRequests": {
    en: "Updating pull requests",
    "zh-CN": "正在更新 PR",
  },
  "page.loadingMore": {
    en: "Loading more",
    "zh-CN": "正在加载更多",
  },
  "page.loadMorePullRequests": {
    en: "Load more pull requests",
    "zh-CN": "加载更多 PR",
  },
  "page.narrowSearch": {
    en: "Narrow your search to find more pull requests.",
    "zh-CN": "请缩小搜索范围以查找更多 PR。",
  },
  "page.hostUnreadable": {
    en: "This host could not be read.",
    "zh-CN": "无法读取该托管平台。",
  },
  "page.allServers": {
    en: "All servers",
    "zh-CN": "所有服务器",
  },
  "page.sortPullRequests": {
    en: "Sort pull requests",
    "zh-CN": "排序 PR",
  },
  "page.sort": {
    en: "Sort",
    "zh-CN": "排序",
  },
  "page.linkCopied": {
    en: "{shortLabel} link copied",
    "zh-CN": "已复制 {shortLabel} 链接",
  },
  "page.linkCopyFailed": {
    en: "Failed to copy {shortLabel} link",
    "zh-CN": "无法复制 {shortLabel} 链接",
  },
  "page.unknownError": {
    en: "An error occurred.",
    "zh-CN": "发生未知错误。",
  },

  "threadPanel.source.manual": { en: "Linked by you", "zh-CN": "由你关联" },
  "threadPanel.source.created": { en: "Created from this thread", "zh-CN": "从此会话创建" },
  "threadPanel.source.agent": { en: "Linked by the agent", "zh-CN": "由 Agent 关联" },
  "threadPanel.source.stack": { en: "Found in the stack", "zh-CN": "在堆叠中发现" },
  "threadPanel.source.stackDismissed": { en: "Dismissed", "zh-CN": "已忽略" },
  "threadPanel.waitingForHostState": {
    en: "Waiting for host state",
    "zh-CN": "等待托管平台状态",
  },
  "threadPanel.watching": { en: "Watching", "zh-CN": "正在关注" },
  "threadPanel.watchingTooltip": {
    en: "Watching: the agent wakes when checks finish, someone comments, or the branch conflicts",
    "zh-CN": "正在关注：当检查完成、有新评论或分支出现冲突时，Agent 将自动唤醒",
  },
  "threadPanel.nativeStackTooltip": {
    en: "{host} stack of {size}: merging a layer lands the ones below it.",
    "zh-CN": "{host} 堆叠（共 {size} 层）：合并某层时会一并合入其下方的层级。",
  },
  "threadPanel.chainedStackTooltip": {
    en: "{size} {term} chained by base branch.",
    "zh-CN": "通过基础分支串联的 {size} 个 {term}。",
  },
  "threadPanel.actionsFor": {
    en: "Actions for #{number}",
    "zh-CN": "#{number} 的操作",
  },
  "threadPanel.copyLink": { en: "Copy link", "zh-CN": "复制链接" },
  "threadPanel.open": { en: "Open", "zh-CN": "打开" },
  "threadPanel.stopWatching": { en: "Stop watching", "zh-CN": "停止关注" },
  "threadPanel.watchForChanges": { en: "Watch for changes", "zh-CN": "关注变更" },
  "threadPanel.dismissFromThread": { en: "Dismiss from thread", "zh-CN": "从会话中忽略" },
  "threadPanel.unlinkFromThread": { en: "Unlink from thread", "zh-CN": "取消与会话的关联" },
  "threadPanel.unavailableTitle": {
    en: "Linked pull requests unavailable",
    "zh-CN": "关联 PR 不可用",
  },
  "threadPanel.unavailableError": {
    en: "This environment does not support multiple linked pull requests.",
    "zh-CN": "此环境不支持关联多个 PR。",
  },
  "threadPanel.emptyTitle": {
    en: "No linked pull requests",
    "zh-CN": "暂无关联的 PR",
  },
  "threadPanel.emptyDescription": {
    en: "Pull requests the agent opens from this thread land here. Link one yourself from a URL or a number.",
    "zh-CN": "Agent 在此会话中创建的 PR 会显示在这里。你也可以通过 URL 或编号手动关联。",
  },
  "threadPanel.linkPullRequest": { en: "Link pull request", "zh-CN": "关联 PR" },
  "threadPanel.footerCounts": {
    en: "{openCount} open · {linkCount} linked",
    "zh-CN": "{openCount} 个打开 · {linkCount} 个已关联",
  },
  "threadPanel.synced": { en: "synced", "zh-CN": "已同步" },
  "threadPanel.link": { en: "Link", "zh-CN": "关联" },

  "guideTour.diffLoadError": {
    en: "The diff could not be loaded, so excerpts are missing: {error}",
    "zh-CN": "无法加载 Diff，因此缺少代码片段：{error}",
  },
  "guideTour.noFilesToTour": {
    en: "This change has no files to tour.",
    "zh-CN": "此次变更没有可供导览的文件。",
  },
} as const satisfies MessageCatalog;
