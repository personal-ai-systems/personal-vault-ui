# Projects

Projects and Files share a clickable folder breadcrumb and Up one level control.
Up stops at each view's root. Deep/narrow paths keep the root/current folder
visible and expose other ancestors through the parent-folder menu. Navigation
changes only the view; no file is moved or rewritten.

Projects organizes existing memory and files by topic. Memory remains the
chronological Recent / All view; Files remains the original folder browser.

The initial Projects view lists folders under `structured/projects`; loose files
at that root remain in Files. Project documents use newest modification first.
Open an
existing folder to see its files and subfolders, or create a project. Add
existing memories/files using the picker. The picker starts with recent
memories; its search finds original files across the Vault. The main Projects
search filters the names and paths in the current project view.

## Readable links, one original

Manual membership is stored in `project-links.md` inside the project folder.
It is ordinary Markdown with relative links, readable outside this app. The
marked links section is editable; surrounding owner text is preserved. An
unrelated or malformed file with that name is never replaced automatically.

Adding a file creates a link, not another original. Several projects can
reference the same source. Remove from project edits only the link list; it
does not archive, trash or move the source. Project files physically inside the
folder are displayed separately and have no remove-membership control.

The preview opens the current original using the existing file reader, including
expanded reading and conversation classification. This first version links
whole saved files/conversations; selecting an individual message or a synthetic
daily projection is not implemented. Relative attachments continue to resolve
against their original source file.

A missing or renamed target is shown as unavailable. An unreadable or capped
parent folder produces an unverified state, not proof that the target is gone.
External renames are not guessed or silently repaired. Open in Files selects
the actual project folder. Export/restore the project folder together with the
referenced original paths to retain working links; copying the link file alone
does not copy or back up its targets.

## Writes and scope

All reads/writes use the existing generic Vault MCP adapter; this feature adds
no public MCP tool, direct filesystem route, database or required model/provider.
New folders/files are created only after a user action. Existing sources are
not scanned for semantic classification or automatically reassigned.

Mutation requests carry the displayed links-file revision. The server serializes
its project edits, re-reads before writing and verifies the saved content. Stale
client revisions stop with a refresh message. The generic update operation is
an atomic replacement, not a cross-process compare-and-swap; a completely
independent editor writing between the final read and replacement is an existing
file-operation limitation. This version does not claim a cross-client lock.

The UI supports up to 200 manual links per project and reports bounded folder
listing limitations. Automatic topic assignment, reviewed AI relationships and
individual-message locators remain later work. They must preserve this same
one-original, reversible-membership behavior.
