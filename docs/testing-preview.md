# Try Personal Vault preview.20

Personal Vault keeps your conversations and notes as ordinary files you own. You can read them without AI, or share selected context with an AI without starting from scratch. Importing your history is not training a model and does not automatically change ChatGPT's memory.

Preview.20 includes Windows x64 and Apple Silicon Mac installers. Start with a separate test folder. Do not use your only copy of important notes. Windows 11 manual download/install acceptance is still pending; the Windows installer and UI have been checked on a disposable CI runner.

## Install on Windows

1. Save open notes and quit an existing Personal Vault installation.
2. Download the [Windows x64 EXE](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal-Vault-0.2.1-preview.20-win-x64-setup.exe). A [Windows ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal-Vault-0.2.1-preview.20-win-x64.zip) is also available.
3. Run the per-user installer, then open Personal Vault from the Start menu. It does not require administrator elevation. The preview is unsigned; keep Windows security protections enabled and report any block.
4. Keep your existing Vault/settings when upgrading, or choose a disposable test folder on first use. Check About for **0.2.1-preview.20**.
5. Run the common file/navigation checks below, using File Explorer wherever the instructions say Finder.

## Install on Mac

1. Save any open notes and quit the old Personal Vault app.
2. Download [Personal Vault 0.2.1-preview.20 DMG](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal.Vault-0.2.1-preview.20-arm64.dmg). A [ZIP alternative](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal.Vault-0.2.1-preview.20-arm64-mac.zip) and [SHA-256 checksums](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/SHA256SUMS.txt) are also available. No GitHub sign-in is needed, and these release downloads have no Actions artifact expiry.
3. Open the DMG and drag Personal Vault into Applications. Choose **Replace** if asked. **Do not delete the old app first or choose Keep Both.** Replacing the app does not migrate or delete your separate Vault folder. Do not use an app-cleaning utility or remove Library settings during an ordinary upgrade.
4. Open Personal Vault from Applications, not an older Chrome shortcut named Personal Vault.
5. This preview is ad-hoc signed, not Apple-notarized. macOS may block it again even if you approved an older build. After attempting to open it, use System Settings → Privacy & Security → Open Anyway only if you trust this download. Do not disable Gatekeeper or your Mac's security globally. If there is no safe approval option, stop and send the exact message.
6. Check Personal Vault → About Personal Vault in the macOS menu bar: the version must be **0.2.1-preview.20**.
7. On first launch, create a new Vault and choose a test location. If the app remembers an existing folder, that is expected: use Personal Vault → Open another Vault… → Create a new Vault. Check the full folder path in the sidebar before testing.

## Upgrade an existing Mac installation

Save notes and quit Personal Vault before replacing it. If a local assistant session
is using its MCP connection, end that session first. Replace the app in the same
`/Applications/Personal Vault.app` location, eject the DMG, and open the installed
copy. Keep the existing selected Vault; do not create a new folder just to upgrade.
Check About, the sidebar path, and an existing note, then reconnect your assistant in a new
session. If settings are unexpectedly unavailable, open the original existing
Vault rather than importing or duplicating it.

Replacing an app does not grant Apple trust to a new preview. Each downloaded
ad-hoc-signed build may still require a new manual approval. Developer ID signing
and Apple notarization are the developer-side fix; automatic updates are a
separate unimplemented feature. Ordinary downloaded-app confirmation prompts can
still occur for properly signed software. Do not disable Gatekeeper or strip
quarantine as an update mechanism.

## Claude Desktop and readability in preview.20

1. Use a disposable OS profile and a test Vault. Open Claude Desktop once, then quit. In Personal Vault, choose **Connect Claude Desktop…**. Verify the folder and access warning. Cancel and check that settings are unchanged.
2. Confirm setup. Reopen Claude Desktop. Ask about a unique fact saved in the test folder by another client. Check the tool calls, exact fact and relative source. Never use private data for this test.
3. Quit Claude Desktop. Reopen the menu and keep the connection. Check for a single entry. Disconnect, check unrelated settings and original files, then restart Claude Desktop to verify removal.
4. Check Memory, search and the expanded reader in both themes. At desktop width and default zoom, expect 16 px titles, 15 px excerpts, 13 px badges, 14 px dates and 16 px Markdown. Check narrow windows, a long title, the search field and compact Up control.

## Check Connect AI Assistant on Mac or Windows

1. With a test Vault open, choose **Personal Vault → Connect AI Assistant…**. Cancel should leave your clipboard unchanged.
2. Choose **Copy setup prompt**. Paste into a plain text editor. Compare with the [guide](guide/README.md#connect-your-assistant). Expect instructions for both clients without personal paths or credentials.
3. Paste into local Codex or Claude Code and review permissions. If asked, repeat in a fresh chat in the same project. Confirm a successful `vault_files_list` call with `recursive=false` and `limit=1`, even with an empty Vault. Check that files are unchanged.
4. Repeat with the same assistant. Check that it reuses the existing connection. Record each client separately. Automatic chat capture is separate.
5. **Advanced… → Copy command** should still copy the manual Codex command. Keep local paths out of bug reports.

## The first ten checks

For the language-preservation check, choose a short disposable title and sentence
containing non-Latin characters from any writing system, plus punctuation and an
emoji. Keep the exact sentence for the later search check. Repeat with another
writing system where possible; no particular language is required.

| Check | What to do | Expected result |
| --- | --- | --- |
| 1. Your folder | In Files, open a file and choose Open folder, or use the app's Open Vault folder command. | The file action opens its containing Finder folder and selects the file. The global command opens the selected Vault root. Your notes are not hidden inside the application. |
| 2. Any language | Choose Add to memory. Use your test title as the filename, with a `.md` extension, and enter your test sentence. Save. | The memory opens, a readable `.md` file exists in Finder, and the exact original characters, punctuation and emoji stay intact. |
| 3. Latest first | Create a second note. Then edit and save the first one. Open Memory → Recent and the containing folder. | The most recently modified note is above the older note. No scrolling to the bottom is needed. |
| 4. Find it | Search for a distinctive phrase from your saved test sentence, then open the result. | The correct note and its full content appear. Clear the search to return to browsing. |
| 5. Save safely | Try creating another note with the same filename in the same folder. | The app refuses to replace the existing note. Its original content remains. |
| 6. Attachment | Open the first note, attach a disposable picture, and inspect its folder in Finder. | The image appears in the note; a visible sibling `.assets` folder holds the attachment. |
| 7. Delete and restore | Delete that test memory, open Recently Deleted, and restore it. | The memory leaves its original folder, remains recoverable in Recently Deleted, then returns with its picture and working link. |
| 8. Reopen | Quit and reopen Personal Vault. | The same selected folder, saved notes and attachment remain. Settings contains import controls, not a version or local server address. |
| 9. Import history | If your ChatGPT account offers Export data, request the ZIP from Settings → Data controls. In the test Vault choose Import OpenAI data and select it. | Conversations become `.md` files in `raw/year/month`. Open a familiar conversation and search for a distinctive phrase. Export availability depends on your account/workspace. |
| 10. Repeat import | Select that same export again. | Previously imported conversations are skipped, not duplicated or overwritten. |

The importer currently converts conversation text. Referenced images/files remain in the original export; keep that ZIP private and retain it. A large export can take time. Do not send your export or private screenshots with a bug report.

## Check appearance and navigation in preview.20

1. In **Settings → Appearance**, switch between **Light** and **Dark**. Check that text and controls remain readable in both.
2. Quit and reopen the app. Check that the selected theme and Vault folder are unchanged.
3. Choose **System** to follow your computer’s appearance again.
4. In **Files → raw**, compare **Up** with **Daily conversations**. On desktop they should have the same height. Check **Up** in a nested project too.

Use disposable notes and groups in your test Vault for these checks.

| Check | Expected result |
| --- | --- |
| Open Memory; switch Recent / All while searching. | Recent is the default and covers the newest 50 ordinary memories. All includes older memories. Switching range keeps the query and changes its scope. |
| Create a project; use Add existing to link a test memory. | The project shows a link to the original. Add the same memory to a second project; there is still only one original file. |
| Remove the test memory from one project. | Only that link disappears. The memory still opens in the other project and in Files. |
| Open a nested project or folder; click an ancestor breadcrumb and use Up. | Each control reaches the indicated parent. Up is disabled at the project root in Projects and the Vault root in Files. Long paths have a parent-folder menu. |
| Double-click a memory/file, or choose Expand preview. | A larger reading view opens inside the app. Escape returns to the previous preview. |

Grouping is manual. No automatic AI classification, file movement or migration
is part of these features.

## Regression checks for the two reported bugs (optional)

In the **test folder only**, create a plain-text UTF-8 file named `broken-header.md` using a Markdown/text editor:

```markdown
---
title: Thoughts: plans 📝
---
# The note must still open
Nothing in this file should be silently rewritten.
```

The header deliberately has a formatting mistake: an unquoted colon inside the title. Memory → Recent must still list the recent notes. Opening it from the folder or Memory → Recent must show a short warning and the complete original text, including the header. Unicode characters and emoji are not the error.

Create a second file, `object-title.md`:

```markdown
---
title: {nested: value}
---
# Another readable note
```

Its title is not text. Memory → Recent and search must use `object-title.md` as the display name, not crash or show `[object Object]`. Both original files must remain unchanged.

## Ask ChatGPT about your imported history

### Available immediately: one selected file

Find an imported conversation in Personal Vault, open its folder in Finder, and attach that `.md` file to a new ChatGPT conversation if file upload is available in your account. Ask:

> Based only on the attached conversation, what did I decide about [topic]? Quote the relevant passage. If the answer is not in this file, say so.

Expected: the answer agrees with the file you can inspect yourself. ChatGPT only receives what you attach; it cannot search the rest of your Vault this way. Ask a question about a different, unshared conversation: it should not claim to have searched that file.

### Optional: automatic search through MCP

For local clients on Mac or Windows, start with [Connect AI Assistant](guide/README.md#connect-your-assistant).

**Web access requires separate setup.** The bundled server runs on the computer where you opened Personal Vault. A local compatible client can be configured separately. ChatGPT on the web needs a reachable server or a separately configured Secure MCP Tunnel, with access limited to **your** selected folder. Do not paste `localhost` into ChatGPT and expect it to reach your computer. Never use another person's Vault endpoint or expose an unauthenticated server to the internet.

For setup, follow OpenAI's [custom MCP connection guide](https://developers.openai.com/api/docs/guides/custom-mcp-server) and [Secure MCP Tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels). This is a separate setup step, not evidence that your connection is already working.

After the connection is configured and its selected Vault has been verified, select that plugin in a new ChatGPT web conversation and ask:

Replace `[test phrase]` below with the exact distinctive phrase used in check 4:

> Use only my Personal Vault connection. Search for [test phrase], read the matching file, and quote the line with its file path. If the connection is unavailable or there is no match, say so. Do not guess or change files.

Expected: an actual search and read of the test note with the exact phrase/path. Then ask about one imported conversation and compare the answer with its Markdown. A disconnected test must report unavailable, not invent a remembered answer. Do not mark this scenario passed if ChatGPT merely answers from its own chat history.

## Report the result

Reply with the version from About, your operating-system version, the check number, what you clicked, what you expected and what happened. A cropped screenshot is useful; remove private content. Mark a check as **passed**, **failed**, **not tested** or **connection not configured**. A successful local MCP test is not proof of ChatGPT access.
