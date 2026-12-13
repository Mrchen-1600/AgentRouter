import type { MessageCatalog } from "../types";

export const p2FilesDiffsMiscMessages = {
  "appRouteModal.close": { en: "Close", "zh-CN": "关闭" },
  "appRouteModal.closeWithEsc": { en: "Close (Esc)", "zh-CN": "关闭 (Esc)" },

  "sidebarLayout.toggleMainSidebar": { en: "Toggle main sidebar", "zh-CN": "切换主侧边栏" },
  "sidebarLayout.toggleMainSidebarWithShortcut": {
    en: "Toggle main sidebar ({shortcut})",
    "zh-CN": "切换主侧边栏 ({shortcut})",
  },
  "sidebarLayout.threads": { en: "Threads", "zh-CN": "会话" },

  "branchPicker.searchRefsPlaceholder": { en: "Search refs...", "zh-CN": "搜索引用..." },
  "branchPicker.noRefsFound": { en: "No refs found.", "zh-CN": "未找到匹配的引用。" },
  "branchPicker.startFromRemote": { en: "Start from remote", "zh-CN": "从远程分支创建" },
  "branchPicker.startWorktreeFromRemoteAria": {
    en: "Start worktree from remote",
    "zh-CN": "从远程分支创建 Worktree",
  },
  "branchPicker.startFromRemoteTooltip": {
    en: "Uses the latest commit of the base branch’s tracked remote branch, even if its name differs. Otherwise uses the same-named branch on origin. Uses your local branch if that remote branch is missing.",
    "zh-CN":
      "使用基础分支所跟踪远程分支的最新提交（即使名称不同）；否则使用 origin 上的同名分支；若该远程分支不存在，则使用本地分支。",
  },
  "branchPicker.badgeCurrent": { en: "current", "zh-CN": "当前" },
  "branchPicker.badgeWorktree": { en: "worktree", "zh-CN": "Worktree" },
  "branchPicker.badgeRemote": { en: "remote", "zh-CN": "远程" },
  "branchPicker.badgeDefault": { en: "default", "zh-CN": "默认" },

  "chatMarkdown.templateAria": { en: "{name} template", "zh-CN": "{name} 模板" },
  "chatMarkdown.useTemplate": { en: "Use template", "zh-CN": "使用模板" },
  "chatMarkdown.alertNote": { en: "Note", "zh-CN": "说明" },
  "chatMarkdown.alertTip": { en: "Tip", "zh-CN": "提示" },
  "chatMarkdown.alertImportant": { en: "Important", "zh-CN": "重要" },
  "chatMarkdown.alertWarning": { en: "Warning", "zh-CN": "警告" },
  "chatMarkdown.alertCaution": { en: "Caution", "zh-CN": "注意" },
  "chatMarkdown.mediaLoadFailed": {
    en: "The file could not be loaded. It may have been moved or deleted.",
    "zh-CN": "无法加载该文件，可能已被移动或删除。",
  },
  "chatMarkdown.mediaNotFoundOnTarget": {
    en: "The file was not found on {label} at {path}.",
    "zh-CN": "在 {label} 的 {path} 未找到该文件。",
  },
  "chatMarkdown.mediaUnavailable": { en: "Media unavailable", "zh-CN": "媒体不可用" },
  "chatMarkdown.cannotRevealFiles": {
    en: "This connection cannot reveal files on this environment.",
    "zh-CN": "当前连接无法在此环境中显示文件位置。",
  },
  "chatMarkdown.previewUnavailableForClient": {
    en: "Preview access is unavailable for this client.",
    "zh-CN": "此客户端无法使用预览功能。",
  },
  "chatMarkdown.unableToOpenLinkInBrowser": {
    en: "Unable to open link in browser",
    "zh-CN": "无法在浏览器中打开链接",
  },
  "chatMarkdown.environmentNotConnected": {
    en: "Environment is not connected.",
    "zh-CN": "环境未连接。",
  },
  "chatMarkdown.toggleTask": { en: "Toggle task", "zh-CN": "切换任务状态" },
  "chatMarkdown.threadFallback": { en: "Thread", "zh-CN": "会话" },
  "chatMarkdown.unableToLinkPr": {
    en: "Unable to link pull request",
    "zh-CN": "无法关联 PR",
  },
  "chatMarkdown.unableToUnlinkPr": {
    en: "Unable to unlink pull request",
    "zh-CN": "无法取消关联 PR",
  },
  "chatMarkdown.requestFailed": { en: "The request failed.", "zh-CN": "请求失败。" },
  "chatMarkdown.audioFallback": { en: "Audio", "zh-CN": "音频" },
  "chatMarkdown.mermaidDiagram": { en: "Mermaid diagram", "zh-CN": "Mermaid 图表" },

  "commandBlock.copyCommand": { en: "Copy command", "zh-CN": "复制命令" },

  "diffFilePathCopy.copyFilePath": { en: "Copy file path", "zh-CN": "复制文件路径" },
  "diffFilePathCopy.copied": { en: "Copied", "zh-CN": "已复制" },
  "diffFilePathCopy.copyPath": { en: "Copy path", "zh-CN": "复制路径" },

  "installAgentRouter.enableCliHint": {
    en: "Enable the AgentRouter CLI in desktop Settings, then run this command on the host.",
    "zh-CN": "在桌面端设置中启用 AgentRouter CLI，然后在主机上运行此命令。",
  },
  "installAgentRouter.fromSourceHint": {
    en: "From a built AgentRouter source checkout, run",
    "zh-CN": "从已构建的 AgentRouter 源码目录运行",
  },

  "previousWorktree.label": { en: "Previous worktree", "zh-CN": "上一个 Worktree" },

  "projectScripts.importFailed": { en: "Failed to import action.", "zh-CN": "导入操作失败。" },
  "projectScripts.fromAgentRouterJson": {
    en: "From agentrouter.json",
    "zh-CN": "来自 agentrouter.json",
  },
  "projectScripts.importAria": { en: "Import", "zh-CN": "导入" },
  "projectScripts.editScriptAria": { en: "Edit {name}", "zh-CN": "编辑 {name}" },
  "projectScripts.addProjectScript": { en: "Add project script", "zh-CN": "添加项目脚本" },
  "projectScripts.addAction": { en: "Add action", "zh-CN": "添加操作" },
  "projectScripts.runScript": { en: "Run {name}", "zh-CN": "运行 {name}" },
  "projectScripts.projectActions": { en: "Project actions", "zh-CN": "项目操作" },
  "projectScripts.addProjectActionEllipsis": {
    en: "Add project action…",
    "zh-CN": "添加项目操作…",
  },
  "projectScripts.projectScriptsAria": { en: "Project scripts", "zh-CN": "项目脚本" },
  "projectScripts.pairForTerminalPermission": {
    en: "Pair this client again with permission to run terminal commands.",
    "zh-CN": "请重新配对此客户端并授予运行终端命令的权限。",
  },
  "projectScripts.scriptActionsAria": { en: "Script actions", "zh-CN": "脚本操作" },
  "projectScripts.actions": { en: "Actions", "zh-CN": "操作" },
  "projectScripts.chooseProjectActionAria": {
    en: "Choose project action",
    "zh-CN": "选择项目操作",
  },

  "threadCommandSubtitle.currentThread": { en: "Current thread", "zh-CN": "当前会话" },

  "diffComment.placeholder": { en: "Add a comment…", "zh-CN": "添加评论…" },
  "diffComment.submit": { en: "Comment", "zh-CN": "评论" },
  "diffComment.deleteAria": { en: "Delete comment", "zh-CN": "删除评论" },
  "diffComment.commentOnLinesAria": {
    en: "Comment on lines {range}",
    "zh-CN": "评论第 {range} 行",
  },
  "diffComment.sendShortcutHint": {
    en: "⌘/Ctrl Enter to send",
    "zh-CN": "⌘/Ctrl + Enter 发送",
  },
  "diffComment.cancel": { en: "Cancel", "zh-CN": "取消" },

  "diffLoading.ariaLabel": { en: "Loading diff…", "zh-CN": "正在加载 Diff…" },

  "diffFileTree.files": { en: "Files", "zh-CN": "文件" },
  "diffFileTree.collapseAllFolders": {
    en: "Collapse all folders",
    "zh-CN": "折叠全部文件夹",
  },
  "diffFileTree.expandAllFolders": { en: "Expand all folders", "zh-CN": "展开全部文件夹" },

  "attachmentPreview.showMermaidSource": {
    en: "Show Mermaid source",
    "zh-CN": "显示 Mermaid 源码",
  },
  "attachmentPreview.showRenderedDiagram": {
    en: "Show rendered diagram",
    "zh-CN": "显示渲染图表",
  },
  "attachmentPreview.showMarkdownSource": {
    en: "Show markdown source",
    "zh-CN": "显示 Markdown 源码",
  },
  "attachmentPreview.showRenderedMarkdown": {
    en: "Show rendered markdown",
    "zh-CN": "显示渲染后的 Markdown",
  },
  "attachmentPreview.showSource": { en: "Show source", "zh-CN": "显示源码" },
  "attachmentPreview.showTable": { en: "Show table", "zh-CN": "显示表格" },
  "attachmentPreview.showHtmlSource": { en: "Show HTML source", "zh-CN": "显示 HTML 源码" },
  "attachmentPreview.showRenderedPage": { en: "Show rendered page", "zh-CN": "显示渲染页面" },
  "attachmentPreview.reconnectAndRetry": {
    en: "Reconnect to the environment and try again.",
    "zh-CN": "请重新连接到环境后再试。",
  },
  "attachmentPreview.attachmentUnavailable": {
    en: "The attachment is unavailable.",
    "zh-CN": "该附件不可用。",
  },
  "attachmentPreview.couldNotLoadFile": {
    en: "Could not load this file.",
    "zh-CN": "无法加载此文件。",
  },
  "attachmentPreview.fileLoadFailedRetry": {
    en: "The file could not be loaded. Try again.",
    "zh-CN": "无法加载该文件，请重试。",
  },
  "attachmentPreview.couldNotSaveFile": { en: "Could not save file", "zh-CN": "无法保存文件" },
  "attachmentPreview.pleaseTryAgain": { en: "Please try again.", "zh-CN": "请重试。" },
  "attachmentPreview.unableToLoadAudio": {
    en: "Unable to load audio.",
    "zh-CN": "无法加载音频。",
  },
  "attachmentPreview.unableToLoadVideo": {
    en: "Unable to load video.",
    "zh-CN": "无法加载视频。",
  },
  "attachmentPreview.unableToLoadImage": {
    en: "Unable to load image.",
    "zh-CN": "无法加载图片。",
  },
  "attachmentPreview.noPreview": {
    en: "No preview for this file",
    "zh-CN": "此文件不支持预览",
  },
  "attachmentPreview.thisFormat": { en: "this format", "zh-CN": "此格式" },
  "attachmentPreview.saveToOpenFormat": {
    en: "Save it to open in an app that supports {format} files.",
    "zh-CN": "请保存后使用支持 {format} 文件的应用打开。",
  },
  "attachmentPreview.originAttachment": { en: "Attachment", "zh-CN": "附件" },
  "attachmentPreview.disableWordWrap": { en: "Disable word wrap", "zh-CN": "关闭自动换行" },
  "attachmentPreview.enableWordWrap": { en: "Enable word wrap", "zh-CN": "开启自动换行" },
  "attachmentPreview.copied": { en: "Copied", "zh-CN": "已复制" },
  "attachmentPreview.copyPreview": { en: "Copy preview", "zh-CN": "复制预览内容" },
  "attachmentPreview.copyContents": { en: "Copy contents", "zh-CN": "复制内容" },
  "attachmentPreview.couldNotCopyFile": { en: "Could not copy file", "zh-CN": "无法复制文件" },
  "attachmentPreview.waitBeforeCopying": {
    en: "Wait for the file to finish loading before copying.",
    "zh-CN": "请等待文件加载完成后再复制。",
  },
  "attachmentPreview.tryAgainPeriod": { en: "Try again.", "zh-CN": "请重试。" },
  "attachmentPreview.preparingFile": { en: "Preparing file…", "zh-CN": "正在准备文件…" },
  "attachmentPreview.saveFile": { en: "Save file", "zh-CN": "保存文件" },
  "attachmentPreview.removeFromDraft": { en: "Remove from draft", "zh-CN": "从草稿中移除" },
  "attachmentPreview.truncatedWithSize": {
    en: "Preview limited to the first 1 MB of a {size} byte file. Save the file to read it in full.",
    "zh-CN": "预览仅限该 {size} 字节文件的前 1 MB。请保存文件以查看完整内容。",
  },
  "attachmentPreview.truncated": {
    en: "Preview limited to the first 1 MB. Save the file to read it in full.",
    "zh-CN": "预览仅限前 1 MB。请保存文件以查看完整内容。",
  },

  "binaryViewer.archiveUnsupportedEntry": {
    en: "Only UTF-8 text and images can be opened inside an archive.",
    "zh-CN": "压缩包内仅支持打开 UTF-8 文本和图片。",
  },
  "binaryViewer.previewLimited1Mb": {
    en: "Preview limited to the first 1 MB.",
    "zh-CN": "预览仅限前 1 MB。",
  },
  "binaryViewer.previewTimeout": {
    en: "This file took too long to preview. Close it and try again.",
    "zh-CN": "此文件预览超时，请关闭后重试。",
  },
  "binaryViewer.viewerLoadFailed": {
    en: "Could not load the file viewer. Close it and try again.",
    "zh-CN": "无法加载文件查看器，请关闭后重试。",
  },
  "binaryViewer.couldNotReadFile": {
    en: "Could not read this file.",
    "zh-CN": "无法读取此文件。",
  },
  "binaryViewer.backToArchive": { en: "Back to archive", "zh-CN": "返回压缩包" },
  "binaryViewer.parentFolder": { en: "Parent folder", "zh-CN": "上级文件夹" },
  "binaryViewer.archiveContents": { en: "Archive contents", "zh-CN": "压缩包内容" },
  "binaryViewer.entriesCount": { en: "{count} entries", "zh-CN": "{count} 项" },
  "binaryViewer.tableAria": { en: "Table", "zh-CN": "数据表" },
  "binaryViewer.tableWithRows": { en: "{name} ({count} rows)", "zh-CN": "{name}（{count} 行）" },
  "binaryViewer.previousRows": { en: "Previous rows", "zh-CN": "上一页行" },
  "binaryViewer.zeroRows": { en: "0 rows", "zh-CN": "0 行" },
  "binaryViewer.rowsRange": {
    en: "{start}–{end} of {total}",
    "zh-CN": "第 {start}–{end} 行，共 {total} 行",
  },
  "binaryViewer.nextRows": { en: "Next rows", "zh-CN": "下一页行" },
  "binaryViewer.tableStats": {
    en: "{rows} rows · {columns} columns",
    "zh-CN": "{rows} 行 · {columns} 列",
  },
  "binaryViewer.sqliteReadOnlyNotice": {
    en: "Read-only. Up to 50 columns and 1,024 characters per cell. Blob contents are omitted.",
    "zh-CN": "只读模式。最多显示 50 列，每个单元格最多 1,024 个字符，Blob 内容已省略。",
  },
  "binaryViewer.archiveEntriesAria": { en: "Archive entries", "zh-CN": "压缩包条目" },
  "binaryViewer.colName": { en: "Name", "zh-CN": "名称" },
  "binaryViewer.colSize": { en: "Size", "zh-CN": "大小" },
  "binaryViewer.colModified": { en: "Modified", "zh-CN": "修改时间" },
  "binaryViewer.emptyFolder": { en: "This folder is empty.", "zh-CN": "此文件夹为空。" },
  "binaryViewer.emptyTable": { en: "This table is empty.", "zh-CN": "此数据表为空。" },
  "binaryViewer.noReadableTables": {
    en: "This database has no readable tables.",
    "zh-CN": "此数据库没有可读取的数据表。",
  },

  "documentPages.decreaseReadingSize": { en: "Decrease reading size", "zh-CN": "缩小阅读字号" },
  "documentPages.increaseReadingSize": { en: "Increase reading size", "zh-CN": "放大阅读字号" },
  "documentPages.resetReadingSize": { en: "Reset reading size", "zh-CN": "重置阅读字号" },

  "fileBreadcrumbs.backTo": { en: "Back to {name}", "zh-CN": "返回 {name}" },
  "fileBreadcrumbs.loadingFolder": { en: "Loading folder…", "zh-CN": "正在加载文件夹…" },
  "fileBreadcrumbs.retryLoadingFolder": {
    en: "Retry loading folder",
    "zh-CN": "重试加载文件夹",
  },
  "fileBreadcrumbs.folderUnavailable": {
    en: "This folder is no longer available.",
    "zh-CN": "此文件夹已不可用。",
  },
  "fileBreadcrumbs.partialIndexEmpty": {
    en: "No entries from this folder are available in the partial workspace index.",
    "zh-CN": "当前工作区部分索引中暂无此文件夹的条目。",
  },
  "fileBreadcrumbs.refreshFailedRetry": {
    en: "Refresh failed. Retry",
    "zh-CN": "刷新失败，重试",
  },
  "fileBreadcrumbs.someEntriesNotShown": {
    en: "Some workspace entries are not shown.",
    "zh-CN": "部分工作区条目未显示。",
  },
  "fileBreadcrumbs.browseAria": { en: "Browse {name}", "zh-CN": "浏览 {name}" },
  "fileBreadcrumbs.filePathAria": { en: "File path", "zh-CN": "文件路径" },

  "fontViewer.loadFailed": { en: "The font could not be loaded.", "zh-CN": "无法加载该字体。" },
  "fontViewer.sizeLimit": {
    en: "Font previews are limited to 10 MB.",
    "zh-CN": "字体预览仅限 10 MB 以内。",
  },
  "fontViewer.unavailable": { en: "The font is unavailable.", "zh-CN": "该字体不可用。" },
  "fontViewer.decodeFailed": { en: "The font could not be decoded.", "zh-CN": "无法解码该字体。" },
  "fontViewer.loadTimeout": {
    en: "The font took too long to load.",
    "zh-CN": "字体加载超时。",
  },
  "fontViewer.damagedOrUnsupported": {
    en: "The font is damaged or unsupported.",
    "zh-CN": "该字体已损坏或不受支持。",
  },
  "fontViewer.errorWithSaveHint": {
    en: "{error} Save it to open in another app.",
    "zh-CN": "{error} 请保存后使用其他应用打开。",
  },
  "fontViewer.previewHeading": { en: "Font preview", "zh-CN": "字体预览" },

  "notebookPreview.cellsMeta": {
    en: "{count} cells · {language}",
    "zh-CN": "{count} 个单元格 · {language}",
  },
  "notebookPreview.zeroBytes": { en: "0 bytes", "zh-CN": "0 字节" },
  "notebookPreview.savedOutputsNotice": {
    en: "Saved outputs only. Code is never executed.",
    "zh-CN": "仅显示已保存的输出，不会执行代码。",
  },
  "notebookPreview.cellAria": { en: "Cell {index}", "zh-CN": "单元格 {index}" },
  "notebookPreview.cellHtmlOutputName": {
    en: "Cell {index} HTML output",
    "zh-CN": "单元格 {index} HTML 输出",
  },
  "notebookPreview.cellOutputAlt": {
    en: "Cell {index} output",
    "zh-CN": "单元格 {index} 输出",
  },
  "notebookPreview.emptyNotebook": {
    en: "This notebook is empty.",
    "zh-CN": "此 Notebook 为空。",
  },
  "notebookPreview.showMoreCells": {
    en: "Show more cells ({remaining} remaining)",
    "zh-CN": "显示更多单元格（剩余 {remaining} 个）",
  },

  "officeViewer.fileLoadFailed": {
    en: "The file could not be loaded. Close it and try again.",
    "zh-CN": "无法加载该文件，请关闭后重试。",
  },
  "officeViewer.sizeLimit": {
    en: "Preview limited to files under 50 MB.",
    "zh-CN": "仅支持预览 50 MB 以下的文件。",
  },
  "officeViewer.fileUnavailable": { en: "The file is unavailable.", "zh-CN": "该文件不可用。" },
  "officeViewer.previewTimeout": {
    en: "This document took too long to preview. Open it in another app.",
    "zh-CN": "此文档预览超时，请使用其他应用打开。",
  },
  "officeViewer.viewerLoadFailed": {
    en: "Could not load the Office viewer. Close the file and try again.",
    "zh-CN": "无法加载 Office 查看器，请关闭文件后重试。",
  },
  "officeViewer.errorWithSaveOrOpenHint": {
    en: "{error} Save it or open it in another app.",
    "zh-CN": "{error} 请保存或使用其他应用打开。",
  },
  "officeViewer.previousSheet": { en: "Previous sheet", "zh-CN": "上一个工作表" },
  "officeViewer.previousPage": { en: "Previous page", "zh-CN": "上一页" },
  "officeViewer.previousSlide": { en: "Previous slide", "zh-CN": "上一张幻灯片" },
  "officeViewer.previousChapter": { en: "Previous chapter", "zh-CN": "上一章" },
  "officeViewer.nextSheet": { en: "Next sheet", "zh-CN": "下一个工作表" },
  "officeViewer.nextPage": { en: "Next page", "zh-CN": "下一页" },
  "officeViewer.nextSlide": { en: "Next slide", "zh-CN": "下一张幻灯片" },
  "officeViewer.nextChapter": { en: "Next chapter", "zh-CN": "下一章" },
  "officeViewer.sheetAria": { en: "Sheet", "zh-CN": "工作表" },
  "officeViewer.chapterAria": { en: "Chapter", "zh-CN": "章节" },
  "officeViewer.chapterOf": {
    en: "Chapter {current} of {total}",
    "zh-CN": "第 {current} / {total} 章",
  },
  "officeViewer.slideOf": {
    en: "Slide {current} of {total}",
    "zh-CN": "第 {current} / {total} 张幻灯片",
  },
  "officeViewer.pageOf": {
    en: "Page {current} of {total}",
    "zh-CN": "第 {current} / {total} 页",
  },
  "officeViewer.singlePage": { en: "{count} page", "zh-CN": "{count} 页" },
  "officeViewer.pluralPages": { en: "{count} pages", "zh-CN": "{count} 页" },
  "officeViewer.singleSlide": { en: "{count} slide", "zh-CN": "{count} 张幻灯片" },
  "officeViewer.pluralSlides": { en: "{count} slides", "zh-CN": "{count} 张幻灯片" },
  "officeViewer.singleSheet": { en: "{count} sheet", "zh-CN": "{count} 个工作表" },
  "officeViewer.pluralSheets": { en: "{count} sheets", "zh-CN": "{count} 个工作表" },
  "officeViewer.odsSheetStatus": {
    en: "Sheet {current} of {total} · {rows} rows · {columns} columns",
    "zh-CN": "第 {current} / {total} 个工作表 · {rows} 行 · {columns} 列",
  },
  "officeViewer.documentLayoutNotice": {
    en: "Text and images. Layout and embedded objects may differ from the original.",
    "zh-CN": "仅包含文本和图片，排版与嵌入对象可能与原文件存在差异。",
  },
  "officeViewer.sheetValuesNotice": {
    en: "Cell values only. Charts, images, and formatting are not shown.",
    "zh-CN": "仅显示单元格值，不显示图表、图片和格式。",
  },
  "officeViewer.odsTruncatedSuffix": {
    en: " Limited to 500 rows and 50 columns.",
    "zh-CN": " 仅限 500 行和 50 列。",
  },
  "officeViewer.sheetTruncatedSuffix": {
    en: " Preview limited to 250,000 rows, 1,024 columns, and bounded cell text.",
    "zh-CN": " 预览仅限 250,000 行、1,024 列及受限单元格文本。",
  },
  "officeViewer.emptySheet": { en: "This sheet is empty.", "zh-CN": "此工作表为空。" },

  "openXmlViewer.renderFailed": {
    en: "Could not render this Office document.",
    "zh-CN": "无法渲染此 Office 文档。",
  },
  "openXmlViewer.viewerLoadFailed": {
    en: "Could not load the Office viewer.",
    "zh-CN": "无法加载 Office 查看器。",
  },
  "openXmlViewer.viewerResponseFailed": {
    en: "Could not read the Office viewer response.",
    "zh-CN": "无法读取 Office 查看器的响应。",
  },
  "openXmlViewer.detailsFitToWidth": {
    en: "{details} · Fit to width",
    "zh-CN": "{details} · 适应宽度",
  },
  "openXmlViewer.previewLimitedNotice": {
    en: "Preview limited. Save it or open it in another app to read the full document.",
    "zh-CN": "预览内容受限。请保存或使用其他应用打开以阅读完整文档。",
  },

  "pdfViewer.pageRenderFailed": {
    en: "This PDF page could not render.",
    "zh-CN": "无法渲染此 PDF 页面。",
  },
  "pdfViewer.pageAria": { en: "Page {page}", "zh-CN": "第 {page} 页" },
  "pdfViewer.loadTimeout": {
    en: "This PDF took too long to load. Try again.",
    "zh-CN": "此 PDF 加载超时，请重试。",
  },
  "pdfViewer.pageLimit": {
    en: "Preview limited to 2,000 pages. Save this PDF to read it in full.",
    "zh-CN": "预览仅限 2,000 页。请保存此 PDF 以阅读完整内容。",
  },
  "pdfViewer.unableToOpen": { en: "Unable to open PDF.", "zh-CN": "无法打开 PDF。" },
  "pdfViewer.tooMuchTextToSearch": {
    en: "This PDF has too much text to search. Save it to search in another app.",
    "zh-CN": "此 PDF 文本过多，无法搜索。请保存后使用其他应用搜索。",
  },
  "pdfViewer.searchFailed": { en: "Could not search this PDF.", "zh-CN": "无法搜索此 PDF。" },
  "pdfViewer.pageCountStatus": {
    en: "{current} / {total} pages",
    "zh-CN": "{current} / {total} 页",
  },
  "pdfViewer.zoomOut": { en: "Zoom out", "zh-CN": "缩小" },
  "pdfViewer.fitWidth": { en: "Fit width", "zh-CN": "适应宽度" },
  "pdfViewer.zoomIn": { en: "Zoom in", "zh-CN": "放大" },
  "pdfViewer.findInPdf": { en: "Find in PDF", "zh-CN": "在 PDF 中查找" },
  "pdfViewer.searching": { en: "Searching…", "zh-CN": "搜索中…" },
  "pdfViewer.nextMatchingPage": { en: "Next matching page", "zh-CN": "下一个匹配页" },

  "imagePreview.loading": { en: "Loading image…", "zh-CN": "正在加载图片…" },
  "imagePreview.fitImage": { en: "Fit image", "zh-CN": "适应图片" },
  "imagePreview.actualSize": { en: "Actual image size", "zh-CN": "实际图片尺寸" },
  "imagePreview.zoomAria": { en: "Zoom {name}", "zh-CN": "放大查看 {name}" },

  "filePicker.searchingWorkspace": {
    en: "Searching workspace files…",
    "zh-CN": "正在搜索工作区文件…",
  },
  "filePicker.indexingWorkspace": {
    en: "Indexing workspace files…",
    "zh-CN": "正在索引工作区文件…",
  },
  "filePicker.noMatchingFiles": { en: "No matching files.", "zh-CN": "没有匹配的文件。" },
  "filePicker.noFilesFound": { en: "No files found.", "zh-CN": "未找到文件。" },
  "filePicker.ariaLabel": { en: "File picker", "zh-CN": "文件选择器" },
  "filePicker.escapeBack": { en: "Back", "zh-CN": "返回" },
  "filePicker.openFile": { en: "Open file", "zh-CN": "打开文件" },
  "filePicker.searchPlaceholder": { en: "Search files…", "zh-CN": "搜索文件…" },
  "filePicker.openProjectPrompt": {
    en: "Open a project to search its files.",
    "zh-CN": "打开一个项目以搜索其中的文件。",
  },

  "fileSurface.loadingFile": { en: "Loading file", "zh-CN": "正在加载文件" },
  "fileSurface.tryAgain": { en: "Try again", "zh-CN": "重试" },

  "presentation.cannotDrawSlides": {
    en: "This browser cannot draw slides.",
    "zh-CN": "此浏览器无法绘制幻灯片。",
  },
  "presentation.slideLimit": {
    en: "Preview limited to presentations with 1 to 500 slides.",
    "zh-CN": "仅支持预览包含 1 到 500 张幻灯片的演示文稿。",
  },
  "presentation.slideLabel": { en: "Slide", "zh-CN": "幻灯片" },
  "presentation.slideDrawFailed": {
    en: "This slide could not be drawn.",
    "zh-CN": "无法绘制此幻灯片。",
  },
  "presentation.hiddenSlide": { en: "Hidden slide", "zh-CN": "已隐藏的幻灯片" },
  "presentation.speakerNotesAria": { en: "Speaker notes", "zh-CN": "演讲者备注" },

  "spreadsheet.noVisibleSheets": {
    en: "This workbook has no visible sheets.",
    "zh-CN": "此工作簿没有可见的工作表。",
  },
  "spreadsheet.sheetOpenFailed": {
    en: "This sheet could not be opened.",
    "zh-CN": "无法打开此工作表。",
  },
  "spreadsheet.sheetsAria": { en: "Sheets", "zh-CN": "工作表" },
  "spreadsheet.cellsDrawFailedScroll": {
    en: "These cells could not be drawn. Try scrolling to another area.",
    "zh-CN": "无法绘制这些单元格，请尝试滚动到其他区域。",
  },
  "spreadsheet.cellsDrawFailed": {
    en: "These cells could not be drawn.",
    "zh-CN": "无法绘制这些单元格。",
  },
  "spreadsheet.copyCellLimit": {
    en: "Select fewer than 200,000 cells to copy.",
    "zh-CN": "请选择少于 200,000 个单元格进行复制。",
  },
  "spreadsheet.copyFailed": {
    en: "The selected cells could not be copied.",
    "zh-CN": "无法复制所选单元格。",
  },

  "wordDocument.pagesCountLoading": { en: "{count}+ pages", "zh-CN": "{count}+ 页" },
  "wordDocument.pageLimit": {
    en: "Preview limited to 1,000 pages.",
    "zh-CN": "预览仅限 1,000 页。",
  },
  "wordDocument.pageLabel": { en: "Page", "zh-CN": "页面" },

  "projectScriptEditor.iconPlay": { en: "Play", "zh-CN": "运行" },
  "projectScriptEditor.iconTest": { en: "Test", "zh-CN": "测试" },
  "projectScriptEditor.iconLint": { en: "Lint", "zh-CN": "Lint" },
  "projectScriptEditor.iconConfigure": { en: "Configure", "zh-CN": "配置" },
  "projectScriptEditor.iconBuild": { en: "Build", "zh-CN": "构建" },
  "projectScriptEditor.iconDebug": { en: "Debug", "zh-CN": "调试" },
  "projectScriptEditor.deleteTitle": {
    en: 'Delete action "{name}"?',
    "zh-CN": "删除操作“{name}”？",
  },
  "projectScriptEditor.deleteDescription": {
    en: "This action cannot be undone.",
    "zh-CN": "此操作无法撤销。",
  },
  "projectScriptEditor.cannotChangeActions": {
    en: "This connection cannot change project actions.",
    "zh-CN": "当前连接无法修改项目操作。",
  },
  "projectScriptEditor.deleteAction": { en: "Delete action", "zh-CN": "删除操作" },
  "projectScriptEditor.cannotChangeShortcuts": {
    en: "This connection cannot change keyboard shortcuts.",
    "zh-CN": "当前连接无法修改快捷键。",
  },
  "projectScriptEditor.nameRequired": { en: "Name is required.", "zh-CN": "名称为必填项。" },
  "projectScriptEditor.commandRequired": {
    en: "Command is required.",
    "zh-CN": "命令为必填项。",
  },
  "projectScriptEditor.saveFailed": { en: "Failed to save action.", "zh-CN": "保存操作失败。" },
  "projectScriptEditor.editActionTitle": { en: "Edit Action", "zh-CN": "编辑操作" },
  "projectScriptEditor.addActionTitle": { en: "Add Action", "zh-CN": "添加操作" },
  "projectScriptEditor.dialogDescription": {
    en: "Actions are project-scoped commands you can run from the top bar or keybindings.",
    "zh-CN": "操作是项目级命令，可通过顶部栏或快捷键运行。",
  },
  "projectScriptEditor.nameLabel": { en: "Name", "zh-CN": "名称" },
  "projectScriptEditor.chooseIconAria": { en: "Choose icon", "zh-CN": "选择图标" },
  "projectScriptEditor.namePlaceholder": { en: "Test", "zh-CN": "测试" },
  "projectScriptEditor.keybindingLabel": { en: "Keybinding", "zh-CN": "快捷键" },
  "projectScriptEditor.keybindingPlaceholder": {
    en: "Press shortcut",
    "zh-CN": "按下快捷键",
  },
  "projectScriptEditor.keybindingHelpBefore": {
    en: "Press a shortcut. Use ",
    "zh-CN": "按下快捷键。使用 ",
  },
  "projectScriptEditor.keybindingHelpAfter": {
    en: " to clear. Shortcuts are environment-wide. Projects using the same action share its shortcut.",
    "zh-CN": " 清除。快捷键在整个环境中生效，使用同一操作的项目将共享其快捷键。",
  },
  "projectScriptEditor.commandLabel": { en: "Command", "zh-CN": "命令" },
  "projectScriptEditor.previewUrlLabel": {
    en: "Preview URL (optional)",
    "zh-CN": "预览 URL（可选）",
  },
  "projectScriptEditor.previewUrlHelp": {
    en: "Open this URL in the in-app preview when this action runs.",
    "zh-CN": "运行此操作时在应用内预览中打开此 URL。",
  },
  "projectScriptEditor.runOnWorktreeCreate": {
    en: "Run automatically on worktree creation",
    "zh-CN": "创建 Worktree 时自动运行",
  },
  "projectScriptEditor.waitForSetup": {
    en: "Wait for it to finish before the agent starts",
    "zh-CN": "等待其完成后再启动 Agent",
  },
  "projectScriptEditor.runOnSettle": {
    en: "Run in the thread's worktree when the thread settles",
    "zh-CN": "会话稳定时在该会话的 Worktree 中运行",
  },
  "projectScriptEditor.stopOnSettle": {
    en: "Stop this action when the thread settles",
    "zh-CN": "会话稳定时停止此操作",
  },
  "projectScriptEditor.autoOpenPreview": {
    en: "Open preview automatically when this action runs",
    "zh-CN": "运行此操作时自动打开预览",
  },
  "projectScriptEditor.delete": { en: "Delete", "zh-CN": "删除" },
  "projectScriptEditor.saving": { en: "Saving…", "zh-CN": "保存中…" },
  "projectScriptEditor.saveChanges": { en: "Save changes", "zh-CN": "保存更改" },
  "projectScriptEditor.saveAction": { en: "Save action", "zh-CN": "保存操作" },
} as const satisfies MessageCatalog;
