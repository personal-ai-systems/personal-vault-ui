# Personal Vault 0.2.1-preview.13

This Apple Silicon Mac preview resolves the remaining build-tool dependency
findings from preview.12, including the high-severity TAR finding. The full
dependency audit, including development tools, reports zero known
vulnerabilities after a clean installation. No audit exclusions or forced
builder downgrade are used.

Patched archive and pattern libraries are selected explicitly. A small MIT
compatibility workspace replaces the legacy temporary helper's obsolete
cleanup dependencies while preserving the installer's callback and exit-cleanup
behavior. Development builds now require Node.js 22.12 or newer; users of the
Mac app do not need Node.js.

The UI, Vault engine pin and readable memory files are unchanged from
preview.12. No raw records or attachments are migrated, moved or deleted.

## Install or upgrade

Save open edits, quit Personal Vault and replace the app in Applications with
the DMG or ZIP from this release. Retain your existing Vault folder and Library
settings. Check **Personal Vault → About Personal Vault → 0.2.1-preview.13**.
Follow the [install/testing checklist](testing-preview.md); archive hashes are
in `SHA256SUMS.txt`.

## Verification and limits

Seven new compatibility/security fixtures cover ASAR contents and links,
builder exclusions, brace-bearing paths, TAR round trips and symlink escapes,
and temporary-directory cleanup through the real installer adapter. These are
included in the normal test suite. See [the dated security status](security-status.md).

This remains an ad-hoc-signed Apple Silicon preview, without Developer ID,
notarization, an automatic updater or second-Mac acceptance. Audit coverage does
not prove absence of every security flaw. Windows/universal installer generation
is not claimed by the Mac ARM64 checks.
