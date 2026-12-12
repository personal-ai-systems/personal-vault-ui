# Personal Vault UI - Agent Development Guide

## Project Context
You are building the independent desktop/file client for Personal Vault, a
user-owned memory store. Read `../personal-vault/docs/product-boundary.md`
before architecture or positioning changes. This client is not Personal
Assistant, a daily dashboard or an agent runtime. Saved memory stays in ordinary
Markdown and attachments in the selected folder; headers are optional.

## MVP language
The default interface and all public documentation are in English. Additional
interface translations are deferred. Preserve user filenames, memory, archives
and index content in their original language; do not translate stored data or
infer a user's language profile from their messages. Keep multilingual and
Unicode preservation tests. See the shared product boundary for this decision.

## Architecture
- **Storage**: readable originals, including new `raw/YYYY/MM/DD/<chat title>.md`
  captures and unchanged legacy/imported files. Optional source-linked daily
  navigation is documented in `../personal-vault/docs/daily-conversations.md`.
- **Frontend**: Next.js 16 (App Router) + TypeScript
- **UI Library**: shadcn/ui + Tailwind CSS
- **Markdown**: optional frontmatter parsed with `js-yaml`, `unified` for rendering
- **File Operations**: generic Vault MCP tools backed by the sibling `personal-vault` file library; do not duplicate file mechanics in UI routes.

## Vault client capabilities
1. **File Browser**: Navigate year/month structure, list files with metadata
2. **Markdown Viewer**: Render content with syntax highlighting, show frontmatter
3. **Search**: Search ordinary readable files; no required database.
4. **Editor**: Simple markdown editor for creating/editing files
5. **API Endpoints**: UI adapters for the real MCP service, not a second storage implementation.

## Current State
The project has a working Next.js/Electron desktop client with shadcn/ui
components. The Memory/Projects/Files redesign is published in Mac preview.16.
Preview.17 adds a Windows x64 build/acceptance pipeline; build artifacts and
published releases remain distinct. See its handoff below. Review code in:
- `app/` - Next.js app router pages
- `components/` - React components
- `lib/` - Utility functions (if exists)

## Development Rules
1. **Local-first**: Vault is the memory data store. Do not add a mandatory hidden
   database or replace readable files. File mechanics belong in the shared Vault
   library; UI routes use the generic MCP adapters rather than direct filesystem
   access. This does not prohibit other local applications from using the shared
   library directly.
2. **Portable**: Use relative paths inside the user-selected folder; never hardcode the developer's Vault.
3. **Simple UI**: Clean, fast, keyboard-navigable
4. **No WhatsApp**: Ignore any WhatsApp-related files in the vault

## Testing
Test ONLY with temporary fixture folders. Never use the real user Vault.
Desktop architecture and commands: see docs/desktop-macos.md and docs/desktop-windows.md.

Run `npm test` and `npm run test:desktop` after changes. The desktop suite must
exercise rendered buttons, not only direct HTTP calls: a missing browser Origin
header previously allowed the API test to pass while every real UI save failed.
Dates/files use newest modification first; calendar folders use newest first.
Health, Today and Planner belong to Assistant, not this desktop browser.

## Current redesign

Continue from `docs/simple-ui-redesign-handoff.md`. Normal navigation is Memory, Projects and Files, with Recently Deleted below. Projects is neutral folder/link organization under structured/projects; see docs/projects.md. It must not copy originals, infer assignments or start a model. Memory
contains Recent / All tabs and defaults to Recent on launch and sidebar entry. Archive is not a navigation
section or an action for active memories; legacy archived originals remain
readable and restorable through Files. User-facing
content is memory, not Note, Node, Capture, Entry or Record. Preserve internal
API names and readable paths; a vocabulary change is not a storage migration.
The default home is Memory → Recent. Files is the original filesystem browser,
starting at the selected Vault root, with folders, files and breadcrumbs.
Technical folders are intentionally accessible there, not in Memory or Recent.
Empty root archive/attachments trees are omitted from presentation only; populated
or unverified folders stay visible, and the file API remains unchanged.
Do not replace Files with a filtered media collection or duplicate it in Settings.
Search follows the selected section/range: Memory → Recent searches its newest
50 memories, Memory → All searches its full memory collection, and Files searches the whole visible
Vault tree regardless of the current folder. Changing the Memory range preserves
the query and reruns it in the new scope; changing sidebar sections clears it.
Global results show relative paths.
Projects search filters the current folder's project/file/link names and paths;
the Add existing picker explicitly searches the original Vault files.
Recently Deleted searches only its own collection; legacy Archive API search
remains compatible. Preserve custom memory and exact files; this is not a
storage migration or cleanup.

Recently Deleted is recoverable, distinct from Archive, and has no automatic
purge or permanent-delete action. File movement belongs in the shared Vault
library, not UI filesystem code. Preserve unrelated MCP-connection work.
Run the content-view and packaged `simple-ui-qa.cjs` checks after changes.
Do not infer release availability from the working-tree version. Verify the
actual release/tag/assets; Windows CI success does not establish Windows 11
download trust or a separately published prerelease.

## Notes
- Research references and old mixed-product plans do not override the product boundary.
- Focus on simplicity over features
- Ensure the UI works without internet connection

## Approved daily conversation navigation — 9 December 2026

Under Files → raw, an owner-enabled shared conversation index supplies the
year/month/day/chat view. Original files remains an explicit mode; other folders
keep normal browsing. Projected chat rows are read-only and resolve current
source/message hashes through generic MCP reads. Their relative attachments use
the original source path. No physical raw migration or duplicate transcript
archive follows from this presentation. See the shared daily-conversations doc.

## Expanded reading — 10 December 2026

Files and Memory use single-click preview, double-click expanded reading, and
a labelled diagonal-arrow Expand preview button. The same content/editor DOM
is retained across expansion/collapse; preserve drafts, source/classification
semantics and independent scrolling. Escape collapses to the existing preview;
keyboard focus stays inside the dialog and returns to its opener afterward.
Daily conversation projections remain read-only in both sizes.

## Attachment locations — 10 December 2026

Recent must not warn merely because an `.assets` folder has no exactly
same-named Markdown sibling. Keep real incomplete-list/error messages. Files
provides an optional collapsed Attachment folders disclosure with relative
paths and Open in Files navigation, loaded only on demand. This never moves,
renames, repairs or deletes saved material.

Preview Open folder actions pass the selected file's relative path through the
authenticated desktop endpoint. The main process checks the selected Vault and
rejects traversal, absolute paths and symlink components, then asks the system
file manager to reveal the exact item. Root-only actions keep their root target.
Include rendered navigation/IPC checks and temporary containment fixtures.
