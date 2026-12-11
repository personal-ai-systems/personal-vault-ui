# Personal Vault preview.14 — unified Memory

Local testing build, not a published release.

- Memory is one sidebar section with Recent / All tabs. Recent opens by default
  and shows the 50 most recently updated memories; All includes older memories.
- Search follows the selected range. Switching range keeps your query; selecting
  another sidebar section clears it. The switch stays available during search.
- Files remains the folder browser; saved files and conversation classification
  are unchanged. No migration, renaming or deletion.
- Range controls support keyboard arrows, Home and End. Existing preview,
  expanded reading, editing and recovery remain available.

This macOS Apple Silicon preview remains ad-hoc signed. Developer ID signing,
notarization and second-Mac upgrade acceptance are separate work.

Verification on 11 December 2026: full UI/bridge/Core suites, production build,
source and packaged rendered acceptance, post-launch signature and archive
integrity checks passed. Full dependency audit: zero known findings. The local
upgrade preserved settings; the preceding version is retained for rollback.
