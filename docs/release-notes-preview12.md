# Personal Vault 0.2.1-preview.12

An early Apple Silicon Mac preview. Memory remains ordinary Markdown and
attachments in the folder you choose; this update does not migrate your files.

## Changes

- Update Next.js from 16.4.2 to 16.4.6, including the November security fixes.
  Compatible updates also resolve the reported cross-spawn and Hono advisories.
- Remove the attachment-filename warning from Recent. In Files, expand
  **Attachment folders** to see exact locations and choose **Open in Files**.
- **Open folder** in a file preview now opens its containing Finder folder and
  selects that file, rather than opening the Vault root.
- Include the earlier daily conversation navigation, shared service-message
  classification, expanded reading through double-click/diagonal arrow, simpler
  navigation and authenticated local **Connect Codex…** flow.

Raw records and attachments are not moved, deleted or rewritten by this update.
Unknown or malformed records remain accessible; a missing same-named note is
not evidence that an attachment lost its content.

## Install or upgrade

Download the DMG or ZIP, save any open edits, quit Personal Vault and replace the
app in Applications. Keep your existing Vault folder and Library settings; do
not delete the old app's data or re-import your history just to upgrade.
Check **Personal Vault → About Personal Vault → 0.2.1-preview.12**.

Use the [install and testing checklist](testing-preview.md). Archive checksums
are in the release's `SHA256SUMS.txt`.

## Verification and limits

The production dependency audit reports zero known vulnerabilities. The full
development audit still reports 12 build-tool findings (11 moderate, 1 high);
see [the dated security status](security-status.md). This is not a claim that
the application has no security defects.

- Apple Silicon macOS only; no Intel, Windows or Linux installer.
- Ad-hoc signed, not Developer ID signed or notarized. macOS may require renewed
  approval in Privacy & Security; do not disable macOS security globally.
- ChatGPT is not connected automatically. Local Codex uses the optional
  registration flow; remote/mobile access requires separate secure setup.
- No built-in cloud sync, automatic updater or guaranteed unsaved-draft
  protection on application exit.
- The importer converts conversation text; referenced export attachments remain
  in the original export. Keep that export private.
- Local tests do not establish acceptance on a second Mac or another account.
