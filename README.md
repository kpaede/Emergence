# Emergence

[English](README.md) · [Deutsch](README.de.md)

Emergence brings tools for writing, connecting ideas and developing arguments into Obsidian. Work beside your notes with a knowledge graph, companion documents, language models and editable diagrams. The interface follows your Obsidian theme.

## Start here

**Requires Obsidian 1.15.0 or later.** Desktop is the verified platform. Mobile support is experimental; see [Platforms](#platforms).

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/kpaede/Emergence/releases/latest).
2. Place them in `<Vault>/.obsidian/plugins/emergence/`.
3. Enable Emergence under **Settings → Community plugins**. Reload the plugin after updating.
4. Open a note, then run **Emergence: Open selected views** from the command palette with Cmd/Ctrl+P, or select the network icon in the ribbon.

Installation is currently manual. Release assets include `SHA256SUMS.txt` for checking file integrity.

## Arrange your workspace

Each area has its own native Obsidian tab and sidebar icon. You can close it, move it into the main workspace or another tab group, and show several areas side by side. There is no additional tab bar inside Emergence.

| View | Use it to… |
| --- | --- |
| [Companion Document](#companion-document) | Collect thoughts and excerpts along a document’s outline. |
| [Graph](#graph) | Explore your notes and their relationships. |
| [Agency](#agency) | Send prompts to a language model or generate concepts to connect. |
| [Mermaid](#mermaid) | Edit flowcharts and mind maps in source and diagram form. |
| [Argdown](#argdown) | Build and reconstruct arguments and argument maps. |
| [Tetrader](#tetrader) | Develop four perspectives on a subject in a butterfly diagram. |
| [Search](#search) | Find notes and Zotero literature. |

The shared command opens **Companion Document, Graph and Agency** by default. Change that combination under **Settings → Emergence → Open together**. Existing tabs are reused in their current positions; disabled features are skipped. The other views remain available through their individual commands. Opening a combination does not close other tabs.

Closing a view retains its unsent prompt or diagram draft in memory for the current plugin session. Reopening restores diagram undo/redo history too. Obsidian saves tab placement; unsent prompts and diagram drafts are not written to the workspace layout file. Closing Agency does not cancel submitted model jobs.

## Companion Document

Keep the main text open while collecting thoughts beneath its headings. Open **Companion Document**, select **Create companion document**, and choose either one companion file for the document or one file per heading. Storage location and outline rules are configurable when creating it and in settings.

The outline follows the active writing document and cursor. Select a heading to work with its associated entries. Markdown task checkboxes in the main document appear as clickable position markers, even without an existing companion file. Settings control whether completed tasks are included and provide separate colors for open and completed tasks. These markers read the main document; they do not change its checkbox appearance or layout.

Select a heading with a faint zero, then choose **Start a section note** to create its section or chapter file. You can also drag entries from **Free thoughts** onto a heading. Headings excluded by outline rules stay available for navigation only.

**Hierarchical Outline** is the built-in entry editor. It supports Markdown, links, task checkboxes, keyboard navigation, selection, subtree moves and undo. Choose **Mind map (EOME)** or **Argument workshop** under the companion view selector to edit the same section. The workshop’s side panels start collapsed in the companion view. Expand **Building blocks** or **Outline, essay and check**, or use the companion’s fullscreen control. You can preview the conversion to multiline outline format before saving. Edits are saved to the companion section.

Both full EOME editors are also available for ordinary Markdown notes from the file menu and command palette, including embeds and exports. Emergence includes EOME. The additional **Lineage** view requires the standalone Lineage plugin. [Sharing changes with EOME](docs/EOME.md)

Use **Insert argument diagram as code block** to store the diagram in the note. Hover over the `emergence-argument` block and select the pencil to open the workshop in a separate tab with a fullscreen option.

[Argument workshop syntax](vendor/eome/docs/argument-workshop/notation.en.md) · [Example](vendor/eome/docs/argument-workshop/freedom.md) · [Test report and limitations (German)](docs/EOME-VALIDIERUNG.md)

Entries can include thoughts, excerpts and their source references. Reordering entries preserves their subtrees. The document menu provides storage, outline and file-opening actions. File conflicts are checked before changes are saved; existing files are not silently replaced or recreated.

More: [Hierarchy reader](docs/hierarchy-reader.md) · [Companion documents](docs/companion-presentation.md). These detailed guides are currently in German.

## Graph

Under **Settings → Emergence → Graph**, select a content group directly in the layout. The current note sits between broader concepts above, narrower concepts below, similar ideas on the left and contrasting positions on the right. Moving a group changes its position and preserves the relationship.

Use **Add content group** to add Breadcrumbs relationships, frontmatter link fields, Obsidian Bases or Markdown. Unassigned link properties appear under their own names. Select individual Breadcrumbs fields or reference a field group by name.

**Connection depth** applies to the whole group. **1** shows direct results and remembers the previous depth. Paths can follow several Breadcrumbs fields together or stay within each field.

Bases and Markdown appear below the matrix. Choose a Base file and view or enter Bases syntax directly. The compact list uses Obsidian’s query results. A direct Base uses the graph note for `this`. In an embedded note, a Base uses that note instead. Only use trusted Markdown because enabled extensions can process embedded blocks.

Use the **Back** and **Forward** arrows above the matrix to revisit notes in the graph, even when exploration is off. Your writing note stays open. Use the crosshair to return to it. Each graph view keeps its own history until you close it.

Select a note to open it. Exploration lets you follow connections while keeping your writing note open. Add a reviewed relationship through a group heading, or move an existing relationship to another field by dragging it. These actions change the corresponding note properties.

Drag a concept by its handle onto a highlighted group. If the group has several destination fields, select one after dropping. Press **Esc** to cancel a drag.

Select **Backlinks** to hide duplicates. Select **Tags → Show in graph** to display the tag row. Leave **Visible tags** empty to see all tags from properties and note text, or enter a list such as `#Work, #Place/Berlin` to include those tags and their descendants. In `#Work/Film`, select **Work** to open the parent tag or **Film** to open the full path in [Notebook Navigator](https://github.com/johansan/notebook-navigator). Select **+** or a gap between tags to insert a tag into the displayed note. Double-click or press **F2** to edit the full tag. The small **×** removes a tag from the `tags` property. Tags in other properties can be renamed in place. A lock marks tags that must be edited in the note body.

The basic graph also works with ordinary Obsidian links. Breadcrumbs supplies additional relationship semantics. Depending on installed plugins, the view selector can include the native local graph, Breadcrumbs views and ZotLit’s bibliography. Automatic companion-document association links are hidden from Emergence’s backlinks by default; your own content links remain visible.

More: [Graph configuration and preferences](docs/PREFERENCES.md).

## Agency

Choose **Send to LLM** or **Suggest ideas**. Both use your selected connection through Ollama, Apple Shortcuts, Codex, Antigravity, Gemini or Claude. Configure connections under **Settings → Emergence → Agency → Model**. There is no automatic switch to a cloud provider.

### Send to LLM

Type a prompt and send it with Enter; Shift+Enter adds a line break. The **+** menu optionally attaches the selected text, the entire note or the currently displayed previous answer. The prompt accompanies the selected context automatically. Remove an attachment by selecting its label. A shortcut can also run without input through **Just run shortcut**.

In **Free chat**, switch models without sending history. **With context** uses only this chat. Gemini CLI can resume its own session. Use **← / →** at the top to browse feeds. At the newest feed, **→** opens a blank one. Select the model name to fetch Gemini models from Google and choose one for this feed. The latest reply uses Obsidian’s native Markdown editor with live preview, source and reading modes. Place the cursor, select text, copy normally or edit the answer locally. Edits are kept separately from the original response. Text answers are not automatically saved as notes; returned images have an explicit download action.

With Codex, **Continue conversation** continues through the displayed completed Codex answer. Selecting an older answer creates a branch through that point. **Attach previous answer** instead copies only that answer’s text into a new request. These are separate, exclusive options.

### Suggest ideas

Select a profile and describe the relationship fields you want to use as starting points. **+** can add note text, a selection, web search or Wikipedia. Note text is optional, so research sources can be used without attaching the note’s body. Profile prompts and model settings belong in the general settings.

Suggestions arrive as a shared list of concepts. They are not assigned to a relationship automatically. Edit or reject a concept, then drag it onto a field or use its selection controls to assign it. The field targets stay above the scrolling list. New concepts are allowed; connected targets can be hidden from the results. Accepting a relationship changes note properties and supports undo. Missing target notes are not created automatically.

Idea generation uses the same validation and review process for all executors. Unlike ordinary questions, it does not attach previous answers or continue a Codex conversation.

### Connect your executor

| Executor | Setup | Availability |
| --- | --- | --- |
| Ollama | Run Ollama locally, install a model and select it in Agency’s model settings. | Loopback connections only. |
| Apple Shortcuts | Add the exact shortcut name under **Agency → Apple Shortcuts**. An empty display label uses that name. | macOS, iPhone and iPad. |
| Antigravity CLI | Sign in with `agy` and check its executable path. | Desktop |
| Gemini CLI | Configure `gemini`, optionally selecting an Obsidian secret for the API key. | Desktop |
| Gemini API | Select an API key in Obsidian Secrets. | Desktop and mobile |
| Claude Code | Sign in with `claude` and check its executable path. | Desktop |
| Codex CLI | Install the official CLI, run `codex login`, enable it in model settings and check the connection. | Desktop only. |

The Apple shortcut must read the prepared prompt and return its output to Emergence. Codex supports streaming text, conversation continuation and image generation when available to the account and CLI. For exact setup, the receiving shortcut’s actions and result formats, see [Agency connections](docs/AGENCY.md).

## Mermaid

Open a Mermaid block through its edit action, or open the Mermaid editor to start a draft. Source and diagram stay connected: edit text, select nodes, create connections and use the toolbar or context actions. Flowcharts and mind maps have dedicated editing support; undo/redo and full screen are available.

**Insert into note** inserts a draft into the open note. Editing an existing block saves back to that block after conflict checks. Templates are managed from the editor and can be backed by a configured vault folder. Emergence does not need a separate Mermaid plugin.

## Argdown

Argdown combines a source editor with an argument map and a reconstruction view. Open an existing block or start from a template. Edit statements, arguments, relationships and the visual map while keeping their source available. Reconstruction makes premises and conclusions editable in their argumentative context.

Templates, selection, navigation, appearance, full screen and undo/redo are part of the editor. Insert drafts explicitly; existing bound blocks save to their original note. External edits are checked before saving.

More: [Argdown editor](docs/ARGDOWN_EDITOR.md) · [Supported features and limits](docs/ARGDOWN_GUIDE_AUDIT.md).

## Tetrader

Tetrader arranges **Enhances**, **Reverses into**, **Retrieves** and **Obsolesces** around a subject. Create a new tetrad, edit its title and core statements, and add glosses outward in each wing. Text is edited in place with Obsidian’s link completion. Entries can be selected, moved between wings and undone.

**New tetrad** starts a draft; **Insert into note** places it in the current note. Existing diagrams save back to their Markdown callout. Choose bold section titles or headings, plus appearance options, under **Settings → Emergence → Tetrader**. Existing files retain their own source format. No standalone Tetrader plugin is required.

## Search

Find notes by title, alias and tag. Open a result directly or explore it in Graph. With **ZotLit**, Search also covers your available Zotero libraries, including groups. Results offer citation, citekey, literature-note and attachment actions when the required metadata is available. Formatting a reference may require Zotero’s configured local API to be running.

## Settings

Settings follow the same areas as the interface. Use **Open together** for the opening combination, and each area’s page to enable or configure it. Agency contains model connections, profiles, relationship definitions and data settings. Interface language can follow Obsidian or be set to English or German; changes apply immediately.

Diagram template folders, companion-document defaults and graph presentation are separate preferences. Changing defaults does not rewrite existing documents. See the [preferences guide](docs/PREFERENCES.md) for detailed controls.

## Privacy and stored data

Graph, note search and diagram editing run locally. Emergence has no telemetry. External requests occur through the executor or research source you explicitly choose:

| Connection | Data used |
| --- | --- |
| Ollama | Prepared prompt and selected context, sent to the local server. |
| Apple Shortcut | Prepared input and return-callback metadata, passed to your shortcut. Its actions determine the external services used. |
| Antigravity, Gemini, Claude | When you send, Google or Anthropic receives your prompt, chosen context, previous chat turns and, for ideas, fields and candidates. Charges and storage depend on the connection. |
| Codex | Prompt, selected context and any continued conversation, sent to OpenAI under the CLI account. |
| Wikipedia / DuckDuckGo | The chosen research query. Retrieved context can then be included in the selected model request. |
| ZotLit / Zotero | Library and citation data through the configured integration. |

Idea requests can additionally include the note title, relationship descriptions, profile instructions and candidate titles from the selected scope. Inspect your shortcut and settings before sending private material. ChatGPT’s Apple integration follows its own account and history settings; Emergence does not guarantee incognito handling.

Emergence keeps the **20 most recently active chats** in memory only. Unloading the plugin or quitting Obsidian discards them. `/clear` clears the current chat. On first load, Emergence removes legacy chat records from `data.json`. Settings, the relationship change journal and up to 20 idea jobs with their review decisions remain there. External services and CLIs may keep their own history. Explicitly saved images remain.

Unsent prompts and uninserted diagram drafts remain in memory for the current plugin session. Large shortcut inputs can replace the system clipboard during handoff; normal result return needs no clipboard. Notes change only through their editing or acceptance actions.

## Platforms

Desktop Obsidian is tested. iPhone and iPad are prioritized for experimental mobile support; browser builds and startup without mandatory Node/Electron access are checked. Physical iPhone/iPad and Android interaction tests are still outstanding, including touch dragging, the keyboard, embedded third-party editors and large diagrams.

Apple Shortcuts is available on Apple platforms. Codex CLI is desktop-only. The Ollama setting accepts loopback addresses: `localhost` on a phone refers to that phone, not to a server on your Mac.

## Development and further documentation

Use npm with Node.js 22.12+ in a supported LTS line:

```sh
npm ci
npm run build
npm test
npm run lint
```

`npm run dev` watches source changes. Native checks need a running development vault with Obsidian’s CLI enabled; `npm run test:workspace` checks the native views. `npm run mobile:check` checks browser compatibility and entry loading.

- [Agency connections and return formats](docs/AGENCY.md)
- [Preferences](docs/PREFERENCES.md)
- [Validation and compatibility](docs/VALIDATION.md)
- [Release history](CHANGELOG.md)

License: [Zero-Clause BSD](LICENSE). Third-party licenses, including Lucide icons, are included in [third-party](third-party/).
