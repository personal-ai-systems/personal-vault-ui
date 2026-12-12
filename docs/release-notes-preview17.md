# Preview.17 — Windows build pipeline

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

This is a source/build revision, not an automatic release publication. Public
preview.16 installers are unchanged. Windows builds are unsigned; SmartScreen,
Windows 11 browser-download acceptance and Windows ARM64 remain separate gates.
See [Windows desktop preview](desktop-windows.md) for installation and testing.
