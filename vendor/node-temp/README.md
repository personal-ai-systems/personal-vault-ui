# node-temp compatibility backport

Build-time compatibility fork `temp@0.9.4+pv.1`, based on `temp@0.9.4` from
https://github.com/bruce/node-temp (MIT; original copyright in LICENSE).

The original public API is retained for electron-winstaller's `track()` and
callback-based `mkdir()` integration. Only filesystem helpers change:
`fs.mkdir` replaces mkdirp, and literal `fs.rm`/`fs.rmSync` replace rimraf2 and
its vulnerable glob dependency. Retries and tracking/exit cleanup are retained.
Cleanup does not expand metacharacters or follow directory symlinks.

This private npm workspace satisfies the legacy installer's `temp` dependency
without a registry fork, post-install patch or machine-specific path override.
It is used only by the build toolchain, never the installed Vault. Remove the
workspace and direct development dependency when upstream drops this helper.
Compatibility and cleanup tests are in `scripts/test-build-toolchain.mjs`.
