# Try Personal Vault preview.12

Personal Vault keeps your conversations and notes as ordinary files you own. You can read them without AI, or share selected context with an AI without starting from scratch. Importing your history is not training a model and does not automatically change ChatGPT's memory.

This installer is for Apple Silicon Macs (M1/M2/M3 and later), not Intel Macs or Windows. Start with a separate test folder. Do not use your only copy of important notes.

## Install

1. Save any open notes and quit the old Personal Vault app.
2. Download [Personal Vault 0.2.1-preview.12 DMG](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.12/Personal.Vault-0.2.1-preview.12-arm64.dmg). A [ZIP alternative](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.12/Personal.Vault-0.2.1-preview.12-arm64-mac.zip) is also available.
3. Open the DMG and drag Personal Vault into Applications. Choose **Replace** if asked. **Do not delete the old app first or choose Keep Both.** Replacing the app does not migrate or delete your separate Vault folder. Do not use an app-cleaning utility or remove Library settings during an ordinary upgrade.
4. Open Personal Vault from Applications, not an older Chrome shortcut named Personal Vault.
5. This preview is ad-hoc signed, not Apple-notarized. macOS may block it again even if you approved an older build. After attempting to open it, use System Settings → Privacy & Security → Open Anyway only if you trust this download. Do not disable Gatekeeper or your Mac's security globally. If there is no safe approval option, stop and send the exact message.
6. Check Personal Vault → About Personal Vault in the macOS menu bar: the version must be **0.2.1-preview.12**.
7. On first launch, create a new Vault and choose a test location. If the app remembers an existing folder, that is expected: use Personal Vault → Open another Vault… → Create a new Vault. Check the full folder path in the sidebar before testing.

## Upgrade an existing installation

Save notes and quit Personal Vault before replacing it. If a local Codex session
is using its MCP connection, end that session first. Replace the app in the same
`/Applications/Personal Vault.app` location, eject the DMG, and open the installed
copy. Keep the existing selected Vault; do not create a new folder just to upgrade.
Check About, the sidebar path, and an existing note, then reconnect Codex in a new
session. If settings are unexpectedly unavailable, open the original existing
Vault rather than importing or duplicating it.

Replacing an app does not grant Apple trust to a new preview. Each downloaded
ad-hoc-signed build may still require a new manual approval. Developer ID signing
and Apple notarization are the developer-side fix; automatic updates are a
separate unimplemented feature. Ordinary downloaded-app confirmation prompts can
still occur for properly signed software. Do not disable Gatekeeper or strip
quarantine as an update mechanism.

### Local Codex is the primary connection scenario

The tester's client is local Codex. The **Connect Codex…** menu connects
it to the app-owned server; it does not need a public endpoint or web tunnel.
Follow [the Codex and upgrade guide](../../personal-vault/docs/connecting-ai-clients.md).
Its connection menu supplies a registration command; run it in Codex's supported
configuration workflow and start a new chat. The ChatGPT web section below is
optional and is not a prerequisite for local Codex.

## The first ten checks

For the language-preservation check, choose a short disposable title and sentence
containing non-Latin characters from any writing system, plus punctuation and an
emoji. Keep the exact sentence for the later search check. Repeat with another
writing system where possible; no particular language is required.

| Check | What to do | Expected result |
| --- | --- | --- |
| 1. Your folder | In Files, open a file and choose Open folder, or use the app's Open Vault folder command. | The file action opens its containing Finder folder and selects the file. The global command opens the selected Vault root. Your notes are not hidden inside the application. |
| 2. Any language | Choose Add to memory. Use your test title as the filename, with a `.md` extension, and enter your test sentence. Save. | The memory opens, a readable `.md` file exists in Finder, and the exact original characters, punctuation and emoji stay intact. |
| 3. Latest first | Create a second note. Then edit and save the first one. Open Recent and the containing folder. | The most recently modified note is above the older note. No scrolling to the bottom is needed. |
| 4. Find it | Search for a distinctive phrase from your saved test sentence, then open the result. | The correct note and its full content appear. Clear the search to return to browsing. |
| 5. Save safely | Try creating another note with the same filename in the same folder. | The app refuses to replace the existing note. Its original content remains. |
| 6. Attachment | Open the first note, attach a disposable picture, and inspect its folder in Finder. | The image appears in the note; a visible sibling `.assets` folder holds the attachment. |
| 7. Delete and restore | Delete that test memory, open Recently Deleted, and restore it. | The memory leaves its original folder, remains recoverable in Recently Deleted, then returns with its picture and working link. |
| 8. Reopen | Quit and reopen Personal Vault. | The same selected folder, saved notes and attachment remain. Settings contains import controls, not a version or local server address. |
| 9. Import history | If your ChatGPT account offers Export data, request the ZIP from Settings → Data controls. In the test Vault choose Import OpenAI data and select it. | Conversations become `.md` files in `raw/year/month`. Open a familiar conversation and search for a distinctive phrase. Export availability depends on your account/workspace. |
| 10. Repeat import | Select that same export again. | Previously imported conversations are skipped, not duplicated or overwritten. |

The importer currently converts conversation text. Referenced images/files remain in the original export; keep that ZIP private and retain it. A large export can take time. Do not send your export or private screenshots with a bug report.

## Regression checks for the two reported bugs (optional)

In the **test folder only**, create a plain-text UTF-8 file named `broken-header.md` using a Markdown/text editor:

```markdown
---
title: Thoughts: plans 📝
---
# The note must still open
Nothing in this file should be silently rewritten.
```

The header deliberately has a formatting mistake: an unquoted colon inside the title. Recent must still list all notes. Opening it from the folder or Recent must show a short warning and the complete original text, including the header. Unicode characters and emoji are not the error.

Create a second file, `object-title.md`:

```markdown
---
title: {nested: value}
---
# Another readable note
```

Its title is not text. Recent and search must use `object-title.md` as the display name, not crash or show `[object Object]`. Both original files must remain unchanged.

## Ask ChatGPT about your imported history

### Available immediately: one selected file

Find an imported conversation in Personal Vault, open its folder in Finder, and attach that `.md` file to a new ChatGPT conversation if file upload is available in your account. Ask:

> Based only on the attached conversation, what did I decide about [topic]? Quote the relevant passage. If the answer is not in this file, say so.

Expected: the answer agrees with the file you can inspect yourself. ChatGPT only receives what you attach; it cannot search the rest of your Vault this way. Ask a question about a different, unshared conversation: it should not claim to have searched that file.

### Optional: automatic search through MCP

For the prepared local Codex connection update, see the sibling Vault repository's
[client connection guide](../../personal-vault/docs/connecting-ai-clients.md).
Preview.12 includes the Connect Codex menu and authenticated local connection.

**Not connected automatically in this preview.** The bundled server is local to the Mac. A local compatible client can be configured separately. ChatGPT on the web needs a reachable server or a separately configured Secure MCP Tunnel, with access limited to **your** selected folder. Do not paste `localhost` into ChatGPT and expect it to reach your Mac. Never use another person's Vault endpoint or expose an unauthenticated server to the internet.

For setup, follow OpenAI's [custom MCP connection guide](https://developers.openai.com/api/docs/guides/custom-mcp-server) and [Secure MCP Tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels). This is a separate setup step, not evidence that your connection is already working.

After the connection is configured and its selected Vault has been verified, select that plugin in a new ChatGPT web conversation and ask:

Replace `[test phrase]` below with the exact distinctive phrase used in check 4:

> Use only my Personal Vault connection. Search for [test phrase], read the matching file, and quote the line with its file path. If the connection is unavailable or there is no match, say so. Do not guess or change files.

Expected: an actual search and read of the test note with the exact phrase/path. Then ask about one imported conversation and compare the answer with its Markdown. A disconnected test must report unavailable, not invent a remembered answer. Do not mark this scenario passed if ChatGPT merely answers from its own chat history.

## Report the result

Reply with the version from About, your macOS version, the check number, what you clicked, what you expected and what happened. A cropped screenshot is useful; remove private content. Mark a check as **passed**, **failed**, **not tested** or **connection not configured**. A successful local MCP test is not proof of ChatGPT access.
