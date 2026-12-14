# Personal Vault

**Your models can change. Your project memory stays on your computer.**

A local agent running Qwen tests your notes app and finds a bug. Reconnecting twice creates two drafts. The agent saves the steps and your decision to keep one draft per note. In a new chat, Claude or an OpenAI model can read that record through a connected client and suggest a fix. When you switch back, Qwen can use the same steps to test the next build.

Switch by hand or let a router choose the model. Either way, the shared context lives in ordinary Markdown files and attachments. You choose which clients can read them and where to back them up. A cloud model receives whatever its client sends.

**Bring your own backup.** Copy your Vault to an external drive or network storage (NAS), [sync the folder with Google Drive](docs/guide/README.md#sync-with-google-drive), [use iCloud Drive on Mac](docs/guide/README.md#sync-with-icloud-drive) or choose a backup tool for Amazon S3. Your files stay in a readable folder. Keep a separate backup because sync can propagate deletions.

[Try the two-model example](docs/guide/README.md#one-project-across-two-models) · [See a chat and its photo in Files](docs/guide/README.md#find-a-chat-and-its-photo) · [Keep a chat you might lose](docs/guide/README.md#keep-a-chat-you-might-lose)

**How conversations get saved.** A chat app with capture enabled saves both sides of the conversation as you talk. Preview.20 supports [importing ChatGPT history from your phone or computer](https://personal-ai-systems.github.io/personal-vault-ui/#import-chat-history) via an export. Automatic capture is available separately for [local Codex](https://github.com/personal-ai-systems/personal-vault/blob/main/docs/codex-memory.md). Connecting a client to search your Vault does not turn on chat capture.

This desktop app for **Windows x64 and macOS Apple Silicon** lets you browse, search and edit the conversations, notes and attachments in your folder. You can open them in Finder, File Explorer or a Markdown editor. See [platform support](https://github.com/personal-ai-systems/personal-vault#platform-support) for other devices.

The MVP interface and documentation are in English. Your saved files, memory,
archives and indexes can contain any language and are not translated. Additional
interface languages may be added later; using English is not a requirement for
your own content.

**[Read the illustrated user guide](https://personal-ai-systems.github.io/personal-vault-ui/)** · [Install or update](https://personal-ai-systems.github.io/personal-vault-ui/#install-the-app) · [Connect AI Agents](https://personal-ai-systems.github.io/personal-vault-ui/#connect-ai-agents) · [Direct folder access](https://personal-ai-systems.github.io/personal-vault-ui/#work-directly-with-files)

## Why use Personal Vault?

- **Switch AI models without rebuilding your memory.** Your saved context lives in your folder instead of being trapped inside one provider's chat history.
- **Choose the right model for each job.** Use OpenAI GPT or Codex models, Anthropic Claude, Google Gemini, DeepSeek, Kimi, or local models such as Llama, Qwen and Mistral through a suitable client.
- **Use it without AI.** The desktop app and ordinary files work on their own. No connector or MCP setup is required.
- **Connect AI when it helps.** A compatible client can use the optional MCP interface to list, read, search, create and update the same files.
- **Stay in control.** There is no hidden canonical database, required account or cloud subscription. You choose the folder and your backup.

## Three ways to use it

1. **As a desktop app:** choose a folder, then browse, search and edit your notes.
2. **As ordinary files:** open them directly or give selected files to any AI client that accepts file input.
3. **Through MCP:** connect a compatible AI client for controlled access to the Vault's file tools.

Personal Vault does not bundle model subscriptions or automatically connect every provider. Model support depends on the client you use and the access you grant it. Switching models preserves your files; the new client still needs to load the relevant context.

## Try the early preview

**New in preview.20** — [Connect Claude Desktop](docs/guide/README.md#connect-claude-desktop) directly from the Personal Vault menu. The desktop reader also has larger text. For web access, see [remote MCP and backup copies](docs/guide/README.md#claude-on-the-web-and-google-drive).

**Codex and Claude Code** — Choose **Personal Vault → Connect AI Assistant… → Copy setup prompt**. Paste the message into Codex or Claude Code on this computer. Your assistant can set up and check the connection after you review its permission requests.

| Preview.20 | Installer | ZIP alternative |
| --- | --- | --- |
| Windows x64 | [Download EXE](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal-Vault-0.2.1-preview.20-win-x64-setup.exe) | [Windows ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal-Vault-0.2.1-preview.20-win-x64.zip) |
| Mac — Apple Silicon | [Download DMG](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal.Vault-0.2.1-preview.20-arm64.dmg) | [Mac ZIP](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/Personal.Vault-0.2.1-preview.20-arm64-mac.zip) |

[SHA-256 checksums](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/SHA256SUMS.txt) · [Release notes](https://github.com/personal-ai-systems/personal-vault-ui/releases/tag/v0.2.1-preview.20) · [Build/source receipt](https://github.com/personal-ai-systems/personal-vault-ui/releases/download/v0.2.1-preview.20/source-revisions.json)

These are public GitHub prerelease downloads: no sign-in is needed, and they have
no scheduled Actions artifact expiry. Both native builds pass their automated
UI/MCP checks; Windows also passes installer/uninstaller checks on a disposable
Windows runner. Manual Windows 11 browser-download acceptance is still pending.

### Windows

Download and run the EXE, then open **Personal Vault** from the Start menu.
It installs for your user without administrator elevation. To update, save your
notes, quit the app and run the new installer; keep your Vault folder and
settings. See [Windows instructions](docs/desktop-windows.md).

This preview is unsigned, so SmartScreen or organizational policy may warn or
block it. Keep Windows security protections enabled. Windows ARM64 is not tested.

### Mac

For Macs with an Apple M-series chip; Intel Macs are not supported by this build.

1. Open the DMG and drag **Personal Vault** into **Applications**.
2. Open the app. This preview is ad-hoc signed but is not Developer ID signed or notarized: macOS may block it. If you choose to proceed, use **System Settings → Privacy & Security → Open Anyway** after the first launch attempt. A new preview build may require this approval again. Do not disable macOS security globally.
3. Create a new Vault or open an existing folder. Personal Vault does not move or import anything automatically.

**Upgrading?** Save open notes, quit Personal Vault and replace the app in
Applications. Keep your existing Vault folder and settings; do not delete the
old app first or choose Keep Both. Open the installed copy and check
**Personal Vault → About Personal Vault → 0.2.1-preview.20**. No Vault migration is
required. Automatic app updates are not included.

### Continue in a new chat on Mac or Windows

Keep the app open on a test folder. For Claude Desktop, choose **Personal Vault → Connect Claude Desktop…**, review access and restart Claude Desktop. For Codex or Claude Code, use **Personal Vault → Connect AI Assistant… → Copy setup prompt** or [copy the same message from the guide](https://personal-ai-systems.github.io/personal-vault-ui/#connect-your-assistant). The connection can read and change Vault files. The setup check only lists up to one entry. Once connected, ask it to remember a decision in your Vault. Then [check what another assistant can recall](docs/guide/README.md#verify-a-real-read) in a fresh chat.

To [import chat history](docs/guide/README.md#import-chat-history), open from **Settings → Import OpenAI data…**. Keep your original ZIP. The importer saves text and skips conversations with IDs already in your Vault, even if they have new messages.

This is an early test version, with rough edges. Start with copies of files you can afford to lose. Cloud backup/sync and automatic app updates are not included.

**[Report a problem or suggest an improvement](https://github.com/personal-ai-systems/personal-vault-ui/issues)** — tell us what you tried, what happened, and your operating-system version. Please leave private notes and personal information out of reports and screenshots.

[First-time testing and upgrade guide](docs/testing-preview.md)

Importing does not automatically connect ChatGPT to your folder or change its built-in memory. To ask about an imported conversation immediately, attach its Markdown file to a ChatGPT conversation. Automatic Vault search needs a separately configured MCP connection; the desktop app alone does not provide remote ChatGPT access.

## Find your way around

| Section | What it is for |
| --- | --- |
| **Memory → Recent** | The default view: your 50 most recently updated saved memories. |
| **Memory → All** | Browse all your saved notes and conversations. Switching range preserves your search and reruns it in that range. |
| **Projects** | Browse existing folders under `structured/projects`, create groups and link saved memories or files without copying their originals. |
| **Files** | Browse the original Vault folders and files, including technical material. Use clickable breadcrumbs or **Up** to navigate. |
| **Recently Deleted** | Restore memories deleted through the app. |

Projects and Files both have breadcrumbs and an Up button, with a compact menu
for long paths. Up stops at the project root in Projects and the selected Vault
root in Files. Double-click a memory/file, or use **Expand preview**, to read it
in a larger view.

Project grouping is manual and links whole files. Several groups may refer to
one original; removing a project link leaves that original untouched. Automatic
topic assignment and individual-message selection are not included. See
[Projects](docs/projects.md) for the readable link format and current limits.

## For developers

Edit [the guide source](docs/guide/README.md) and keep its screenshots in the same folder. After installing dependencies, run `node scripts/build-guide.mjs` and open `out/guide/index.html` locally. [Publish user guide](.github/workflows/guide.yml) deploys only `out/guide` to GitHub Pages when the guide, builder, dependency manifests or workflow change on `main`. You can also run it manually on `main`.

This repository contains the desktop interface and native packaging. The [Personal Vault engine](https://github.com/personal-ai-systems/personal-vault) handles file operations through a local MCP service, bundled with the desktop app. End users do not need Node.js or MCP configuration.

Keep both source repositories as sibling directories. See [Mac desktop development](docs/desktop-macos.md) and the [Windows x64 installer pipeline](docs/desktop-windows.md) for build instructions and limitations. GitHub Actions builds and tests both platforms; successful jobs upload installers with checksums as 30-day artifacts. The manual **Publish the tested installers** option publishes those files as public prerelease assets after verification. Public preview.20 downloads are linked above. Windows builds are unsigned and still need Windows 11 download/install acceptance.

Each public downloadable preview is built from its tagged release; later source changes and Actions artifacts are not silently substituted into that release.
