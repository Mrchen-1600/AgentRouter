package expo.modules.agentroutercomposereditor

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ViewDefinitionBuilder
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import org.json.JSONObject
import org.json.JSONArray

internal object AgentRouterComposerClipboard {
  // Pasted thread links become chips in JS; packages/shared/src/threadLinks.ts parses them.
  fun hasThreadLink(text: String): Boolean =
    text.contains("agentrouter-thread://v2/") || text.contains("t3-thread://v2/") ||
      text.contains("https://app.t3.codes/threads/")

  fun write(context: Context, text: String, fragment: String) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    val payload = try {
      JSONObject(fragment)
    } catch (_: Exception) {
      null
    }
    val records = payload?.optJSONArray("records")
    if (payload == null || records == null) {
      clipboard.setPrimaryClip(ClipData.newPlainText("AgentRouter", text))
      return
    }
    val all = (0 until records.length()).map { records.getJSONObject(it) }
    val selected = all.filter { text.contains("/${it.optString("contextId")})") }.toMutableList()
    val screenshots = selected.map { it.optString("screenshotContextId") }.toSet()
    selected.addAll(
      all.filter {
        screenshots.contains(it.optString("contextId")) &&
          !selected.contains(it)
      }
    )
    payload.put("records", JSONArray(selected))
    val encoded = java.net.URLEncoder.encode(payload.toString(), "UTF-8").replace("+", "%20")
    val escaped = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    clipboard.setPrimaryClip(
      if (selected.isEmpty()) {
        ClipData.newPlainText(
          "AgentRouter",
          text
        )
      } else {
        ClipData.newHtmlText(
          "AgentRouter",
          text,
          "<pre data-t3-context-fragment=\"$encoded\">$escaped</pre>"
        )
      }
    )
  }

  fun read(context: Context): Map<String, String> {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    val clip = clipboard.primaryClip
    val item = if (clip != null && clip.itemCount > 0) clip.getItemAt(0) else null
    return mapOf(
      "text" to (item?.text?.toString() ?: ""),
      "html" to (item?.htmlText ?: ""),
      "fragment" to ""
    )
  }
}

class AgentRouterComposerEditorModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AgentRouterComposerEditor")

    AsyncFunction("writeContextClipboard") { text: String, fragment: String ->
      AgentRouterComposerClipboard.write(requireNotNull(appContext.reactContext), text, fragment)
    }

    View(AgentRouterComposerEditorView::class) {
      Prop("controlledDocumentJson") { view: AgentRouterComposerEditorView, documentJson: String ->
        view.setControlledDocumentJson(documentJson)
      }
      Prop("themeJson") { view: AgentRouterComposerEditorView, themeJson: String ->
        view.setThemeJson(themeJson)
      }
      Prop("clipboardFragment") { view: AgentRouterComposerEditorView, fragment: String ->
        view.setClipboardFragment(fragment)
      }
      Prop("placeholder") { view: AgentRouterComposerEditorView, placeholder: String ->
        view.setPlaceholder(placeholder)
      }
      Prop("fontFamily") { view: AgentRouterComposerEditorView, fontFamily: String ->
        view.setFontFamily(fontFamily)
      }
      Prop("fontSize") { view: AgentRouterComposerEditorView, fontSize: Double ->
        view.setFontSize(fontSize.toFloat())
      }
      Prop("lineHeight") { view: AgentRouterComposerEditorView, lineHeight: Double ->
        view.setLineHeight(lineHeight.toFloat())
      }
      Prop("contentInsetVertical") {
          view: AgentRouterComposerEditorView,
          contentInsetVertical: Double
        ->
        view.setContentInsetVertical(contentInsetVertical.toInt())
      }

      Prop("singleLineCentered") {
          view: AgentRouterComposerEditorView,
          singleLineCentered: Boolean
        ->
        view.setSingleLineCentered(singleLineCentered)
      }
      Prop("editable") { view: AgentRouterComposerEditorView, editable: Boolean ->
        view.setEditable(editable)
      }
      Prop("readOnly") { view: AgentRouterComposerEditorView, readOnly: Boolean ->
        view.setReadOnly(readOnly)
      }
      Prop("scrollEnabled") { view: AgentRouterComposerEditorView, scrollEnabled: Boolean ->
        view.setScrollEnabled(scrollEnabled)
      }
      Prop("autoFocus") { view: AgentRouterComposerEditorView, autoFocus: Boolean ->
        view.setAutoFocus(autoFocus)
      }
      Prop("autoCorrect") { view: AgentRouterComposerEditorView, autoCorrect: Boolean ->
        view.setAutoCorrect(autoCorrect)
      }
      Prop("spellCheck") { view: AgentRouterComposerEditorView, spellCheck: Boolean ->
        view.setSpellCheck(spellCheck)
      }
      Prop("textPasteThresholdBytes") { view: AgentRouterComposerEditorView, threshold: Int ->
        view.setTextPasteThresholdBytes(threshold)
      }
      Prop("maxInputChars") { view: AgentRouterComposerEditorView, maxInputChars: Int ->
        view.setMaxInputChars(maxInputChars)
      }

      defineEditorEventsAndCommands()
    }
  }

  private fun ViewDefinitionBuilder<AgentRouterComposerEditorView>.defineEditorEventsAndCommands() {
    Events(
      "onComposerChange",
      "onComposerSelectionChange",
      "onComposerFocus",
      "onComposerBlur",
      "onComposerPasteImages",
      "onComposerContextPress",
      "onComposerPasteContext",
      "onComposerPasteText",
      "onComposerContentSizeChange",
    )

    AsyncFunction("focus") { view: AgentRouterComposerEditorView ->
      view.focusEditor()
    }
    AsyncFunction("blur") { view: AgentRouterComposerEditorView ->
      view.blurEditor()
    }
    AsyncFunction("setSelection") { view: AgentRouterComposerEditorView, start: Int, end: Int ->
      view.setSelection(start, end)
    }
  }
}
