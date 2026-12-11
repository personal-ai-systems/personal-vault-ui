# Preview.16 — Folder navigation

Projects and Files share clickable breadcrumbs and an Up one level button.
Projects stops at its project-folder root; Files stops at the selected Vault.
The current folder is marked, and parent folders can be selected directly.
Deep or narrow paths place intermediate folders in a keyboard-accessible menu;
the root and current folder remain visible. Up is disabled at the root.

Navigation closes the previous preview and cancels its pending read. Files keeps
its existing root-reset behavior, original/daily conversation switch and folder
tree. No history stack, automatic grouping, file movement or storage change is
included. This is a display-only change; no Vault migration is required.

Regression coverage includes root boundaries, immediate/intermediate parents,
Unicode and hash characters, overflow bounds/Escape, native keyboard activation,
preview cleanup and unchanged fixture bytes. Build, packaged acceptance and
local installation are recorded separately from source/publication status.
