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

## Home

Enable **Settings → Emergence → Home → Enable Home** and run **Emergence: Open Home** from the command palette. **Open on startup** is a separate choice. Home opens in a central tab. **Open together** separately controls the ribbon and shared command. The existing graph opens on the right by default.

**Open on startup** brings Home to the foreground on the next vault start and reuses an existing central Home tab. Enabling the option or reloading the plugin leaves the current tab active. You can turn off automatic opening separately if other start pages, daily notes or external file launches compete for focus. Emergence cannot reliably detect URI targets already handled before the layout becomes ready.

Under **Settings → Emergence → Home**, **Notes and layout** groups the local sections. **OpenTodo and calendar** groups Tasks, Schedule and Read. The two switches on the main Home page take effect immediately. **Save changes** and **Discard draft** apply only to the current subpage. Unsaved drafts survive navigation until the plugin reloads.

- Select a Markdown file under **Free note**. Set **Editor height in lines** from 3 to 30 (default 6). Choose **New note** to create a fresh file in Obsidian’s default location. Right-click to choose a name and folder. The previous note stays in the vault. The embedded editor saves directly to the selected file. If you see a conflict, copy the draft before closing and compare it with the original.
- Under **Active collections**, select the pencil to choose tags, folders, ordering and limits. Writing progress appears only for notes with an assigned character goal. Choose **Character target** in the outline menu to set a goal. Clear the field to remove it. The default target applies only to new companion documents. Select a tag for **Reminders**. Use **+** to create a tagged Markdown file. If no folder is set, Home remembers the folder of the first note created successfully in this collection. The **All … notes in Navigator** link opens the full Notebook Navigator tag selection, which can include notes outside Home’s filters.
- Under **New notes**, add actions using trusted Templater files and destination folders. Leave the destination unset to pick a folder each time. Templater can run scripts in these files. Select the pencil to edit an action. The single settings button at the top right opens Home settings.
- **Graph entry points** open a note in the editor and explore it in the graph. Leave the name blank to use the file name. Choose the **Default graph entry point** for the graph button. Use **Save changes** to apply edits.
- Under **Schedule → Open calendar with**, **Automatic** opens the day in OpenTodo. Events with a Google identifier open the day in Google Calendar. A supported Google event link opens the event directly. An identifier can also come from an invitation. Choose **Google Calendar** to use Google for all day links. Mobile defaults to **Same as above**. Only **Custom calendar URL** requires an HTTPS pattern with `{date}` or `{YYYY}`, `{MM}` and `{DD}`. Avoid private subscription URLs. The default is device time.
- Use **Section sizes** to set the maximum number of entries separately for each active collection, **Tasks**, **Read** and **Recent notes**. The **Read** limit appears only in **Article list** mode. Save changes. Height follows the content. The timeline becomes an agenda below 760 pixels of panel width. Solid outlines indicate calendar entries and dashed outlines indicate tasks. Expand the schedule list for short or overlapping events.
- In **Tasks** and **Read**, enter the respective HTTPS address without a path. Create an OpenTodo token with **Read** access in **Settings → Integrations → API tokens → New token**. For articles, create a separate token in OpenTodo Read under **Settings → Connected apps**. This token may allow changes in Read.
- Link each generated token in Obsidian secret storage. Choose a name for the entry. Obsidian stores secrets without encryption. Enable the connection and select **Test connection**. Saved connections load their choices when you open the respective settings page.
- **Tasks → OpenTodo list** offers the inbox, projects and saved lists for the selected workspace. A single workspace is selected automatically. You can add a second list to switch between two lists. The default shows the newest open tasks. Project selection leaves the schedule unchanged. After switching workspaces, select your lists again. If you have restricted the calendars, select the ones you want under **Schedule**.
- Under **Read**, choose a folder and source. Set **Display on Home** to **Single article · preview** (up to four lines), **Article list** or **Single article · full text** and save changes. Full text uses the remaining panel height and falls back to preview when space is limited. The arrow next to **Mark read and next** opens the article in Read, where images and media are available. Home may fetch the Read source directory once per view for shorter names.
- Select **Mark read and next** to mark only the displayed item as read. Full text scrolls independently. After server confirmation Home advances in the existing order. New arrivals do not interrupt reading. Refresh to restart with the newest items. The last article stays visible at the end. Articles remain in memory.
- The timeline shows timed entries from OpenTodo. Google calendars must be available there. Check calendar sync in OpenTodo and the selection under **Schedule** if events are missing. The calendar URL only opens the calendar.
- Use the arrows beside **Tasks** and **Read** to open each app through Obsidian’s link handler. Titles link to the [task](https://github.com/OpenTodoApp/OpenTodo/blob/main/web/src/app/router.ts) or [article](https://github.com/OpenTodoApp/OpenTodoRead/blob/main/web/src/reader/route.ts). Only configure a custom `{id}` link if the app uses different routes on the same origin. Edit tasks in OpenTodo.

Desktop previews use direct HTTPS requests without redirects. Mobile requires browser access on the server. Recurring tasks, ambiguous times and unsupported time zones may be missing. The manual theme export includes colours from the current appearance. Review it in the original app before importing it.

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

Callout headings are hidden from the outline by default. Enable **Settings → Emergence → Companion document → Outline → Show headings inside callouts** to display them without Markdown prefixes.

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

Graph, note search and diagram editing run locally. Emergence has no telemetry. External requests depend on the features and connections you choose.

| Connection | Data used |
| --- | --- |
| Home | When connected, the selected server receives the token, selected filters and any calendar date range on opening the associated settings page or Home, returning, refreshing and about once a minute while Home is visible. Note contents stay local. Previews remain in memory. Opening links can pass a date or an item ID. Explicitly marking an article as read sends its ID and read state to Read. |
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
