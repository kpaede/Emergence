# Emergence

**English** · [Deutsch](README.de.md)

Explore how your notes connect, develop ideas and build diagrams in Obsidian. Emergence brings these tasks together in a sidebar, so you can keep working in your note.

It grew out of philosophical concept work in a personal research vault. The relationship fields and layout are configurable; other research workflows have been less extensively tested.

## What you can do

| Your task | Where to start |
| --- | --- |
| Collect thoughts and excerpts by chapter | [**Companion Document**](#companion-document) follows your main note’s outline and offers Hierarchical Outline, EOME or Lineage for editing. |
| Understand and organize relationships between notes | [**Graph**](#explore-and-organize-your-notes) shows the current note in context, using your Breadcrumbs fields and existing links. |
| Find new connections | [**Agency**](#develop-new-connections) sends prompts and suggests concepts using your selected local model, Apple Shortcut or Codex connection. You choose which relationships to keep. |
| Draw a process, mind map or argument | [**Mermaid** and **Argdown**](#edit-diagrams-alongside-their-source) combine graphical editing with an always-visible source editor. |
| Compare four perspectives | [**Tetrader**](#tetrader) edits tetrads graphically using bold titles or Markdown headings at the same level. |
| Find notes and references | [**Search**](#find-notes-and-literature) searches note titles, aliases and tags, plus your Zotero library through ZotLit. |

The seven tabs appear in this order: **Companion Document → Graph → Agency → Mermaid → Argdown → Tetrader → Search**. Each can be disabled in settings.

## Get started

### Requirements

Emergence requires **Obsidian 1.15.0 or later**. Desktop is tested; iPhone/iPad support is experimental. See [mobile support](#mobile-support) for device limits.

Additional tools depend on what you want to use:

| For this feature | You need |
| --- | --- |
| Typed relationships in Graph and Agency | **Breadcrumbs v4**, with your relationship fields configured |
| Zotero search, references and literature actions | **ZotLit 2.2**, connected to your Zotero database |
| AI in Agency | A local **Ollama** model, a configured **Apple Shortcut**, or desktop **Codex CLI** signed in with ChatGPT |

Mermaid, Argdown and Tetrader work without these optional integrations. Graph and Search do not require a language model; ordinary note links and note search work without ZotLit.

### Install

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest stable release](https://github.com/kpaede/Emergence/releases/latest).
2. Put all three files in `<Vault>/.obsidian/plugins/emergence/`.
3. Enable Emergence under **Settings → Community plugins**. Reload Obsidian if it was already running when you copied the files.

Installation is currently manual. Release downloads also include `SHA256SUMS.txt` for checking file integrity.

### Open your workspace

Open a note, then select the network icon in Obsidian’s ribbon or run **Emergence: Open workspace** from the command palette. Emergence opens in the right sidebar.

Under **Settings → Emergence**, choose your language and enable the areas you need. The interface supports English and German, or follows Obsidian’s language. Changes take effect immediately.

## Working with Emergence

### Explore and organize your notes

Automatic companion-document associations are hidden from **Graph → Backlinks** by default. Turn off **Settings → Emergence → Graph → Hide automatic companion document references** to include them. Links you write in the companion content stay visible; Obsidian’s own backlinks are unchanged.

**Graph** places the current note at the center of its relationships. The default arrangement shows broader concepts above, narrower concepts below, similar concepts to the left and contrasting concepts to the right. Examples, references and other links have their own areas.

Map your existing Breadcrumbs fields to these areas. In the settings preview, you can change headings, positions, order and how many relationship levels to show. Your field names stay your own.

Select a note to open it, or use exploration mode to follow connections without leaving the note you are writing. Add relationships at a group heading or drag an existing relationship to another field. These edits update the corresponding note properties. When available, the view selector also offers Breadcrumbs’ own matrix and tree, ZotLit’s bibliography and Obsidian’s local graph.

Under **Settings → Emergence → Graph → Configure graph**, the preview and a permanent form share one section. Select an area in the diagram or with **Area**, including hidden areas. Field assignment, **Placement** and **Display** are separate groups; **First** and **After “…”** order visible areas at the same position. Apply changes with **Save changes**.

### Develop new connections

**Agency** is an association aid for the current note. Configure the meaning of your Breadcrumbs fields, choose the search scope for existing concepts and connect your local Ollama model. The default model setting is `qwen3.5:9b`; Emergence does not download models.

Suggestions arrive as unassigned concepts. Edit or discard them, then drag a useful concept onto the field where it belongs. You can also select its handle and then the field. Existing notes are reused; a missing concept becomes a link, without automatically creating a note. An accepted relationship can be undone.

You control the field descriptions, instructions and model settings. Suggestions can be wrong and need your judgment. Wikipedia excerpts and web search can be included explicitly as additional context.

#### Agency and Apple Shortcuts

From release **0.0.12**, **Settings → Emergence → Agency → Apple Shortcuts** lets you configure named shortcuts for **Agency** on macOS, iPhone and iPad. Select **Add shortcut**, enter the exact name from Apple's Shortcuts app and select **Add**. This saves the entry immediately and makes the shortcut available in the execution selector in Agency. An empty optional display label uses the shortcut's name; the form previews the resulting button. Existing entries have **Edit** and **Remove** actions. **Save** applies an edit immediately; **Cancel** discards the form. Shortcuts are configured by name; Emergence does not enumerate your shortcut library.

In **Agency**, switch between **Send to LLM** and **Suggest ideas**. One result is displayed above the compact bottom composer. Answers use Obsidian’s native, fileless Markdown editor: **Live Preview**, **Reading view** and **Markdown source** are available from the answer controls. Click into an editable answer to reveal its Markdown and select/copy any part. Local edits are stored separately from the received original, without creating or changing a note. The edited displayed text is used when attaching a previous answer. **← / →** navigates earlier and later results without a history dropdown or a scrolling chat transcript. Each task remembers its displayed result and input choices. A completed answer has no repeated completion label, copy button, save-as-note button or remove button; select and copy text normally. Returned images retain an explicit download action.

**Send to LLM** has a single-line prompt that grows as you type. **Enter** sends and **Shift+Enter** inserts a newline; IME composition does not submit. The draft clears after sending and is restored if preparation fails. The **+** menu optionally attaches **Selected text**, **Entire note**, or the displayed completed **Previous answer**. Web search and Wikipedia are available only in **Suggest ideas**. No note context is the default and needs no menu item. Selection and note are exclusive; the prompt is always sent with any added context. Active context is shown next to the composer and can be removed with one click. A small × appears on hover or keyboard focus (always visible on touch devices). In **Suggest ideas**, search terms and search suffixes can be edited explicitly from its **+** menu.

**Attach previous answer** is off by default and captures the text of the currently displayed answer before the new job becomes visible. Images and earlier history are excluded. It works with local, shortcut and Codex execution and is absent from idea generation. Attaching answer text alone does not pass a remote conversation identifier or promise temporary/incognito chat handling. Codex additionally supports a real conversation continuation, described below. Apple's ChatGPT account connection and settings govern remote storage; see [OpenAI’s documentation of Apple's integrations](https://help.openai.com/en/articles/9737562-how-your-data-is-handled-when-you-use-chatgpt-through-apple-s-integrations).

The compact selector on the right chooses the configured local model, a named Apple Shortcut or an enabled Codex CLI connection. **Just run shortcut**, in the **+** menu when a shortcut is selected, hides the free prompt and sends no input. This supports drawing and shortcuts with their own dialogs. It preserves the unsent draft and never attaches previous answers. Unavailable executors are blocked without a silent fallback.

**Suggest ideas** uses the same result and composer layout, with a single **Suggest ideas** action instead of a free prompt. The selected profile sits beside the model selector. Assignment fields stay above the independently scrolling concept list, so drag targets remain reachable even with long results. **+** optionally chooses selected text or the entire note, plus Web/Wikipedia context. Selecting the active note-context item again removes it. With both note items off, no note prose is sent: ideas can use the note title, field roles and explicitly enabled research sources. The note identity and validation scope are retained for later manual assignment. Edit profile prompts and connection details in general settings; only field descriptions remain below the composer. New concepts are always allowed. **Hide already connected targets** filters the returned suggestions locally, including incoming links; toggling it requires no new generation and does not discard suggestions. Advanced folder/property filters for the title catalogue remain in general settings. They shape the catalogue sent for inspiration; existing names can still be resolved elsewhere in the vault.

All executors share schema validation, title resolution, unassigned concepts, editing, rejection, manual field assignment and undo. Invalid shortcut responses retain the original output and cannot write links. Current source, field permissions, target resolution and atomic write guards are rechecked when applying an idea. A callback never automatically writes notes.

Up to 20 retained jobs are stored locally, including submitted prompts, returned outputs and review decisions. While an external idea job is pending, its captured source and validation scope are retained and removed after final response processing. Unsent drafts remain in memory. Local requests use loopback Ollama and its installed local model. Web/Wikipedia requests require explicit selection in **+**. A shortcut receives the chosen input and determines which external services receive it.

| Input | What the shortcut receives |
| --- | --- |
| No additional context (default) | Your typed prompt in `requests[0].prompt`. Works without a note, configured relationship fields or Ollama. |
| Selected text | Your additional instructions followed by the selection in the source note. An empty selection produces an error. |
| Entire note | Your additional instructions and the complete current note, including unsaved edits. |
| Suggest ideas | JSON containing model messages, response schema, field descriptions and the selected saved profile. |
| Just run shortcut (+ menu) | No input parameter, including no typed prompt. The shortcut can request its own text, drawing or other input. Works without a note or Ollama. |

Selecting **Send** or **Suggest ideas** sends the input directly, without a confirmation window. Preparation and failures appear inline. Inputs are compacted to avoid duplicating each prompt as both text and messages. Inputs that fit the URL handoff are URL-encoded; very large inputs are copied automatically to the clipboard to avoid an oversized URL. Clipboard failure prevents the launch. **Just run shortcut** does not read the note or clipboard. Results return through Apple's documented [x-callback-url protocol](https://support.apple.com/guide/shortcuts-mac/use-x-callback-url-apdcd7f20a6f/mac), without using the clipboard for the return.

The **Suggest ideas** mode uses your current note, selected relationship fields, descriptions, analysis profile, candidate scope and enabled Wikipedia/web context. It prepares the normal request without contacting Ollama. Profile instructions are included in the prepared messages. Response schemas and profile instructions are preserved; the native Shortcuts handoff sends them in the ready text prompt without a duplicate `messages` array. The receiving shortcut chooses how to process the JSON; Emergence displays the returned result in Agency; inserting or saving content into the vault remains an explicit action.

The JSON has schema identifier `emergence.field-ideas.v1`, `source` metadata (`vault`, `path`, `title`, `uri`), `model` options (`name`, `temperature`, `think`) and a `requests` array. Each request includes `prompt` (a ready-to-use text prompt), `format` (the JSON response schema), `maxTokens`, `fields`, `titleMode` and `estimatedTokens`. Multiple requests can be necessary for the configured fields. `contextWindow` describes the prepared context; `localContextWindow` records your Ollama setting. Normally `preparation` is `same-as-local`. If the source exceeds that local context, it becomes `full-source-for-shortcut`: the full source is prepared with an expanded context budget instead of requiring a local model summary. The receiving shortcut must support that context or handle it itself.

All input variants except **Just run shortcut** use the same JSON envelope, so the receiving shortcut can keep the same actions when you switch between a typed prompt, a selection or the whole note. Use **Get Dictionary from Input** with **Shortcut Input**, then **Get Dictionary Value** with key `requests`. Iterate that list using **Repeat with Each**, read `prompt` from each repeat item and pass that text to **Use ChatGPT** or another text-based model action. The prompt contains the role instructions and context; the native handoff omits the duplicate `messages` array. Reading the JSON alone does not call a model. Apple's [dictionary documentation](https://support.apple.com/guide/shortcuts-mac/use-dictionaries-apd43b69f337/mac) explains parsing JSON input.

Simple prompt, selection, note and note-link inputs use schema `emergence.agency-request.v1` with an `input` kind and a `requests` array. Each request includes a ready text `prompt`. The prepared Suggest ideas request retains its existing `emergence.field-ideas.v1` schema and full model options. In both formats, read `requests` → repeat → `prompt`. **Just run shortcut** still sends no input parameter at all. Return callback metadata is available at the top level in both envelopes. A shortcut expecting raw text directly from Shortcut Input must extract `requests[0].prompt` first.

For the **Apple Intelligence / Siri Use ChatGPT** action ([Apple’s output-type documentation](https://developer.apple.com/videos/play/wwdc2025/260/)), expand its options using the blue arrow and select **Text** as the output type. Idea requests explicitly ask for one JSON code block containing `{"ideas":[...]}`; several repeat results may be combined with newlines. Emergence validates the result with the same idea parser used locally. A callback with no textual output is reported as an empty return, separately from invalid idea JSON.

Finish the shortcut with **Stop and Output**, selecting the actual response (or the combined repeat results) as its output. Remove the shortcut's own **Copy to Clipboard** and **Show Result** actions if you want to handle its response entirely in Emergence. Choose **Do Nothing** for the fallback when there is no output destination. See Apple's [shortcut completion guide](https://support.apple.com/guide/shortcuts-mac/shortcut-completion-apda9578f70f/mac).

#### Codex CLI with a ChatGPT account

On desktop Obsidian, enable **Codex CLI** in **Settings → Emergence → Agency → Model → Models and connections**. Install the official CLI and sign in with `codex login` using your ChatGPT account. Enter `codex` when it is on Obsidian’s PATH, or select its full executable path; this field takes no shell arguments. **Check Codex connection** checks the account type and lists available models without submitting a prompt. Leave the model empty to use the CLI default. The integration uses the official [Codex App Server protocol](https://developers.openai.com/codex/app-server) over local standard input/output. Emergence does not read or store account tokens and does not substitute an API key connection.

Select **Codex** in Agency to send ordinary prompts or generate ideas. For **Send to LLM**, **+ → Continue conversation** continues through the currently displayed completed Codex answer, including earlier conversation context. This is independent of **Attach previous answer**, which copies only the displayed answer text into a new request. The two choices are exclusive. When paging to an older Codex answer, a new branch starts through that answer; later turns are excluded. Without continuation, each prompt starts a new conversation. Idea requests always use isolated ephemeral threads and the normal structured validation/review pipeline. Codex receives a compatible output schema; unsupported server-side uniqueness constraints remain enforced by the original local validator.

Codex text streams into the same result area. Requests can be cancelled, and failures retain any answer already received. Ask explicitly for an image to use the CLI’s native image-generation tool; available tools depend on your CLI version, account and service. Returned raster images are previewed in Agency and are saved into the vault only with the download action. Images that arrive as a file reference without usable image data produce a clear error. External image URLs are not fetched. Text and image size limits also apply to Codex.

This executor starts a short-lived local CLI process only for an explicit connection check or submitted job. It uses a dedicated hidden working directory inside the plugin folder, disables shell/command tools, connected apps, configured MCP servers, hooks and delegation, and sets read-only sandboxing. These settings apply only to this child process/thread; your own Codex configuration is not modified. Submitted prompts, selected context and continued conversation history are sent to OpenAI under the CLI account. Persistent ordinary conversation history is also managed locally by Codex outside Emergence; clearing the plugin’s result history does not remove Codex’s own history. This desktop connector does not run on iPhone/iPad; Apple Shortcuts remains available there.

#### Results, progress and images

Agency shows one job for each launch: preparing, awaiting response, partial response received, completed, failed or cancelled. The waiting state means that Emergence is waiting for the shortcut's callback; it does not inspect the external model or infer token progress. Job metadata and received results are stored locally in the plugin's `data.json`, so pending callbacks can be matched after an app restart. The result history retains up to 20 jobs. Closing the Agency tab does not stop an Apple shortcut; its later callback can still be received.

Text responses support native Markdown reading/editing and partial selection for normal copying. There are no copy-all, save-as-note or delete-result buttons in Agency. Returned images are previewed locally. **Save image** writes a new, non-overwriting file using Obsidian's attachment location for the source note. Nothing is automatically inserted into a document. External image URLs are not fetched.

Apple's success callback returns the shortcut's **textual** output. To return an image, the shortcut must output either a raster data URL (`data:image/png;base64,...`, without base64 line wrapping) or this JSON envelope:

```json
{
  "schema": "emergence.shortcut-result.v1",
  "text": "Optional accompanying text",
  "images": [
    {"name": "Sketch.png", "dataUrl": "data:image/png;base64,..."}
  ]
}
```

PNG, JPEG, GIF and WebP are supported; SVG is not. A raw image/file object cannot be transported by the textual callback unchanged. Large images should be saved by the shortcut to a shared folder **inside the vault**, then referenced with a relative vault path instead of `dataUrl`: `{"name":"Sketch.png","path":"Shortcut inbox/Sketch.png"}`. That file must already be readable in Obsidian when the callback arrives; iCloud sync can delay availability. No files outside the vault are read. Callback URL length is platform-dependent, so file references are preferable to large base64 images. Incoming results are limited to 8 million characters, 8 images per result and 5 MB per image; total stored job data is limited to about 12 million characters. Oversized or invalid results appear as errors rather than being silently truncated.

Success, error (`errorMessage`) and cancellation use the normal `x-success`, `x-error` and `x-cancel` callbacks. Matching requires the random job identifier and token generated for that launch. The input JSON also includes `callbacks.partial` and `callbacks.progress` for shortcuts that explicitly send intermediate updates. Append URL-encoded `result` to a partial callback, or `message` to a progress callback; an optional monotonically increasing `seq` prevents duplicates and out-of-order updates. Finish normally to send the final output. Normal Apple callbacks provide a final result, not live token streaming.

### Edit diagrams alongside their source

**Mermaid** and **Argdown** show the diagram and syntax-highlighted source together. Selection is linked in both directions. Work in the sidebar or full screen, and undo or redo graphical and source edits together.

**Mermaid** is for flowcharts and mind maps. Drag to connect elements or create a connected node, double-click to edit labels, and use compact tools for shapes, colors and nested subgraphs. Rendering and automatic layout come entirely from Obsidian’s integrated Pele. Other Pele diagram types are available through examples and source editing; the graphical editing tools currently support flowcharts and mind maps.

**Argdown** is for statements, arguments and their relationships. Add supporting reasons, attacks or undercutters by dragging from an element. Organize the map into nested groups. To work on premises and conclusions, open an argument’s reconstruction in its own view with the matching source. Showing that reconstruction in the main map is a separate choice. Layout and presentation use Argdown and Graphviz.

<details>
<summary>Templates, saving and Markdown support</summary>

Both editors share a **New** menu with built-in examples, previews, favorites and reusable templates. Add your own templates, or choose a vault folder containing Markdown notes with diagram code blocks.

**Saving:** A new diagram is a draft until you select **Insert into note**. To edit an existing diagram, use the pencil beside its rendered code block or the editor command for the block at the cursor. Changes then save automatically to that particular block, even when the note contains several diagrams. Insert or save drafts as templates before unloading the plugin; uninserted drafts are held in memory.

**Markdown:** Label dialogs offer Obsidian’s Markdown preview. The diagram itself follows the formatting and link support of Pele or Argdown; it does not support every Obsidian Markdown extension. The source editor remains available for syntax without a graphical control.

</details>

### Tetrader

The **Tetrader** tab edits tetrads using the original butterfly diagram. Open a tetrad using the pencil at the diagram edge or **Edit tetrad at cursor**. Click the title, a core text or a paragraph to edit it directly with native Obsidian link completion. Enter inserts a line break; Ctrl/Cmd+Enter or leaving the field applies; Escape cancels. Titles remain single-line. Text editing needs no dialogs or individual edit buttons.

The editor starts with replaceable “Enhances”, “Reverses into”, “Retrieves” and “Obsolesces” core texts and a “Gloss” in every wing. All fields are editable independently from the start. **New tetrad** and **Insert into note** remain separate actions. Starting another uninserted diagram keeps the previous content available through Undo. **Insert into note** inserts it at the cursor in the open Markdown note; subsequent edits save there automatically. The **Create a new tetrad in the editor** command opens this entry point directly. Before insertion, the header identifies the target note and says **not inserted yet**.

Click an insertion line to add a paragraph; its full width is clickable with a hit area at least 24 pixels high. Use **+** at the outer end to add the next paragraph. Empty new input closes without an error; clearing an existing gloss removes it. Clearing a core restores its basic law text without promoting a gloss. Upper wings grow upward; lower wings grow downward. Entries appear without list markers in the diagram. Existing paragraphs stay directly editable. Hover between existing paragraphs to insert another paragraph, or drag complete entries by the handles following the hovered text line on its left and right, including between wings. Click a handle or Ctrl/Cmd+click to select paragraphs; Shift+click selects a range. **Delete** or the delete button removes the selection. As in the original Tetrader, line breaks stay within the same paragraph; a blank line starts another gloss. Upper wings reverse whole paragraphs while preserving their internal line order. Visible lines wrap automatically and progress diagonally outward in each quadrant, even when a paragraph occupies one source line. Additional paragraphs receive paragraph spacing. Shaping and automatic wrapping never rewrite the saved text. Insertion handles add no vertical spacing. Existing Markdown list items retain their descendants as one movable unit. Undo, redo, appearance and full screen are available in the toolbar.

Drag handles remain reachable while editing. Their hit areas meet the text edge, and pressing a handle locks its position. After **Escape**, arrow keys navigate between text entries: left/right crosses to the corresponding entry, while up/down follows the visible order. Quadrants are not focus targets. Focus and selection are indicated on the text instead of rectangular block areas.

When moving an entry, a single line marks its insertion position. Both adjacent paragraph halves and their gap resolve to the same position. An active text edit is accepted before the move, while its drag handle remains mounted.

In **Settings → Emergence → Tetrader → Format of new tetrads**, choose bold section titles or headings with one to six `#`. This preference applies to new diagrams in the editor and the insert command. Existing diagrams keep their format in the file. All four section titles within a diagram must use the same format and heading level. The sections remain Enhances, Reverses into, Retrieves and Obsolesces. English aliases and German equivalents Verstärkt, Kehrt um in, Holt zurück and Verdrängt are recognized. Appearance settings provide the same visible labels in the diagram and editor.

In **Settings → Emergence → Tetrader**, **Legend position** places the legend below the diagram on the left or right, or hides it. The default is bottom right, as in the original Tetrader. **Center display** independently offers no center content, labels or a legend. The toolbar's appearance button changes these same global settings for the editor and rendered notes.

Example with bold section titles:

```markdown
> [!tetrad] Internet
>
> **Enhances**
>
> Communication with [[Media theory]].
>
> **Reverses into**
>
> Permanent availability.
>
> **Retrieves**
>
> Community across distances.
>
> **Obsolesces**
>
> Some location-bound forms of communication.
```

The first paragraph is the core statement; further paragraphs are glosses from the center outward. The original arrangement is retained. Both formats remain ordinary Markdown within a callout: Obsidian recognizes their links and embeds. Section changes are validated before acceptance and, when bound to a note, saved before the normal diagram view returns. Write conflicts protect external changes; reopen the current tetrad from its note. No recovery or draft copies are created. Previously saved custom callout identifiers remain readable; the old pattern-management interface is no longer offered.

The standalone Tetrader plugin is not required. Rendering is based on Tetrader 0.2.3, commit `77a502800ccc924ece5b6c027ca1b99794205b45`; its license is in `third-party/Tetrader-LICENSE.txt`. No network requests are added.

### Companion Document

Open a main document to use its outline in the companion tab without creating a companion file. The outline provides heading navigation, cursor following, section sizes, character targets and position markers. Per-document rules and targets are stored in the plugin data. Select **Document actions → Create companion document** to start collecting entries; the outline itself shows no creation prompt while you write. A companion already associated with this main document opens automatically.

The **Companion Document** tab collects entries alongside a main document’s headings. The feature never adds IDs, frontmatter or automatically changed headings to the main document. Open the main note and select **Create companion document** in the tab or command palette.

**Free thoughts** is included in both storage layouts, so you can collect an independent outline first. Entire thoughts, including all descendants, can later be dragged onto a source heading and back to **Free thoughts**. Hierarchical Outline also offers **Assign to a heading…** in the entry menu. Heading sections and chapter files are created on the first assignment; a faint zero with a dashed frame marks an uncreated target. A normal zero marks an existing empty section. Each move supports undo and redo. The **Free thoughts** entry stays fixed below the scrolling outline and accepts drops back into the free area. **Document actions → Hide free thoughts / Show free thoughts** controls its visibility, saved in the companion file (the central index in chapter-file mode). Existing companions can gain a free area through **Document actions → Add a free thought area**, retaining their existing notes and assignments.

The companion follows the active Markdown document, including switching between already open tabs. The header does not repeat the already open main document’s name. An explicit companion selection is remembered for each main document during the session. Choosing or creating a companion does not pin the panel; use the pin explicitly to hold a document. You can create several independent companions for the same main document and switch between them. With a companion open, use **Create another companion document** and **Select another companion document** in the document menu. These actions have no duplicate header icons. The document menu lists companions with connection metadata; ordinary Markdown notes are not converted automatically. Deleted, missing or malformed files offer creation, selection and another check after restoration. Missing section files are never automatically replaced with empty files. If the main document is missing, entries stay readable and a replacement main document can be selected. Unsaved edits to a missing companion are rejected; no recovered copies are created.

Choose the file layout when creating a companion: **All chapters in one companion file** or **One file per chapter**. Choose it once in the creation dialog, including when general storage defaults are selected. Existing companions display their saved layout beside the **Entry view** selector; the new-document choice does not convert existing files. Frontmatter stores the layout in `emergence-storage.mode` (`document` or `sections`), with `emergence-companion-role` identifying shared files (`document`), chapter overviews (`index`) and chapter files (`section`). Chapter files link to their overview through `emergence-parent-companion-id`. Unambiguous older files without an explicit role remain readable; conflicting metadata stops reconciliation.

In **Settings → Emergence → Companion Document**, choose creation defaults: one shared companion file or one file per heading, stored beside the original, in a fixed vault folder, or in a named subfolder beside the original (default: `Companions`). When creating a pair, choose **Use general defaults** or **Customize for this document**. The resulting location is saved per pair; later default changes apply to new pairs. Missing folders are created. With section files, an extra Markdown index stores the outline, file links and assignment metadata; entries live only in the section files. Heading renames keep file names stable. Relative storage follows source-folder moves; a fixed folder stays in place.

The chapter navigation uses Obsidian’s heading metadata and live editor syntax tree, with native Outline theme classes. It follows the writing cursor; the crosshair toggles this behavior. Entries stay separate from the chapter tree. The **Entry view** selector sits directly after the outline in the editing area and offers the installed **Excerpt Outline Mindmap Editor** and **Lineage** in the same panel. **Hierarchical Outline** needs no other plugin. It shows complete sibling texts between short parent and child previews, with arrow-key navigation, Enter to edit, Markdown editing, task checkboxes and subtree moves. Ctrl/Cmd+←/→ adds siblings and Ctrl/Cmd+↓ adds a child, as in EOME. ↑/↓ selects the previous/next entry at the same level; ← selects its parent and → its first child. A click selects an entry; a double-click opens the editor with the caret at the clicked text, including formatted Markdown. Shift+click and Shift+↑/↓ select a range; Ctrl/Cmd+click toggles individual entries, and Ctrl/Cmd+A selects the entries at the current level. Copy, cut, delete and drag apply to the selected subtrees together. Cut retains the originals until paste; paste adds them as children of a single selected destination and keeps the pasted roots selected. Each group operation can be undone in one step. Enter retains EOME’s select-all editing behavior. A visible right arrow before the right-hand drag, checkbox and menu controls opens child entries. Cards without children need no arrow or reserved space; the other controls stay aligned. New entries are edited directly at their insertion position. Add and drop use the same divider-aligned boundary, with a larger clickable area around the line. Drop entries onto the free area below the list to append them at that level, retaining their complete subtrees. A marker identifies the target; undo restores the original structure. The editor starts at one line and grows with the text, with confirm and cancel icons in the same row. Escape also cancels when either action has focus; an open link suggestion closes first. **Hide checked** hides completed branches while keeping checked ancestors that connect open descendants. In the editor, Enter saves outside lists; Shift+Enter inserts a line break. Link completion comes directly from Obsidian. Escape cancels. Entries use plain indented Markdown; only chapter headings carry stored identifiers. Failed reader edits are rejected and the current file is shown; no recovery document is created. All three views use the same companion files. **Hierarchical Outline** is the default and appears first. Change it under **Settings → Emergence → Companion Document → Default view**. Explicit choices saved for an individual companion remain in effect. Disabled plugins have an activation button. The main tabs remain in one horizontally scrollable row; each editor provides its own search and editing controls below the chapter navigation.

In **Hierarchical Outline**, hover between entries or at either end of the list to reveal a full-width insertion line. Clicking it adds an entry at the same level. Drag and drop uses the same boundary from either neighboring entry. Completed entries also have a strikethrough; necessary ancestors remain available when completed entries are hidden.

**Configure outline** is available when creating a companion and in its document actions menu. Enter one exact heading title per line under **Excluded headings**. Matching is case-sensitive and independent of heading level. Excluded headings remain visible for source navigation with their normal subheadings; they create no new companion sections or chapter files. Existing notes in subsequently excluded sections remain accessible under **Unassigned entries** and reconnect when the exclusion is removed. Existing files are retained.

Markdown task checkboxes in the main document (`- [ ]` and `- [x]`, including nested, ordered and quoted tasks) appear as clickable lines in the outline, with or without a companion document. Select a line to jump to the task. Tasks in code, comments and document properties are excluded. The line’s position within the preceding outline row follows its relative text position in that section; task text contributes to the section length. Lines add no heading rows or companion sections and support keyboard navigation. Open tasks are shown by default. Under **Settings → Emergence → Companion Document**, enable **Show completed checkboxes** to include checked tasks and choose separate colors with the color pickers for open and completed tasks. Position updates after text edits follow the configured refresh interval. Special heading titles such as “Bin hier” are now ordinary headings; saved legacy marker names no longer hide headings.

Markdown and wiki links in outline headings display only their visible label as plain text. Source heading text and navigation targets remain unchanged.

The rules belong to this companion, including all its chapter files. They are stored only in the central companion file’s frontmatter, for example:

```yaml
emergence-outline:
  ignore:
    - References
```

Optional **Section sizes in the outline**, under **Settings → Emergence → Companion Document**, adds character counts and comparison bars to the main document’s headings. It defaults to **Off**. Choose **Section text only** or **Include subsections**. A fixed-width meter fills from right to left beneath each character count. Entry counts use a separate numeric badge; the page icon opens the chapter file. The header shows the whole document’s count.

Click the total count or use **Document actions → Character target** to set an optional target for this companion. A compact progress bar uses that target as its fixed denominator; the actual count remains visible even when it exceeds the target. Leave the input blank to remove it. Only an enabled target adds `emergence-character-target` to the companion frontmatter (the index in chapter-file mode). It never changes the main document or chapter files. A configured target shows the total even with section sizes off.

**Count whitespace** and **Count footnotes** apply to all these counts and bars. Both default to **On**, matching Obsidian’s full source-length count. Turning whitespace off also excludes tabs and line breaks. Turning footnotes off excludes definitions, their references and inline footnotes `^[like this]`; code and unresolved references remain text. Filtered counts share a cached source index and reuse the Markdown tree after edits. Companion entry edits and drops do not rescan the main document. No counting metadata is written to Markdown.

Drop text, multiline excerpts, URLs or Obsidian file references onto an outline heading to append a root entry to that companion section. Local Obsidian file URLs become ordinary Markdown links through Obsidian’s link generator. Dragging an existing Hierarchical Outline or embedded EOME entry moves its complete subtree. The target heading receives keyboard focus; Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z undo and redo the document operation there. Entry changes update the existing outline rows and counts without rebuilding the chapter tree. External text/HTML drags show feedback immediately on entering a heading, card or insertion boundary, without waiting for the browser’s next dragover event. Drop feedback remains visible on a selected heading; pending saves stay marked until the normal durable write finishes. Counts and entries change only after saving. Immediate undo waits for the pending drop.

The outline appears from the index before chapter contents finish loading. Display refreshes reuse the confirmed in-memory revision; file and editor changes invalidate it. Cold chapter reads use Obsidian’s cache with at most eight concurrent reads. Mutations still read and validate the current files, and the atomic write checks the expected contents again. After a successful save, the views reuse the confirmed written bytes without rereading the entire bundle. External changes, deletions and write conflicts remain checked. On desktop, opening a companion also prepares its referenced files with two read-only background requests. A third slot prioritizes the hovered heading. This makes cloud-backed placeholders available before the first edit; the outline is shown independently. Preparation stops when the view closes. It uses no polling, creates no extra files, and keeps all saves on the same conflict-checked Vault transaction. External drags hold the companion surface stable, including reads already in flight. Hidden graph/search tabs update when opened; automatic graph refresh requests wait for the drag to end.

In **One file per chapter** mode, the outline shows **File missing** or **Check file** beside affected chapters. Each file button opens that chapter’s Markdown in an Obsidian tab and reuses an existing tab. The button is disabled for missing files. Missing or unreadable chapters do not block the rest of the outline or editing available chapters. Heading changes continue to reconcile; unavailable files are never treated as empty or automatically recreated. Restored files are read again. For a missing file, the view offers **Select existing file** or **Create new empty chapter file** using the stored location and naming pattern.

Both original views retain their native appearance and the active Obsidian theme. Emergence constrains the embedded viewport and control sizes. They use the installed plugins’ registered components, including their original text editors, keyboard navigation, subtree operations and undo controls. EOME’s checkbox controls are enabled on hover by default and remain configurable in its settings. No working copy or additional workspace leaf is created. Native view options are kept locally per section. The main document is never given to either editor for writing.

New companion sections use EOME’s version-2 Markdown convention: structural tabs identify entries, and two extra spaces identify continuation lines. Paragraphs, internal lists, quotations, headings and code belong to a single entry unless an actual child node is created. Existing legacy sections are projected according to their old hierarchy and receive the new format when a changed section is saved. Unsupported legacy prose stops that conversion for review. Unedited sections retain their original text. The file-boundary grammar is adapted from EOME (MIT; `third-party/companion-outline-LICENSE.txt`).

Inside Emergence, the Lineage adapter transfers complete contents through its native node model and serializes that model without trimming card text. This preserves leading/trailing whitespace and code containing section-comment examples. This adaptation applies to the embedded view; standalone Lineage retains its own format limitations. Conflicting writes are rejected and the actual saved contents are reloaded. Switching views waits for EOME’s active edit to finish.

EOME and Lineage remain separately installed original plugins. Emergence does not require a locally modified build. The shared companion format follows EOME’s multiline Markdown format; Lineage is connected through its native node model. Required editor capabilities are checked when loading. If a plugin version is incompatible, the companion file remains accessible as Markdown.

Display difference: Lineage 0.8.5 can collapse entered paragraphs outside edit mode in the tested configuration. Stored text remains intact. Emergence retains the original text rendering; entry hierarchy and Markdown storage are independent of this display behavior.

Both entry views follow the Obsidian theme, including text editors and new entries. Shared initial typography, compact cards and 100 percent starting zoom are applied once as local native options; later explicit changes are retained. Drag the outline divider or use its arrow keys to resize it. Wide views place the outline beside the editor. The [presentation contract and integration boundary](docs/companion-presentation.md) describe ownership and the remaining version-specific interfaces.

A reverse index rebuilt from companion YAML and Obsidian’s metadata cache finds companions when the main document is opened, even after restarting. It does not depend on the backlinks pane or add metadata to the main document.

The main-document link is stored in companion YAML as `emergence-main-document`. Stored section IDs appear only in companion files. Individual entries have no stored identifiers; their working references exist only for the current session. Synchronization uses editor/file events, coalesces heading changes and performs no polling while idle. Ordinary paragraph typing does not write companion files. Ambiguous or missing sections retain their entries under **Review assignment**; assign them to a current section or keep them without one. Removed or duplicated section IDs stop automatic reconciliation until the assignment is corrected.

Concurrent edits protect the external version. An outdated change is rejected with an error and the actual saved version is displayed. No view drafts or export copies are created. Multi-file operations use a local recovery journal. **Try recovery** rolls back completed steps only when it can protect newer external changes. When recovery conflicts, the dialog shows the previous and planned file contents. After reviewing them, you can explicitly keep the current state without overwriting files. This is not a cross-device filesystem lock; cloud conflict copies still require review.

The document’s **…** menu contains **Open companion file**, which opens the selected section file in section mode, and **Reconnect document**. Editing happens directly in the companion workspace. EOME and Lineage remain separate plugins; their installed views are optional. The adapters were verified with EOME 0.2.5 and Lineage 0.8.5; EOME 0.2.3 or later is required. EOME 0.2.5 hides structural heading creation in the embedded view through its public, instance-local capability; standalone views keep that action. Markdown headings within entries remain editable. Emergence adds no network access.

### Find notes and literature

**Search** finds notes by title, alias and tag. With ZotLit, it also searches your available Zotero libraries, including group libraries. Results are separate from the candidate scope used for Agency.

Open a note directly or explore it in Graph. Literature results use ZotLit’s citation formatting and provide actions for the library entry, literature note, Zotero item, attachment, cited location and citekey. Some actions depend on available metadata. Formatting references not already cited in the current note may require Zotero to be running with its local API enabled.

## Mobile support

Release **0.0.12** enables mobile loading, with iPhone and iPad prioritized. This is experimental support: a browser-targeted build and startup isolation check pass, but interaction on physical iPhone/iPad hardware has not yet been verified. See Obsidian's [mobile development guidance](https://docs.obsidian.md/plugins/mobile).

The build targets Safari 16.4+ and avoids mandatory Node/Electron dependencies. Desktop file preparation is skipped on mobile. Workspace buttons have larger touch targets, reader controls stay visible without hover and plugin text inputs use a mobile-friendly font size. These adjustments are scoped to Emergence's own interface.

Remaining device checks include touch dragging, double-tap editing, on-screen keyboard/focus behavior, embedded views supplied by other plugins, and large Graphviz/WASM diagrams with limited mobile memory. Some desktop controls still assume dragging or hover. Use menu actions where available; full mobile feature parity is not yet established. Android has not been device-tested.

The Ollama endpoint remains loopback-only: `localhost` on an iPhone or iPad refers to that device, not your Mac. A Mac-hosted model therefore is not reachable through the existing setting. Configured Apple Shortcuts can run independently of Ollama and can supply their own input or processing.

After `npm run build`, run `npm run mobile:check` to verify both a browser build and the production plugin entry with iOS platform flags, no Node globals and no desktop filesystem access. This check covers module loading, not the complete Obsidian lifecycle or device interactions.

## Privacy and storage

Graph, note search and diagram editing work locally. AI requests use the executor you explicitly select: local Ollama, an Apple Shortcut or desktop Codex CLI. The submitted prompt and selected context are passed to that executor. Shortcuts determine which external services receive the data; Codex sends it to OpenAI under its ChatGPT account. There is no telemetry or automatic cloud-model fallback. Web search and Wikipedia are opt-in sources for idea generation.

Wikipedia and DuckDuckGo are optional external sources. Enabling them sends the chosen search term to the respective service, not your note text. DuckDuckGo result pages are queried; linked websites are not automatically opened. Literature formatting can contact Zotero’s configured local API.

Configured Apple Shortcuts receive the prompt and context currently selected in Agency when you select their button. There is no additional confirmation window. The prompt is automatically combined with the selected context. With Just run shortcut, neither the prompt nor note content is passed. Large inputs are copied to the system clipboard by the corresponding action; previously copied content is replaced. Shortcut names and optional button labels are stored in settings. Prompt drafts and runtime input choices are not saved to disk. Job metadata and received text/image responses are stored locally in plugin data until removed or evicted from the 20-job history; responses become normal vault files only when explicitly saved. Shortcuts can contact services or apps according to their own actions; inspect the configured shortcut before sending note text. Existing Wikipedia/web opt-ins also apply when preparing a Suggest ideas request.

Accepted relationships and inserted diagrams live in your notes. Settings, template preferences and the relationship change journal are stored in the plugin’s `data.json`. Templates can also live as Markdown notes in your chosen vault folder. Search results and uninserted diagram drafts are temporary. Agency retains up to 20 jobs and their review decisions locally.

Under **Settings → Emergence → Companion Document**, you can choose whether completed task markers are shown, set separate marker colors, choose excluded headings for newly created companions, adjust the minimum position-update interval and set an optional character target. Existing companions keep their own rules and target; global defaults never overwrite them.

## More detail

The detailed documentation below is currently in German:

- [Settings, Graph layout and template folders](docs/PREFERENCES.md)
- [Argdown editor: usage and supported features](docs/ARGDOWN_EDITOR.md)
- [Argdown guide coverage and remaining limitations](docs/ARGDOWN_GUIDE_AUDIT.md)
- [Validation and compatibility notes](docs/VALIDATION.md)

See the [changelog](CHANGELOG.md) for release history. Integrations with other plugins depend on their available interfaces; the validation notes describe the tested versions and known limits.

<details>
<summary>Build from source</summary>

Use Node.js 22.12+ in the supported 22.x or 24.x LTS lines and npm. To build the released version:

```sh
git clone --branch 0.0.12 https://github.com/kpaede/Emergence.git
cd Emergence
npm ci
npm run build
```

Copy `main.js`, `manifest.json` and `styles.css` to the plugin folder described above. For development, use `npm run dev`; run `npm test` and `npm run lint` to check changes. Native UI checks additionally require a running Obsidian development vault with its CLI enabled.

</details>

License: [Zero-Clause BSD](LICENSE). Component licenses and notices are included in [third-party](third-party/).
