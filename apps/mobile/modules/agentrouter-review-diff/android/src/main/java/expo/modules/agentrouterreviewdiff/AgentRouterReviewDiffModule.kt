package expo.modules.agentrouterreviewdiff

import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ViewDefinitionBuilder

class AgentRouterReviewDiffModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AgentRouterReviewDiffSurface")

    View(AgentRouterReviewDiffView::class) {
      Prop("tokensResetKey") { view: AgentRouterReviewDiffView, tokensResetKey: String ->
        view.setTokensResetKey(tokensResetKey)
      }
      Prop("contentResetKey") { view: AgentRouterReviewDiffView, contentResetKey: String ->
        view.setContentResetKey(contentResetKey)
      }
      Prop("collapsedFileIdsJson") {
          view: AgentRouterReviewDiffView,
          collapsedFileIdsJson: String
        ->
        view.setCollapsedFileIdsJson(collapsedFileIdsJson)
      }
      Prop("viewedFileIdsJson") { view: AgentRouterReviewDiffView, viewedFileIdsJson: String ->
        view.setViewedFileIdsJson(viewedFileIdsJson)
      }
      Prop("selectedRowIdsJson") { view: AgentRouterReviewDiffView, selectedRowIdsJson: String ->
        view.setSelectedRowIdsJson(selectedRowIdsJson)
      }
      Prop("collapsedCommentIdsJson") {
          view: AgentRouterReviewDiffView,
          collapsedCommentIdsJson: String
        ->
        view.setCollapsedCommentIdsJson(collapsedCommentIdsJson)
      }
      Prop("appearanceScheme") { view: AgentRouterReviewDiffView, appearanceScheme: String ->
        view.setAppearanceScheme(appearanceScheme)
      }
      Prop("themeJson") { view: AgentRouterReviewDiffView, themeJson: String ->
        view.setThemeJson(themeJson)
      }
      Prop("styleJson") { view: AgentRouterReviewDiffView, styleJson: String ->
        view.setStyleJson(styleJson)
      }
      Prop("rowHeight") { view: AgentRouterReviewDiffView, rowHeight: Double ->
        view.setRowHeight(rowHeight.toFloat())
      }
      // Accept the shared prop while deriving Android's scroll range from the drawn text.
      Prop("contentWidth") { _: AgentRouterReviewDiffView, _: Double -> }
      Prop("contentInsetBottom") { view: AgentRouterReviewDiffView, value: Double ->
        view.setContentInsetBottom(value.toFloat())
      }
      Prop("scrollEnabled") { view: AgentRouterReviewDiffView, enabled: Boolean ->
        view.setScrollEnabled(enabled)
      }
      Prop("initialRowIndex") { view: AgentRouterReviewDiffView, initialRowIndex: Double ->
        view.setInitialRowIndex(initialRowIndex)
      }
      Prop("initialFileId") { view: AgentRouterReviewDiffView, fileId: String ->
        view.setInitialFileId(fileId)
      }

      defineReviewEventsAndCommands()
    }
  }

  private fun ViewDefinitionBuilder<AgentRouterReviewDiffView>.defineReviewEventsAndCommands() {
    Events(
      "onDebug",
      "onVisibleFileChange",
      "onToggleFile",
      "onToggleViewedFile",
      "onPressLine",
      "onToggleComment",
    )

    AsyncFunction("scrollToFile") {
        view: AgentRouterReviewDiffView,
        fileId: String,
        animated: Boolean
      ->
      view.scrollToFile(fileId, animated)
    }
    AsyncFunction("scrollToTop") { view: AgentRouterReviewDiffView, animated: Boolean ->
      view.scrollToTop(animated)
    }
    AsyncFunction("setRowsJson") {
        view: AgentRouterReviewDiffView,
        rowsJson: String,
        resetKey: String
      ->
      view.setContentResetKey(resetKey)
      view.setRowsJson(rowsJson)
    }
    AsyncFunction("setTokensJson") { view: AgentRouterReviewDiffView, tokensJson: String ->
      view.setTokensJson(tokensJson)
    }
    AsyncFunction("setTokensPatchJson") {
        view: AgentRouterReviewDiffView,
        tokensPatchJson: String,
        promise: Promise
      ->
      view.setTokensPatchJson(tokensPatchJson) { accepted -> promise.resolve(accepted) }
    }

    OnViewDestroys { view: AgentRouterReviewDiffView ->
      view.cleanup()
    }
  }
}
