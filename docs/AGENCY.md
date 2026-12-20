# Agency connections

[English](AGENCY.md) · [Deutsch](AGENCY.de.md) · [Back to README](../README.md#agency)

Agency has two tasks: **Send to LLM** and **Suggest ideas**. Both use the selected executor. This guide covers connection setup and the data exchanged with external executors.

## Local Ollama

Start Ollama and install the model you want to use. Under **Settings → Emergence → Agency → Model**, select its loopback endpoint and model, then check the connection. Emergence does not download models. Context size, timeout and generation settings belong here; profile instructions and output settings have their own Agency pages.

Only loopback addresses are accepted. `localhost` on an iPhone does not refer to your Mac. Local operation does not silently fall back to another provider.

## Feeds and context

Use **← / →** at the top to browse all chats. The most recently active chat is on the right. From there, **→** opens a blank chat. Sending a message or receiving a reply moves that chat to the right. You can edit the latest reply in Markdown.

- **Free chat** shows requests in order. Switch models freely. Each request includes only the prompt and explicitly selected attachments.
- **With context** uses only this chat. **Last exchange only** and **Full conversation** send questions and text replies without old note attachments. You can switch between those two options within a chat. **Start Gemini session** uses [Gemini CLI session management](https://geminicli.com/docs/cli/session-management/). Emergence resumes only the session started here, using its ID. The CLI retains earlier attachments and original answers. Expand these in the transcript to review them.

Switching between free chat, replayed history and a native session starts a fresh chat if the current one has messages. Switching providers in a contextual chat opens a free chat to prevent accidental disclosure to a different service.

Emergence keeps the 20 most recently active chats in memory only. There is no fixed turn limit. Memory, model context and request limits still apply. Another chat evicts the oldest completed chat. `/clear` clears the current chat and disconnects its session. Unloading the plugin or quitting Obsidian discards all chats. Independent CLI logs remain.

## Gemini API

Open **Settings → Emergence → Agency → Model → Gemini API**. Create or select an Obsidian secret, enable the connection and save. Emergence stores the secret name. When sending, it authenticates through the `x-goog-api-key` header on Google's [generateContent endpoint](https://ai.google.dev/api/generate-content).

Defaults are **Free Tier** and `gemini-3.5-flash-lite`. You can also choose `gemini-3.8-flash` or `gemini-helium`. Tier selection adjusts guidance only. [Google AI Studio](https://aistudio.google.com/rate-limit) lists actual project limits. RPM and TPM count requests and tokens per minute. RPD counts requests per day.

Model settings provide a default. Select the model name in a feed to fetch [Google’s model list](https://ai.google.dev/api/models) with your selected secret. This sends no messages. The picker shows Gemini text models supporting `generateContent`. Daily limits, pricing and CLI account access may vary. Gemini CLI requires a secret in its own settings for this list. This choice applies to the current chat.

**Conversation context** sets the default for new Gemini API chats. Idea requests use separate JSON replies.

## Antigravity CLI, Gemini CLI and Claude Code

Enable each desktop connection under **Agency → Model**. Enter the absolute executable path if needed. The installation check verifies the path and execution permissions without launching the program. For nvm installations enter the absolute path from `which gemini`. Use trusted installations and review their local configuration.

- **Antigravity CLI** uses the `agy` login. Its macOS default path is `/opt/homebrew/bin/agy`.
- **Gemini CLI** runs `gemini`. Choose API key authentication in the CLI. The CLI can load `GEMINI_API_KEY` from its own configuration. Optionally select an Obsidian secret to pass to this process as an environment variable. The direct API does not read `.env`.
- **Claude Code** uses the `claude` login.

When you send, Google or Anthropic receives your prompt, selected context, applicable chat history and, for ideas, fields and candidates. Charges, local CLI logs and provider storage depend on your account and configuration. Cancellation cannot recall data already sent.

## Apple Shortcuts

### Register a shortcut

Create a shortcut in Apple’s Shortcuts app. Add its exact name under **Settings → Emergence → Agency → Apple Shortcuts**. An optional display label changes only the name shown in Emergence; leaving it empty uses the shortcut’s name.

Select it in Agency’s executor picker. Normally the prompt and optional context are passed immediately when you send. **+ → Just run shortcut** passes no input, for shortcuts that provide their own dialog, drawing action or data source.

### Build the receiving shortcut

For Apple Intelligence’s **Use ChatGPT** action, use this sequence:

1. **Get Dictionary from Input**: input is **Shortcut Input**.
2. **Get Dictionary Value**: key `requests` in that dictionary.
3. **Repeat with Each** item in that value.
4. Inside the repeat, **Get Dictionary Value**: key `prompt` in **Repeat Item**.
5. **Use ChatGPT** with that value. Set its output type to **Text**.
6. End the repeat. Its result must be the model’s answer.
7. **Combine Text**: combine **Repeat Results** with new lines.
8. **Stop and Output**: output the combined text.

The final action returns the answer to Emergence. **Show Result** only displays it inside Shortcuts. A copy-to-clipboard action is unnecessary for return.

One ordinary question contains one request. Idea generation may prepare several requests; this receiver processes them sequentially. The ready `prompt` contains the instructions and selected context. Read this field rather than passing the entire input dictionary to the model.

### Input contract

Ordinary requests use this structure:

```json
{
  "schema": "emergence.agency-request.v1",
  "input": "prompt",
  "requests": [{"prompt": "The complete prepared prompt"}],
  "callbacks": {
    "success": "obsidian://…",
    "error": "obsidian://…",
    "cancel": "obsidian://…",
    "partial": "obsidian://…",
    "progress": "obsidian://…"
  }
}
```

Idea requests use `emergence.field-ideas.v1` and the same `requests[].prompt` receiver. They also carry source metadata, preparation information, model options and each request’s response schema and field scope. Emergence adds the expected idea format to the prompt and validates the returned JSON locally. Preserve the format when editing profile instructions.

The native handoff omits duplicate `messages` arrays. Long ideas can be prepared with a larger context budget than the local Ollama setting; the shortcut’s model must still support that input. Large encoded inputs use the system clipboard instead of an oversized launch URL, replacing its previous content.

### Results and status

The shortcut launches through Apple’s x-callback mechanism. Normal completion, error and cancellation return to the matching job using a generated identifier and token. Normal callbacks return the final output; they do not stream model tokens. Emergence’s waiting indicator means it is waiting for that callback.

Custom shortcuts can use the supplied `callbacks.progress` URL with a URL-encoded `message`, or `callbacks.partial` with a URL-encoded `result`. An optional increasing integer `seq` prevents duplicate or out-of-order updates. Finish normally to return the final result.

Text is displayed directly. For mixed text and images, return a text JSON envelope:

```json
{
  "schema": "emergence.shortcut-result.v1",
  "text": "A description",
  "images": [{"name": "Sketch.png", "dataUrl": "data:image/png;base64,…"}]
}
```

PNG, JPEG, GIF and WebP are supported. SVG and arbitrary external image downloads are not. For a large image, the shortcut can save it into a shared folder **inside the vault** and return `{"name":"Sketch.png","path":"Shortcut inbox/Sketch.png"}` instead of `dataUrl`. The file must be readable when the callback arrives; iCloud synchronization can delay it. Raw image/file objects are not transported unchanged by a text callback.

Text returns are limited to 8 million characters, image envelopes to 8 images per result, and each image to 5 MB. The stored job collection is limited to about 12 million characters. Oversized or invalid results appear as errors. Saving a preview image as a permanent attachment is an explicit action.

### Errors and overlapping jobs

Emergence does not automatically retry failed Apple requests. This plugin instance allows one outstanding Apple shortcut handoff at a time, across configured shortcuts and both Agency tasks. Progress and partial results keep it reserved; a final callback releases it. After a restart, only requests for ideas can still receive a pending callback.

If a shortcut has finished or been cancelled in Apple but sends no callback, select **Release an already stopped shortcut** in Agency. This stops waiting in Emergence; it does not stop the shortcut in Apple. Do not release a shortcut that is still running.

A model connection error does not by itself identify an Emergence input problem or an account restriction. If it also occurs directly in Shortcuts or Siri with a minimal prompt, investigate the Apple/ChatGPT connection. The ChatGPT app’s sign-in is separate from Apple Intelligence’s connection. Provider limits, outages and use from other apps or devices remain outside this guard.

## Codex CLI with a ChatGPT account

1. Install the official Codex CLI and run `codex login` with your ChatGPT account.
2. Enable **Codex CLI** under **Agency → Model → Models and connections**.
3. Enter `codex` if it is available on Obsidian’s PATH, or its full executable path. The field accepts no shell arguments.
4. Use **Check Codex connection** to verify the account type and list models. This check does not submit a prompt. An empty model field uses the CLI default.
5. Select Codex in Agency.

The connector uses Codex’s local App Server protocol and its own authentication. Emergence does not read or store account tokens. It does not configure an API-key connection.

Ordinary requests start a new conversation unless **Continue conversation** is selected. Continuation forks through the displayed completed Codex turn; newer turns are excluded when continuing an older answer. **Attach previous answer** instead passes just that answer’s text. Idea requests always use isolated temporary conversations.

Text streams into the result area. Image generation uses the CLI’s native image tool when supported by the installed version, account and service. Ask for the image in the prompt; returned images are previewed and saved only on request. Failures retain already received output. Closing the Agency view does not cancel the job; use its stop control or the cancel command.

For this connector’s child process, shell tools, connected apps, configured MCP services, hooks and delegation are disabled. It uses a dedicated work directory in the plugin folder and read-only sandboxing. These choices do not rewrite your own Codex configuration. Codex manages its separate conversation history outside Emergence.

## References

- [OpenAI: ChatGPT with Apple Intelligence](https://help.openai.com/en/articles/10269382-setting-up-chatgpt-with-apple-intelligence)
- [Apple: dictionaries in Shortcuts](https://support.apple.com/guide/shortcuts-mac/use-dictionaries-apd43b69f337/mac)
- [Codex App Server](https://developers.openai.com/codex/app-server)
- [Validation and platform limits](VALIDATION.md)
