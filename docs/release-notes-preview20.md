# Preview.20 — Connect Claude Desktop and read saved conversations more easily

In a fresh Claude Desktop chat, ask about a decision another assistant saved. You can now set up the local connection from Personal Vault without a terminal.

1. Open Claude Desktop once, sign in and fully quit it.
2. Open a test folder in Personal Vault. Choose **Personal Vault → Connect Claude Desktop…**. Check the folder and select **Connect**.
3. Keep Personal Vault open and reopen Claude Desktop. Ask about the decision, review the search and read requests, and compare the answer with the original file.

Claude can read and change files in the open Vault. The connection follows folder changes and content Claude reads may go to Anthropic. To remove it, use the same menu, select **Disconnect** and restart Claude Desktop. This setup does not automatically save chats or connect Claude on the web.

Memory and search now show larger titles, excerpts, dates and labels. Saved Markdown is easier to read in previews and the expanded reader. The existing setup prompt for Codex and Claude Code remains under **Connect AI Assistant…**.

## Install or update

- **Apple Silicon Mac** · Download the DMG or Mac ZIP and replace Personal Vault in Applications.
- **Windows x64** · Run the EXE installer or extract the entire Windows ZIP into a new folder.

Save open edits, back up your folder, close connected sessions and quit Personal Vault before upgrading. Keep your existing Vault and settings. No migration is required. Check **About** for `0.2.1-preview.20`.

The Mac app has an ad hoc signature and has not been notarized by Apple. The Windows installer is unsigned. Your operating system may warn or block installation. Keep security protections enabled.

Use `SHA256SUMS.txt` to verify downloads and `source-revisions.json` to identify the build and source commits.

[User guide](https://personal-ai-systems.github.io/personal-vault-ui/#connect-claude-desktop) · [Testing checklist](https://github.com/personal-ai-systems/personal-vault-ui/blob/v0.2.1-preview.20/docs/testing-preview.md) · [Report an issue without private data](https://github.com/personal-ai-systems/personal-vault-ui/issues)
