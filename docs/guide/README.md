# Personal Vault user guide

**Switch AI assistants without starting over.** Personal Vault gives your assistants a shared memory in a folder you own. When the app you chat in supports automatic saving and you turn it on, you just talk. It saves your messages and the assistant’s replies. The next assistant can look up what you already decided.

**Desktop preview.17** · Apple Silicon Mac and Windows x64 · [Downloads and checksums](https://github.com/personal-ai-systems/personal-vault-ui/releases/tag/v0.2.1-preview.17)

## From your phone to a new assistant

Imagine planning a seed swap for your garden club. In this example, each assistant can search your Vault when it needs the earlier conversation.

1. **ChatGPT on your phone.** You say, “Let’s use the blue pavilion on Saturday.” ChatGPT drafts an invitation. You correct it, “Make that Sunday at 10. Keep it free.”
2. **Claude on your laptop.** Once the conversation is in your Vault, you ask, “Can you shorten the invitation?” Claude can read the original exchange and use your Sunday correction.
3. **A new chat in Codex.** You ask, “Add the seed swap to our website.” With access to the same Vault, Codex can find the details and write “Sunday at 10 · Blue pavilion · Free.” You never had to repeat them.

The same idea works with an app running DeepSeek, Kimi or Qwen. Each app needs a way to search the same Vault. To pass its own conversations on to the next assistant, it also needs a way to save them.

## What gets saved today

**ChatGPT on a phone.** Preview.17 does not collect these chats automatically. [OpenAI currently supports custom MCP connections on the web only](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt). To try the example today, bring the conversation over once.

1. Request a [ChatGPT data export](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) from the account you used on your phone. Check that it includes the conversation.
2. On your computer, [install Personal Vault](#install-the-app) and open a private Vault. Choose **Settings → Import OpenAI data…** and select the export ZIP containing `conversations.json`. This imports conversation text from across the export, so check what is in it before giving another app access.
3. Search **Memory → All** for a distinctive phrase. Open the conversation and check both your messages and the replies.

**An import is a snapshot.** A later export can add new conversations. If the Vault already has a conversation with the same ID, the importer skips it, even if you added more messages.

**Local Codex.** The optional [Codex capture adapter](https://github.com/personal-ai-systems/personal-vault/blob/main/docs/codex-memory.md#install-once-for-the-local-client) can automatically save new messages and final replies it sees in the main chat. It requires a separate installation and capture is off by default. The desktop **Connect Codex…** menu gives Codex tools to use your Vault. It does not turn on capture.

**Another assistant.** Connect [Claude Code](#connect-claude-code) or [Codex](#connect-codex) through MCP, a way for apps to request tools, or give a trusted local app [folder access](#work-directly-with-files). Ask about a past decision in a fresh chat and [check the source it read](#verify-a-real-read). A successful read tells you it can find the past. Check for the new conversation in **Files** to see whether that app also saves chats.

The screenshots below use a fictional garden club. Try the setup with sample data first.

## Install the app

### Mac with Apple Silicon

1. Check **Apple menu → About This Mac** for an Apple M-series chip. Download the [Mac DMG](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.17/Personal.Vault-0.2.1-preview.17-arm64.dmg).
2. Open the DMG, drag **Personal Vault** into **Applications**, then eject the disk image. For the [Mac ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.17/Personal.Vault-0.2.1-preview.17-arm64-mac.zip), extract it and move the app into **Applications**.
3. Open **Personal Vault** from Applications. This preview has an ad hoc signature and lacks Apple notarization. If macOS blocks an unverified developer, check the source and checksum below. Only if you trust the download, look for **System Settings → Privacy & Security → Open Anyway** after the first launch attempt. Stop if macOS reports malware or the option is unavailable. Leave system protections enabled.

### Windows x64

1. Check **Settings → System → About → System type** for an x64 processor. Download the [Windows installer](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.17/Personal-Vault-0.2.1-preview.17-win-x64-setup.exe).
2. Run the installer for your Windows account. Open **Personal Vault** from Start. For the [Windows ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.17/Personal-Vault-0.2.1-preview.17-win-x64.zip), select **Extract All** and open **Personal Vault.exe** from the extracted folder. Keep its supporting files together.
3. This preview is unsigned. If Windows blocks it, leave protection enabled and report the warning. Automated installer checks passed. A manual Windows 11 download and installation still needs confirmation.

### Check the download

Compare your file's SHA-256 with the matching filename in [SHA256SUMS.txt](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.17/SHA256SUMS.txt). In Terminal on Mac, run `shasum -a 256 "path to the downloaded file"`. In PowerShell on Windows, use `Get-FileHash -Algorithm SHA256 -Path "path to the downloaded file"`. A mismatch means stop and download again. A match verifies the file against the release checksum. It does not establish the publisher's identity.

### Update an existing installation

Save edits, back up the Vault folder, end connected client sessions and quit Personal Vault. On Mac, replace the app in Applications. On Windows, run the newer installer or extract the entire ZIP to a new application folder. Keep your Vault folder and settings. Open **About** and check for `0.2.1-preview.17`. Check a familiar note before reconnecting AI. If asked for a folder, choose **Open an existing folder** and select the original. There is no automatic updater in this preview.

## Save your first note

This optional exercise gives you a safe example to search for without importing private chats. With automatic capture enabled in a supported app, you can skip writing notes by hand.

1. Choose **Create a new Vault → Choose location…** and select an empty folder named **Garden Club**. Confirm the path with **Create Vault Here**. Alternatively, choose **Open an existing folder** to work with files already there. Edits affect those files directly.
2. Check the folder name above **Memory**. To switch later, use the **Personal Vault → Open another Vault…** application menu.

![Empty Garden Club Vault showing Add your first memory and Import ChatGPT conversations](welcome.png)

3. Choose **Add to memory**. Enter `Seed swap.md` as the title. In the body, write a decision you want to find again. The first line below makes a heading.

```markdown
# Seed swap

We chose the blue pavilion for the spring seed swap.

## Bring along

- Paper envelopes
- A pencil for each table
- Basil and sunflower seeds
```

![Add to memory with a filename and the seed swap decision ready to save](write.png)

4. Choose **Save**. Open **File details** and check the relative path. From **Personal Vault → Show Vault in Finder** or **Show Vault in File Explorer**, follow that path and open the Markdown file in a text editor. The sentence should match.

![Saved note selected in Memory with the formatted decision and supply list in the preview](memory.png)

Click a note to preview it. Double-click or use **Expand preview** to read in a larger window. Press **Esc** to return. Use **Edit → Save changes** for revisions. **Attach file** adds an attachment next to the note in a `.assets` folder. Keep the pair together when copying.

## Find a note or import chats

- **Memory → Recent** opens with the 50 most recently updated memories. Search for `pavilion`. Switch to **All** to repeat the search across older memories too.
- **Files** searches the visible folder tree, including material outside Memory. Use it for attachments or a filename you remember. Selecting another section clears the search.
- For earlier ChatGPT conversations, follow the [import steps](#what-gets-saved-today). The importer saves conversation text under `raw`. Keep the original export private for any images and files it contains.

## Organize without copying

1. Open **Projects → New project**, enter `Spring fair` and choose **Create project**.
2. Open the project and choose **Add existing**. Find **Seed swap** and select it. The project now points to the original. The screenshot also shows a separate `Table layout.md` saved inside the project folder.
3. Choose the linked note to read it. **Remove from project** removes only that link. You can link one note from several projects.

![Spring fair displays a project document and a link to the original Seed swap note](project.png)

Choose **Open in Files** to see the project folder. The links live in `structured/projects/Spring fair/project-links.md`. Click a parent folder in the path or use **Up**. If you rename a target outside the app, check the new path, add the correct file and remove the obsolete link.

![Files shows the Spring fair folder, clickable parent folders, Up and project-links.md](files.png)

## Recover and back up

To try recovery, delete a disposable note in the app, open **Recently Deleted**, check **Original folder** and choose **Restore**. Check the note and its attachments. If the original path is occupied, preserve both versions before resolving the conflict. Files removed by an external program may be absent from Recently Deleted.

For a backup, finish edits and copy the entire Vault folder, including attachments and linked originals, to a separate location. Restore a copy into an empty folder, open that folder in Personal Vault and test a note, an attachment and a project link. Switch back to your working folder afterwards. This preview does not provide automatic cloud backup.


## Choose how AI reads your Vault

The **client** is the program running the model's tools. Two clients using the same model can have very different access. Choose one route for the first test so you can tell which one worked.

| Your goal | What to use | What must be available |
| --- | --- | --- |
| Ask about a single document | Attach a copy of that file in a chat | A client that accepts that file type. Later edits require a new copy. |
| Search and save through Vault tools | Local MCP, short for Model Context Protocol | The desktop app open on the right folder and a client that can run a local stdio server |
| Work with files across an entire Vault | Direct folder access | A local agent with file tools and permission to use that folder. The desktop app can be closed. |

**Before connecting**, use a disposable folder. The bridge exposes tools that can change files. Asking for a read-only check is a request to the agent, not a permission boundary. Check tool approvals in your client. A local connection can still send selected content to a hosted model for processing. For offline use, check that the model, tools and inference all run locally.

## Connect Codex

Use the Codex CLI on the computer running Personal Vault. The [Codex MCP instructions](https://developers.openai.com/codex/mcp) cover client configuration.

1. Keep **Garden Club** open in Personal Vault. In Terminal on Mac or PowerShell on Windows, run `codex --version` and `codex mcp list`. If `codex` is unavailable, [install Codex CLI](https://developers.openai.com/codex/cli/) first. If `personal_vault` already exists, check its configuration before replacing anything.
2. In the desktop application's **Personal Vault** menu, select **Connect Codex… → Copy command**. Run that command in the terminal on this computer. It uses the installed app's paths, including spaces and quoting.
3. Run `codex mcp list` again. Look for `personal_vault`. Start a **new local Codex session** and inspect the available MCP tools with `/mcp`. Keep the Vault app open.
4. [Verify a real read](#verify-a-real-read). A listed server proves registration only.

The command registers a small program called a bridge. It reads the app's current connection details and talks to the selected Vault on this computer. The local port can change. Never paste a connection file, access token or guessed port into chat. Registering Codex does not enable a ChatGPT web connection or automatic chat capture.

## Connect Claude Code

This example uses **Claude Code** in a local terminal. It adapts the same bridge using [Claude Code's documented stdio configuration](https://code.claude.com/docs/en/mcp). The bridge has been tested with an MCP client. This Claude Code recipe still needs confirmation in a live Claude session.

1. Start in a separate working directory where you want Claude Code to use the connection. Check `claude --version` and `claude mcp list`. If necessary, [install Claude Code](https://code.claude.com/docs/en/quickstart). Local scope registers the connection for you in this working directory.
2. Open **Personal Vault → Connect Codex… → Copy command**. Paste the command into a local text editor. You do **not** need Codex installed. Keep all three quoted paths intact. Replace only the prefix through the double dash as shown below.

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

### Other clients

For a client with custom **stdio** support, use the three values after `--` in the app's copied command. Set the **executable** to the first path and provide the second and third paths as **two separate arguments** in order. Set the environment variable `ELECTRON_RUN_AS_NODE` to `1`. In separate input fields, omit shell quoting. Keep the connection file private.

A client that only accepts a remote URL cannot launch this local bridge. For a browser-only chat, attach an approved file or excerpt. A hosted chat cannot reach your desktop just by entering `localhost`. This preview does not set up a remote gateway.

## Work directly with files

Use this route for Codex, Claude Code or another agent with filesystem tools. The model needs a client that can open files. A model loaded in a chat window alone may have no such tools.

1. Use **Show Vault in Finder** or **Show Vault in File Explorer**. Open a terminal **inside the Garden Club folder**. Check the current path with `pwd` on Mac or `Get-Location` in PowerShell. Do not choose your home folder.
2. Start **one** client there. For Codex run `codex --sandbox read-only`. For Claude Code run `claude --permission-mode plan`. For a graphical agent, open the folder as its workspace and select review or read-only controls where available.
3. Run the test below with the **direct files** wording. Inspect the file operation. A working directory guides the agent. The client's permissions determine which other files it can reach.
4. If you want edits, back up the folder and start a separate session there with `codex --sandbox workspace-write` or `claude` with normal permission prompts. Ask for a proposed change to one disposable file, review the diff and check the saved result in a text editor. Avoid concurrent edits to the same note.

Direct edits bypass the Vault app's recovery and link handling. A file move can break relative links. Keep attachments with their note. See [Codex CLI options](https://developers.openai.com/codex/cli/reference) and [Claude Code permissions](https://code.claude.com/docs/en/permissions) for the controls available in each client.

## Verify a real read

In Personal Vault, edit **Seed swap**. Add a line beginning with `Meeting code:` followed by a new random word of your choice. Save the note. Keep the word out of the prompt and start a fresh chat.

**MCP test**

> Use only the personal_vault MCP tools. Search for “Seed swap”, then read the matching Markdown file with vault_files_read. Quote the Meeting code line and give the Vault-relative path. Show which tools you used. If unavailable or missing, say so. Do not use filesystem tools or change files.

**Direct files test**

> Use only local file tools in this folder. Find Seed swap.md and read it. Return the exact Meeting code line and the relative file path. If you cannot read it, say so. Do not use MCP or change files.

Compare the answer with **File details** and the saved line. Check the client's tool activity for the search and read. Change the word and repeat in a fresh chat to check freshness. A plausible summary without a matching read is insufficient.

**Optional save test** in a disposable Vault with MCP writes enabled

> Use capture_note once to save a new note titled “Garden check” with the text “Bring spare labels.” Read the returned path with vault_files_read. Report the exact path and saved text. If the save or read fails, stop and report which step failed. Do not retry or write directly.

Find that file in **Files** and open it outside the app. Connecting a model does not make it consult the Vault for every question. If your client supports project instructions, try the following rule.

> When I continue earlier work, search the shared Vault and read the relevant conversation. Use my latest correction. Distinguish my decisions from suggestions. Give the source path and tell me if anything is missing or unclear. Answer unrelated questions directly. Ask before editing existing notes.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| My Vault looks empty after updating | Confirm the selected folder with the application menu. Open the existing folder before considering another import. |
| Memory cannot find a file | Switch from Recent to All, then try Files. Check the original path and refresh after external edits. |
| The server is listed but unavailable | Reopen the app, confirm the folder and reconnect in a fresh session. After moving the app, check the registered executable path. Claude Code local scope also requires the original working directory. |
| The assistant knows an old answer | Change the meeting code and check tool activity and path in a fresh chat. Check for a second registration or an old attachment. |
| I want to disconnect | Quit the desktop app to stop its bridge requests. To remove only the registration you created here, use `codex mcp remove personal_vault` or `claude mcp remove --scope local personal_vault` in the original project. Check the client list. Revoke any separate folder permissions in that client too. |
| Installation or recovery fails | Preserve the original folder. [Report a problem](https://github.com/personal-ai-systems/personal-vault-ui/issues) with the app version, operating system, steps and exact error. Remove names, personal paths, credentials and private notes from screenshots. Never attach your Vault or export. |
