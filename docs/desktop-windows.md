# Windows desktop preview

The Desktop preview GitHub Actions workflow builds on Windows x64 as well as
macOS arm64. Windows produces a current-user NSIS installer (`.exe`) and a ZIP
of the unpacked application, with checksums and exact UI/Core source revisions.
The existing public Mac preview.16 remains a separate, unchanged release.

## Installation

After a successful Windows workflow run, download its `windows-x64` artifact
from Actions and extract it. Run `Personal-Vault-<version>-win-x64-setup.exe`,
then open Personal Vault from the Start menu. A fresh installation offers a new
Vault or an existing readable folder. Users do not need Node.js or MCP setup.

The installer is per-user and does not request elevation or automatically open
the app. For an update, save edits, quit the app and run the new installer.
Keep the existing Vault folder and settings. Uninstallation is configured to
retain application data; the chosen Vault is separate from the app directory.

This is an **unsigned Windows preview**. SmartScreen or organizational policy
may warn or block execution. Do not disable Windows security protections.
Signing and reputation are separate release work. Windows ARM64, Windows on
ARM emulation and a browser-downloaded Windows 11 functional test are not
established by the x64 CI build.

Actions artifacts require GitHub sign-in and expire after 30 days. A separately
published GitHub prerelease is required for permanent anonymous downloads;
this build workflow does not create or replace releases automatically.

## Local build

Use Windows x64 and Node.js 24, with the UI and clean pinned Core checkouts as
sibling folders. Install both repositories' locked dependencies, then run:

```powershell
npm test
npm run test:mcp-bridge
npm run desktop:build
npm run test:desktop
node scripts/desktop-artifacts.mjs
```

If Core is elsewhere, set `$env:PERSONAL_VAULT_SOURCE` to its clean checkout at
the revision in `desktop/vault-dependency.json`. Unrelated dirty Core work must
not be silently bundled. Build Windows packages on Windows; this workflow does
not cross-package native runtime dependencies from a Mac.

## Local Codex connection

Use **Personal Vault → Connect Codex…**, copy the command and run it in
PowerShell. Start a new Codex conversation with Personal Vault running.
The copied command includes executable/descriptor paths, not a bearer token.
The app restricts its connection descriptor to the current Windows user with
a protected ACL. The bridge rechecks ownership and access before each request;
Unix permission bits are not treated as a Windows privacy guarantee.

## Verification scope

Both jobs run regressions, type checks, the MCP bridge and the pinned runtime
build. The Windows job installs the NSIS package on a disposable GitHub runner,
launches the actual installed executable against a temporary Vault, runs the
rendered UI/MCP/file suite, uninstalls it, and checks retained external Vault
and settings fixture bytes. Only a successful job uploads its installers.

The runner is Windows Server, not a substitute for a person's Windows 11
desktop, SmartScreen reputation or an interactive download/install review.
Never run the silent installer acceptance script on a personal machine; it is
restricted to GitHub's disposable Windows runner.
