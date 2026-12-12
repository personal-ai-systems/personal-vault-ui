# Preview.17 — Windows and Mac desktop previews

Personal Vault now has a Windows x64 installer as well as the Apple Silicon Mac
preview. Both use the same readable folder, Memory, Projects and Files interface.
No Vault migration is required.

## Downloads

- Windows x64: `Personal-Vault-0.2.1-preview.17-win-x64-setup.exe` or ZIP.
- Mac Apple Silicon: `Personal.Vault-0.2.1-preview.17-arm64.dmg` or ZIP.
- `SHA256SUMS.txt` covers all four downloads. `source-revisions.json` records
  their exact UI/Core revisions and successful build run.

These public GitHub release assets need no sign-in and have no scheduled
Actions artifact expiry. Save edits and quit before updating. On Mac, replace
the app in Applications; on Windows, run the new per-user installer. Keep your
existing Vault folder and settings.

## Changes and checks

- GitHub Actions adds a Windows x64 job alongside the macOS arm64 build.
- Windows packaging produces a per-user NSIS installer and ZIP, with checksums
  and pinned source revisions. It preserves Vault files and application data.
- Native resource paths, npm execution and build metadata now follow the host
  platform. Mac packaging retains its existing targets and signing behavior.
- Local Codex registration uses PowerShell quoting on Windows. Its connection
  descriptor uses a protected current-user ACL, checked by the bridge before
  each request; Mac ownership/mode checks remain in place.
- Regression coverage includes supported targets, command argument preservation,
  packaging layout, private credentials, installer settings and the installed
  application's actual rendered/MCP workflow on a disposable Windows runner.

Both native builds run regressions, type checks and MCP tests. The Windows
installer is installed and its real rendered UI exercised on a disposable
Windows runner, then uninstalled with profile and Vault fixture retention checks.
The packaged Mac app also passes its rendered UI/MCP tests.

## Preview limits

Windows is unsigned; SmartScreen or organizational policy may warn or block it.
The Mac app is ad-hoc signed, not Developer ID signed or Apple-notarized. Keep
OS security protections enabled. Windows 11 browser-download/manual acceptance,
Windows ARM64, Intel Mac, Linux desktop packaging and automatic updates remain
outside this release's verified scope.

Start with a disposable test folder. Report the app version, OS, steps and
expected/actual result in [Issues](https://github.com/personal-ai-systems/personal-vault-ui/issues),
without private notes or personal information. See [Windows instructions](https://github.com/personal-ai-systems/personal-vault-ui/blob/v0.2.1-preview.17/docs/desktop-windows.md)
and the [testing guide](https://github.com/personal-ai-systems/personal-vault-ui/blob/v0.2.1-preview.17/docs/testing-preview.md).
