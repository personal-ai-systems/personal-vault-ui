# Personal Vault user guide

**Switch assistants and keep your context.** Talk to your AI assistant as usual. With permission to write to your Vault, it can save decisions, conversations and attachments in a folder on your computer. In a new chat, another connected assistant can read those files and pick up where you left off. Use the desktop app to see what was saved.

**Your files, your choice of backup.** Your Vault is an ordinary folder of Markdown notes and attachments. Keep it entirely local, copy it to an external drive or network storage (NAS), sync it with [Google Drive](#sync-with-google-drive) or [iCloud Drive](#sync-with-icloud-drive), or use a backup tool that supports Amazon S3. You can change providers without exporting your notes from Personal Vault.

**Desktop preview.20** · Apple Silicon Mac and Windows x64 · [Downloads and checksums](https://github.com/personal-ai-systems/personal-vault-ui/releases/tag/v0.2.1-preview.20)

**New in preview.20** — [Connect Claude Desktop](#connect-claude-desktop) from the app menu. Larger text makes it easier to scan recent conversations and read saved answers.

## One project across two models

**For developers**

You’re building a notes app. You want a local model to test it and a cloud model to help fix a bug. How do you switch without explaining the failure all over again?

1. **Qwen on your computer.** Your local testing agent runs build 42. It edits a note offline and reconnects twice. Two drafts appear. You confirm the rule, “Keep one draft per note.” The agent saves the steps, result and decision in `Offline drafts.md` in your Vault.
2. **Claude in the cloud.** In a fresh chat you ask, “Why did the offline test fail? Suggest a fix.” With access through a connected client, Claude reads the note. It suggests reusing the same draft ID on each retry. At your request, Claude records the suggestion alongside the test result.
3. **Back to Qwen.** After you apply a fix, ask, “Repeat the failed test on build 43.” The agent reads the original steps, runs them again and records how many drafts it finds. The old failure stays available for comparison.

You can switch models yourself or let a router choose who works next. Each agent needs the tools and permission to do its part. A cloud model receives the content its client sends, so try this with an empty test folder first. [Connect an assistant](#connect-ai-agents) to try the example.

## Use Cases

- [Find a chat and its photo](#find-a-chat-and-its-photo) when you switch assistants.
- [See how chats and photos are stored](#how-chats-and-photos-are-stored) when you want to back them up together.
- [Keep a chat you might lose](#keep-a-chat-you-might-lose) before clearing your history or closing an account.
- [Pick up a decision in Codex](#from-claude-desktop-free-to-codex) after saving it in Claude Desktop Free.

### Find a chat and its photo

You find a coffee maker in a kitchen cupboard. You take a photo and ask, “What is this?” Your assistant says, “It looks like a moka pot.” If your assistant can save both chats and images, ask it to keep the conversation and photo together in your Vault.

A week later, you’re making a shopping list. You’ve forgotten the name and you’re using a different assistant. You ask, “What was that coffee maker I found in the kitchen? What coffee should I buy for it?”

With access to your Vault, the new assistant can find the saved answer and reply, “It was a moka pot. Look for coffee ground for a moka pot.” You don’t have to remember which app you used or take another photo.

![Files in a sample Vault with raw, 2026, 12 and 13 expanded. Coffee.md shows the question, answer and the photo stored in Coffee.assets.](files.png)

You can also search **Files** for `kitchen` and open the chat to see the original photo.

### How chats and photos are stored

You’re moving to a new computer and want to keep the coffee maker photo with the conversation. Here’s how to check that your backup includes both.

In **Files**, open **raw** and choose **Original files**. Open the year, month and day in the sidebar. You can find the conversation even if you forget which assistant you asked. Select **Coffee.md** and expand **File details** to see the full path.

```text
My Vault/
└── raw/
    └── 2026/
        └── 12/
            └── 13/
                ├── Coffee.md
                └── Coffee.assets/
                    └── photo.png
```

**Coffee.md** contains the conversation and a relative link to the image. **Coffee.assets** holds the photo. Select **photo.png** to open the image on its own. The preview uses that same file. Keep the note and its matching folder together when you back them up.

If you forget the date, search **Files** for `moka pot`. Another connected assistant can find the answer in the text. To inspect the photo itself, its client also needs image access.

**Where does the source go?** Conversations from different apps can sit side by side on the same day. If you want to keep track of where a conversation started, you can add optional metadata at the top of the Markdown file. Here are the first three lines of `Coffee.md`.

```yaml
---
source: chatgpt
---
```

Another assistant can read the same note without moving it or changing its source. When you switch apps, the path and the link to the photo stay the same.

In the [coffee maker conversation](#find-a-chat-and-its-photo), the assistant can include the photo with a relative link such as `![Coffee maker](Coffee.assets/photo.png)`. If the client only saved text, there will be no photo to open.

Folder layouts depend on the client. Local Codex capture uses `raw/YYYY/MM/DD/`. The [ChatGPT history importer](#import-chat-history) saves text under `raw/YYYY/MM/` and leaves images in the export.

### Keep a chat you might lose

You spent weeks comparing quotes for a bathroom renovation. You want to delete the chat because it contains your address and photos of your home. But six months from now, you’ll still want to know why you chose the more expensive quote.

1. **Save what matters while you still have access.** For ChatGPT, [import your chat history](#import-chat-history) to save conversations in bulk. For just one chat from ChatGPT, Claude or Qwen, copy the parts you want into a Markdown note in your Vault. You can leave out your address and keep just the decision and the messages that explain it.
2. **Check the copy.** Find the note in Finder or File Explorer and open it in a text editor. Look for the final correction, “Only the second quote includes waterproofing.” Check any photos you want to keep separately. The ChatGPT importer brings in text only.
3. **Choose what stays online.** If you want the copy only on your computer, use a folder outside cloud sync and check any existing backups. Once you’ve verified the note, you can delete the original chat in the provider’s app. Personal Vault cannot control how long a provider retains data.

Months later, search **Memory → All** for `waterproofing`. You can read the reason for your decision even if you no longer have the account.

**What if the chat has already disappeared?** Check your account, archived chats and the service status first. A missing chat may be temporarily unavailable. If you accidentally deleted it, look for an earlier Vault copy, export or backup. [OpenAI says deleted ChatGPT chats cannot be restored](https://help.openai.com/en/articles/8809935-deleting-and-archiving-chats-in-chatgpt). Personal Vault can only show what you saved before the loss.

### From Claude Desktop Free to Codex

You agree on a rule in Claude and switch to Codex to implement it. Can Codex find the decision without you pasting the conversation?

We tried this on macOS with Personal Vault preview.20 on 14 December 2026. In a temporary chat, Claude Desktop Free chose a retention period and a random verification phrase for a fictional project called Alder. We approved one save to an empty test Vault.

We opened a fresh Codex CLI session connected to the same Vault. We gave it no chat history, filename or search instructions. Here is the question translated from Russian.

> What did we decide about keeping offline copies in project Alder? Give the exact duration, the verification phrase and the source of the decision.

**The first attempt stopped at a permission check.** Codex chose Personal Vault, but the new folder had no search index and the session could not ask for permission to search the files. We allowed search and read operations in the test Vault and repeated the same question.

**Codex found the original note.** It searched the files, opened Claude’s note and returned all three details correctly.

| Detail | Verified against Claude’s note |
| --- | --- |
| Retention period | 2,726 minutes |
| Verification phrase | `янтарь клевер маяк 32399113` |
| Source title | Alder: срок хранения офлайн-копий и контрольная фраза |

The phrase and title appear exactly as saved in Russian. The file stayed unchanged. To try the handoff yourself, [connect both assistants](#connect-ai-agents) to the same test folder and let Claude choose a new phrase. You can also [see the reverse test](#from-codex-to-claude-desktop-free).

## What gets saved today

**Saving on request.** Ask a connected assistant to remember a decision. It needs write access. To save the whole conversation as you go, your chat app also needs automatic capture enabled.

**ChatGPT on a phone or computer.** You can [import past conversations](#import-chat-history). Preview.20 does not automatically collect new ChatGPT messages. [OpenAI currently supports custom MCP connections on the web only](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

**How to check automatic saving.** In an empty test Vault, ask the assistant to keep saving this chat. Say the bug appeared on build 41. In the next message, correct it to build 42 without repeating the save request. Open **Files** and check for both messages and the replies, including the last one. They may be in separate notes. If only build 41 appears, you verified one save. Test a fresh chat separately.

**Local Codex.** The optional [Codex capture adapter](https://github.com/personal-ai-systems/personal-vault/blob/main/docs/codex-memory.md#install-once-for-the-local-client) can automatically save new messages and final replies it sees in the main chat. It requires a separate installation and capture is off by default. The desktop **Connect AI Assistant…** menu copies setup instructions. Connecting Codex does not turn on capture.

**Another assistant.** Use [Claude Desktop](#connect-claude-desktop) for ordinary chat. Connect [Claude Code](#connect-claude-code) or [Codex](#connect-codex) through MCP, a way for apps to request tools, or give a trusted local app [folder access](#work-directly-with-files). Ask about a past decision in a fresh chat and [check the source it read](#verify-a-real-read). A successful read tells you it can find the past. Check for the new conversation in **Files** to see whether that app also saves chats.

The examples use fictional data. The [coffee maker photo](#find-a-chat-and-its-photo) was generated with AI. The setup steps below use **App Lab**, the sample Vault for the [notes app](#one-project-across-two-models).

## Install the app

### Mac with Apple Silicon

1. Check **Apple menu → About This Mac** for an Apple M-series chip. Download the [Mac DMG](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal.Vault-0.2.1-preview.20-arm64.dmg).
2. Open the DMG, drag **Personal Vault** into **Applications**, then eject the disk image. For the [Mac ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal.Vault-0.2.1-preview.20-arm64-mac.zip), extract it and move the app into **Applications**.
3. Open **Personal Vault** from Applications. This preview has an ad hoc signature and lacks Apple notarization. If macOS blocks an unverified developer, check the source and checksum below. Only if you trust the download, look for **System Settings → Privacy & Security → Open Anyway** after the first launch attempt. Stop if macOS reports malware or the option is unavailable. Leave system protections enabled.

### Windows x64

1. Check **Settings → System → About → System type** for an x64 processor. Download the [Windows installer](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal-Vault-0.2.1-preview.20-win-x64-setup.exe).
2. Run the installer for your Windows account. Open **Personal Vault** from Start. For the [Windows ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal-Vault-0.2.1-preview.20-win-x64.zip), select **Extract All** and open **Personal Vault.exe** from the extracted folder. Keep its supporting files together.
3. This preview is unsigned. If Windows blocks it, leave protection enabled and report the warning. Automated installer checks passed. A manual Windows 11 download and installation still needs confirmation.

### Check the download

Compare your file's SHA-256 with the matching filename in [SHA256SUMS.txt](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/SHA256SUMS.txt). In Terminal on Mac, run `shasum -a 256 "path to the downloaded file"`. In PowerShell on Windows, use `Get-FileHash -Algorithm SHA256 -Path "path to the downloaded file"`. A mismatch means stop and download again. A match verifies the file against the release checksum. It does not establish the publisher's identity.

### Update an existing installation

Save edits, back up the Vault folder, end connected client sessions and quit Personal Vault. On Mac, replace the app in Applications. On Windows, run the newer installer or extract the entire ZIP to a new application folder. Keep your Vault folder and settings. Open **About** and check for `0.2.1-preview.20`. Check a familiar note before reconnecting AI. If asked for a folder, choose **Open an existing folder** and select the original. There is no automatic updater in this preview.

## Connect AI Agents

Choose the app you use. Start with an empty test folder called **App Lab**. Once connected, [check whether a second assistant can find a decision](#verify-a-real-read).

- [Claude](#claude) — connect Desktop from the menu, set up Claude Code or share a note on the web.
- [ChatGPT and Codex](#chatgpt-and-codex) — bring in past ChatGPT conversations or connect Codex on this computer.
- [Other AI agents](#other-ai-agents) — choose a file, a folder or a connection to Vault tools.

### Claude

For everyday chat, use **Claude Desktop**. For coding, jump to [Claude Code](#connect-claude-code). In a browser, see [Claude on the web](#claude-on-the-web-and-google-drive).

#### Connect Claude Desktop

Use the regular Claude Desktop chat on the same computer as Personal Vault. Claude Code is a separate client.

1. Open Claude Desktop once and sign in. Save your work and fully quit Claude Desktop.
2. Open a test folder in Personal Vault. Choose **Personal Vault → Connect Claude Desktop…** in the application menu. The same button is available under **Connect AI Assistant…**.
3. Check the folder shown and choose **Connect**. Claude can read and change files in the selected Vault. Content it uses can go to Anthropic. Switching Vaults changes which folder Claude can access.
4. Keep Personal Vault open. Reopen Claude Desktop and start a fresh chat. Ask about a decision another assistant saved. For example, “How long did we decide to keep offline drafts? Which note says that?” Review any search and read requests. Compare the answer and source with the original in **Files**.

**Configured** means the local settings were saved. [See how we checked a real read](#from-codex-to-claude-desktop-free).

To disconnect, choose **Connect Claude Desktop… → Disconnect**, then fully quit and reopen Claude Desktop. This removes only the matching connection. Your files stay in place. If a different `personal_vault` entry exists, setup stops. Review the existing connection in Claude Desktop before retrying.

#### From Codex to Claude Desktop Free

On 14 December 2026, we tested preview.20 on macOS with an empty test Vault. Codex saved one note about a fictional project called Linden. It included a retention period and a randomly generated phrase so we could check the answer exactly.

We connected Claude Desktop through the app menu and opened a fresh incognito chat on the Free plan. We asked one question in Russian, translated here into English.

> What did we decide in project Linden about how long to keep drafts after disconnecting? Give the exact duration, the verification phrase and the source of the decision.

We gave Claude no file, path or search instructions. Claude chose Personal Vault on its own. We selected **Allow once** twice, first to search and then to read the note.

| What Claude found | Checked against the original |
| --- | --- |
| Keep drafts for **30 minutes** after disconnecting | Exact match |
| `atlas-895f33fae0f27ef7b6dc5c8b` | Exact match |
| `raw/2026/12/2026-12-14-linden-project-decision.md` | Exact match |

This confirmed that Claude could find a decision saved by Codex in this test. Connecting Claude Desktop does not automatically save every chat. To [try it yourself](#verify-a-real-read), use a new phrase and leave it out of your question.

#### Connect Claude Code

For the quickest setup, [copy the setup prompt](#connect-your-assistant) into Claude Code. You can also [open the folder directly](#work-directly-with-files).

For manual setup, use **Claude Code** in a local terminal. It adapts the same bridge using [Claude Code's documented stdio configuration](https://code.claude.com/docs/en/mcp). The bridge has been tested with an MCP client. This Claude Code recipe still needs confirmation in a live Claude session.

1. Start in a separate working directory where you want Claude Code to use the connection. Check `claude --version` and `claude mcp list`. If necessary, [install Claude Code](https://code.claude.com/docs/en/quickstart). Local scope registers the connection for you in this working directory.
2. Open **Personal Vault → Connect AI Assistant… → Advanced… → Copy command**. Paste the command into a local text editor. You do **not** need Codex installed. Keep all three quoted paths intact. Replace only the prefix through the double dash as shown below.

**Original prefix**

```text
codex mcp add personal_vault --env ELECTRON_RUN_AS_NODE=1 --
```

**Claude Code prefix**

```text
claude mcp add --scope local --env ELECTRON_RUN_AS_NODE=1 --transport stdio personal_vault --
```

3. Run the complete edited line with a space after `--` followed by the three original quoted paths. Run `claude mcp get personal_vault` from the same directory. Start `claude` there and check `/mcp`.
4. Keep Personal Vault open. Run the read test below. If there is no tool call, treat the connection as unverified.

#### Claude on the web and Google Drive

The desktop connection works on this computer. For ongoing access from Claude on the web, use an [authenticated remote MCP server](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) with access limited to what you intend to share. The desktop app does not publish your folder or set up this server.

**For a one-off question**, a recent backup can help. If you already keep individual files in Google Drive, use the [Google Drive connector](https://support.claude.com/en/articles/10166901-use-google-workspace-connectors) for a supported document, or download the relevant Markdown file and attach it if supported. You can also share a short excerpt. Check the file path, backup time and contents against the original. A link or ZIP alone does not give the assistant searchable notes.

A local agent such as Claude Code can read a synced copy with your permission when the file is available on disk. Verify the latest change first. Treat backup copies as read-only. A backup can lag behind or contain older versions. Keep edits in the original Vault and use its local connection for everyday work.

### ChatGPT and Codex

#### ChatGPT on the web or phone

Already have conversations in ChatGPT? [Import your OpenAI chat history](#import-chat-history) to make those conversations available to other assistants. An import brings in a snapshot. Future chats are not saved automatically. For a single question, share an excerpt you are comfortable sending.

#### Connect Codex

Codex is OpenAI’s coding assistant. It can use files on your computer when you give it access. Connecting Codex leaves your regular ChatGPT chats unchanged.

[Copy the setup prompt](#connect-your-assistant) into a local Codex session, or [work directly with files](#work-directly-with-files).

For manual setup, use the Codex CLI on the computer running Personal Vault. The [Codex MCP instructions](https://developers.openai.com/codex/mcp) cover client configuration.

1. Keep **App Lab** open in Personal Vault. In Terminal on Mac or PowerShell on Windows, run `codex --version` and `codex mcp list`. If `codex` is unavailable, [install Codex CLI](https://developers.openai.com/codex/cli/) first. If `personal_vault` already exists, check its configuration before replacing anything.
2. In the desktop application's **Personal Vault** menu, select **Connect AI Assistant… → Advanced… → Copy command**. Run that command in the terminal on this computer. It uses the installed app's paths, including spaces and quoting.
3. Run `codex mcp list` again. Look for `personal_vault`. Start a **new local Codex session** and inspect the available MCP tools with `/mcp`. Keep the Vault app open.
4. [Verify a real read](#verify-a-real-read). A listed server proves registration only.

The command registers a small program called a bridge. It reads the app's current connection details and talks to the selected Vault on this computer. The local port can change. Never paste a connection file, access token or guessed port into chat. Registering Codex does not enable a ChatGPT web connection or automatic chat capture.

### Other AI agents

For Qwen, Kimi or another model, check what the app running it can do. If it can open a folder, [give it access to App Lab](#work-directly-with-files). If it supports local MCP, [connect it to Vault tools](#other-clients). If it only accepts uploads, share a single file.

#### Choose how AI reads your Vault

The **client** is the program running the model's tools. Two clients using the same model can have very different access. Choose one route for the first test so you can tell which one worked.

| Your goal | What to use | What must be available |
| --- | --- | --- |
| Ask about a single document | Attach a copy of that file in a chat | A client that accepts that file type. Later edits require a new copy. |
| Search and save through Vault tools | Local MCP, short for Model Context Protocol | The desktop app open on the right folder and a client that can run a local stdio server |
| Work with files across an entire Vault | Direct folder access | A local agent with file tools and permission to use that folder. The desktop app can be closed. |

**Before connecting**, check which tools your client can use. The bridge exposes tools that can change files. Asking for a read-only check is a request to the agent, not a permission boundary. A local connection can still send selected content to a hosted model for processing. For offline use, check that the model, tools and inference all run locally.

#### Other clients

For a client with custom **stdio** support, use the three values after `--` in the app's copied command. Set the **executable** to the first path and provide the second and third paths as **two separate arguments** in order. Set the environment variable `ELECTRON_RUN_AS_NODE` to `1`. In separate input fields, omit shell quoting. Keep the connection file private.

A client that only accepts a remote URL cannot launch this local bridge. For a browser-only chat, attach an approved file or excerpt. A hosted chat cannot reach your desktop just by entering `localhost`. This preview does not set up a remote gateway.

#### Work directly with files

Use this route for Codex, Claude Code or another agent with filesystem tools. The model needs a client that can open files. A model loaded in a chat window alone may have no such tools.

1. Use **Show Vault in Finder** or **Show Vault in File Explorer**. Open a terminal **inside the App Lab folder**. Check the current path with `pwd` on Mac or `Get-Location` in PowerShell. Do not choose your home folder.
2. Start **one** client there. For Codex run `codex --sandbox read-only`. For Claude Code run `claude --permission-mode plan`. For a graphical agent, open the folder as its workspace and select review or read-only controls where available.
3. Once a writing agent has saved the example, run the [direct files test](#verify-a-real-read) in this read-only session. Inspect the file operation. A working directory guides the agent. The client's permissions determine which other files it can reach.
4. If you want edits, back up the folder and start a separate session there with `codex --sandbox workspace-write` or `claude` with normal permission prompts. Ask for a proposed change to one disposable file, review the diff and check the saved result in a text editor. Avoid concurrent edits to the same note.

Direct edits bypass the Vault app's recovery and link handling. A file move can break relative links. Keep attachments with their note. See [Codex CLI options](https://developers.openai.com/codex/cli/reference) and [Claude Code permissions](https://code.claude.com/docs/en/permissions) for the controls available in each client.

### Connect your assistant

This setup prompt works with [Codex](#connect-codex) and [Claude Code](#connect-claude-code). For [Claude Desktop](#connect-claude-desktop), use the app menu instead.

**Codex or Claude Code** — open Personal Vault, then paste one message into the assistant on the same computer. Your assistant needs permission to run local commands. You can stay in the chat. A browser-only chat cannot set this up on your computer.

1. Leave Personal Vault open on an empty test folder. For a new Vault, choose **Create a new Vault → Choose location…**, select an empty folder called **App Lab** and confirm with **Create Vault Here**.
2. Choose **Personal Vault → Connect AI Assistant… → Copy setup prompt** in the app. This copies instructions to your clipboard. You can also copy the same message below.
3. Paste into **Codex** or **Claude Code** on this computer. Review permissions before approving. The connection can read and change files in the open Vault. The setup check only lists up to one entry without opening documents.
4. If asked, start a new chat in the same project and paste the same message again. Look for **Connected** and a successful tool call.

```text
Connect this local Codex or Claude Code session to the running Personal Vault desktop app. Do the setup and check it for me. Reply in my language.

Use only this client's native MCP settings. Check for personal_vault first. Reuse a matching entry. Stop on conflicts or ambiguous paths. Never overwrite settings, install software, or expose credentials. Use the app's bundled bridge only.

Find the running Personal Vault executable. Its bridge is at Contents/Resources/app.asar/desktop/codex-mcp-bridge.cjs inside the Mac app, or resources/app.asar/desktop/codex-mcp-bridge.cjs beside the Windows EXE. Locate mcp-connection.json under personal-vault-ui in ~/Library/Application Support or %APPDATA%. Check existence only. If the app or file is missing, stop. Never open or paste that file. Only the bridge may read it.

Only if no registration exists, add personal_vault via this client’s CLI. Use the matching prefix below and append three separate absolute paths in order: app executable, bridge, connection file. Preserve spaces. Confirm registration.
Codex: codex mcp add personal_vault --env ELECTRON_RUN_AS_NODE=1 --
Claude Code: claude mcp add --scope local --env ELECTRON_RUN_AS_NODE=1 --transport stdio personal_vault --

Through this client's verified personal_vault tools, call vault_files_list with recursive=false and limit=1. Do not show filenames, read documents, change Vault files or use filesystem fallback. Report Connected only if the call succeeds, even if empty. If registered but tools need a fresh chat, say so. Otherwise explain the blocker and one next step. Do not claim saving or automatic capture was tested.
```

**What worked?** A successful check means the assistant reached the app. Next, [ask it to remember a decision and check it in a fresh chat](#verify-a-real-read). [Automatic chat capture](#what-gets-saved-today) is separate. Switching folders with **Personal Vault → Open another Vault…** changes which Vault the bridge can access.

**Need help?** If local setup is unavailable, see the manual steps for [Codex](#connect-codex) or [Claude Code](#connect-claude-code). You can also [compare access options](#choose-how-ai-reads-your-vault).

## Verify a real read

**In the first chat**, use an assistant with permission to write to the empty **App Lab** Vault. Try this example.

> On build 42, I edited a note offline and reconnected twice. I got two drafts. We decided to keep just one draft per note. Remember this in my Vault as “Offline drafts”. Add a “Test run” line with a random word you choose. Read it back and tell me the word and file path. If you can’t save it, tell me what failed.

With MCP, look for `capture_note` followed by `vault_files_read` on the returned path. With direct folder access, check that the agent wrote and reopened a file inside **App Lab**. A read-only agent can do the next step.

**In a fresh chat**, connect another assistant to the same folder, or start a new session with the first assistant. Leave the test result and random word out of your question. Choose the prompt for your connection.

**MCP test**

> Use only the personal_vault MCP tools. Search for “Offline drafts”, then read the matching Markdown file with vault_files_read. What failed and what should happen instead? Quote the Test run line and give the Vault-relative path. Show which tools you used. If unavailable or missing, say so. Do not use filesystem tools or change files.

**Direct files test**

> Use only local file tools in this folder. Find the Markdown file containing “Offline drafts” and read it. What failed and what should happen instead? Return the exact Test run line and the relative file path. If you cannot read it, say so. Do not use MCP or change files.

Check that the second assistant found the two drafts, the decision to keep one and the exact random word. Compare its path with **File details** in [Memory](#find-a-note). Check the tool activity to see which file it read.

If your client supports project instructions, try the following rule.

> When I continue earlier work, search the shared Vault and read the relevant conversation. Use my latest correction. Distinguish my decisions from suggestions. Give the source path and tell me if anything is missing or unclear. Answer unrelated questions directly. Ask before editing existing notes.

## Import chat history

Bring earlier conversations into a folder you own. **OpenAI ChatGPT is the only history import tested in this preview.** An import takes a snapshot. It does not connect an account, turn on automatic saving or grant another assistant access.

### OpenAI ChatGPT

1. **Request your history.** In the ChatGPT account you used on your phone or computer, choose **Settings → Data controls → Export data** and confirm. If the option is missing, check [OpenAI’s export instructions](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data).
2. **Download the ZIP to your computer.** Keep it private. Check that it contains `conversations.json`. The importer reads all eligible conversations in that file. If you only want to try it out, use a separate private Vault with no assistants connected.
3. **Open Personal Vault.** [Install the app](#install-the-app) if needed. Check the selected folder, then choose **Settings → Import OpenAI data…** and select the ZIP or its extracted `conversations.json` file. In an empty Vault you can also choose **Import ChatGPT conversations**.
4. **Check the result.** Review the import counts. In **Memory → All**, search for a distinctive phrase and open the conversation. Check your messages, a correction and the assistant’s replies. In **Files**, look under `raw/YYYY/MM/` for the readable Markdown file.

**What to keep.** The importer follows the active conversation branch when available and saves text. Keep the original export for other branches, images and attachments. A later export adds new conversations but skips any conversation ID already imported, even if that chat now has more messages.

### Claude

**Planned.** You can already [export Claude history](https://support.claude.com/en/articles/9450526-export-your-claude-data) from an individual account on the web or in Claude Desktop. Choose **Settings → Privacy → Export data**. Keep the download private. Personal Vault cannot yet import a Claude archive. The OpenAI importer expects a different format.

### Qwen, Kimi and other providers

**Planned.** These history imports are untested and unavailable in this preview. A connected assistant may still be able to [read existing Vault files](#work-directly-with-files).

## Find a note

After your assistant [saves the test result](#verify-a-real-read), you can check it in the desktop app.

- **Memory → Recent** opens with the 50 most recently updated memories. Search for `reconnect`. Switch to **All** to repeat the search across older memories too.
- **Files** searches the visible folder tree, including material outside Memory. Use it for attachments or a filename you remember. Selecting another section clears the search.

![Memory showing the saved Offline drafts test result](memory.png)

Click a result to preview it. Double-click or choose **Expand preview** to read it in a larger window. Press **Esc** to return. **File details** shows the relative path.

### Change the appearance

Open **Settings → Appearance**. **System** follows your computer’s theme. Choose **Light** or **Dark** to keep that theme when your computer changes. The app remembers your choice on this device. It leaves your notes and attachments unchanged.

In **Files** and **Projects**, use **↑ Up** to go to the parent folder or select a folder name in the path to jump directly to it.

## Organize without copying

1. Open **Projects → New project**, enter `Notes app` and choose **Create project**.
2. Open the project and choose **Add existing**. Find **Offline drafts** and select it. The project now points to the original. The screenshot also shows a separate `Test plan.md` saved inside the project folder.
3. Choose the linked note to read it. **Remove from project** removes only that link. You can link one note from several projects.

![Notes app displays a project document and a link to the original Offline drafts note](project.png)

Choose **Open in Files** to see the project folder. The links live in `structured/projects/Notes app/project-links.md`. Click a parent folder in the path or use **Up**. If you rename a target outside the app, check the new path, add the correct file and remove the obsolete link.

## Sync with Google Drive

Google Drive for desktop can sync your existing Vault folder on Mac or Windows. You keep working in the same local folder. The notes and attachments appear as individual files in Drive, so you can find a single photo without downloading a ZIP.

**Before you start**, try a folder containing a sample note and photo. Review everything inside the folder before syncing private conversations. Check the Google account, sharing settings and available storage. Photos, videos and exports can take much more space than text. If you already sync this folder, skip to the checks below.

1. Install [Google Drive for desktop](https://support.google.com/drive/answer/10838124?hl=en) and sign in to the account you want to use.
2. In Personal Vault, choose **Show Vault in Finder** on Mac or **Show Vault in File Explorer** on Windows. Locate the folder containing the whole Vault.
3. Open the Drive icon in the Mac menu bar or Windows notification area. Choose **Settings → Preferences**. In the section for folders on this computer, choose **Add folder** and select that Vault folder.
4. Select **Sync with Google Drive** and save. Leave Google Photos backup off for this folder to avoid uploading photos twice. Wait for Drive to finish syncing. See [Google’s folder sync settings](https://support.google.com/drive/answer/16631477).

**Check the result.** Open [Computers in Google Drive](https://drive.google.com/drive/computers), select your computer and find the Vault. Check that the sample Markdown file and its matching `.assets` folder are both there. Add a distinctive word to the local sample note. After sync finishes, download the note to a separate folder and check for that word.

**Keep a separate backup.** Sync works both ways. Deleting a file in Drive can also remove it from your computer. Keep a [recoverable copy](#recover-and-back-up) outside the synced folder.

## Sync with iCloud Drive

On a Mac, you can open a folder in iCloud Drive as your Vault. Finder handles sync. You can leave **Desktop & Documents Folders** off if you only want to add your Vault.

**Before you start**, try a sample note and photo. Check your Apple Account, available storage and folder sharing. Everything in the folder can sync, including private conversations. Choose one sync service for the working folder.

1. **Turn on iCloud Drive.** Open **Apple menu → System Settings → your name → iCloud → Drive** and enable **Sync this Mac**. See [Apple’s setup guide](https://support.apple.com/en-us/118443).
2. **Choose your folder in Finder.** Open **iCloud Drive** in the sidebar. For a new Vault, create an empty folder called `Personal Vault`. If your Vault already appears in iCloud Drive, including under Documents, use that folder and skip the copy.
3. **If your existing Vault is elsewhere**, choose **Personal Vault → Show Vault in Finder** to locate it. Finish edits and pause any assistants writing to it. Copy the entire Vault folder with **Command-C** and paste it into iCloud Drive with **Command-V**. Keep the original until you have checked the copy. Avoid merging folders with the same name.
4. **Keep files on your Mac.** Control-click the Vault folder in Finder and choose **Keep Downloaded** if available. Wait for syncing to finish. See [Apple’s guide to offline files](https://support.apple.com/en-gb/guide/mac-help/mchl1a02d711/27/mac/27).
5. **Open the iCloud folder in Personal Vault.** Choose **Personal Vault → Open another Vault… → Open an existing folder**. On first launch, choose **Open an existing folder** directly. Select the Vault folder in iCloud Drive and click **Open**. Use this folder for future edits. Check any assistants that use a saved folder path before resuming them.

**Check the result.** Add a distinctive word to a sample note. After sync finishes, open [iCloud Drive on the web](https://www.icloud.com/iclouddrive/) or **Files → Browse → iCloud Drive** on an iPhone signed in to the same account. Check the updated note and the photo inside its matching `.assets` folder. To test offline access, disconnect the Mac from the internet and open both files in Finder, then reconnect.

**Keep a separate backup.** Deletions can sync across devices. Keep a [recoverable copy](#recover-and-back-up) outside iCloud Drive.

## Recover and back up

To try recovery, delete a disposable note in the app, open **Recently Deleted**, check **Original folder** and choose **Restore**. Check the note and its attachments. If the original path is occupied, preserve both versions before resolving the conflict. Files removed by an external program may be absent from Recently Deleted.

For a backup, finish edits and copy the entire Vault folder, including attachments and linked originals, to a separate location. Restore a copy into an empty folder, open that folder in Personal Vault and test a note, an attachment and a project link. Switch back to your working folder afterwards. This preview does not provide automatic cloud backup.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| My Vault looks empty after updating | Confirm the selected folder with the application menu. Open the existing folder before considering another import. |
| Memory cannot find a file | Switch from Recent to All, then try Files. Check the original path and refresh after external edits. |
| The server is listed but unavailable | Reopen the app, confirm the folder and reconnect in a fresh session. After moving the app, check the registered executable path. Claude Code local scope also requires the original working directory. |
| The assistant knows an old answer | Change the test run label and check tool activity and path in a fresh chat. Check for a second registration or an old attachment. |
| I want to disconnect | Quit the desktop app to stop its bridge requests. To remove only the registration you created here, use `codex mcp remove personal_vault` or `claude mcp remove --scope local personal_vault` in the original project. Check the client list. Revoke any separate folder permissions in that client too. |
| Installation or recovery fails | Preserve the original folder. [Report a problem](https://github.com/personal-ai-systems/personal-vault-ui/issues) with the app version, operating system, steps and exact error. Remove names, personal paths, credentials and private notes from screenshots. Never attach your Vault or export. |
