# Dependency security — 10 December 2026

Preview.13 resolves the remaining build-tool findings from preview.12. The full
`npm audit`, including development dependencies, reports zero known
vulnerabilities after a clean `npm ci`. No severity threshold, audit exclusion
or forced builder downgrade is used. This is advisory-database coverage, not
proof that the application has no security defects.

## Toolchain changes

The tested electron-builder version stays at 26.18.1. Explicit dependency
overrides select patched archive and pattern libraries:

| Package | Selected version |
| --- | --- |
| `@electron/asar` | 4.3.4 |
| `@electron/universal` | 3.0.6 |
| `tar` | 8.1.7 |
| `glob` | 14.0.9 |
| affected modern `minimatch` branches | 11.0.12 |

The unaffected minimatch 3/5 consumers retain their existing APIs. ASAR and
universal now use their maintained ESM releases; builder's dynamic imports
remain compatible. Desktop builds require Node.js 22.12 or newer, checked before
packaging. This does not require end users to install Node.js.

The legacy Windows-installer helper still requests `temp`. A small, private
[MIT compatibility workspace](../vendor/node-temp/README.md) retains its API and
replaces rimraf 2/mkdirp with native filesystem operations. Cleanup uses literal
paths, preserves symlink targets and retains tracking/exit cleanup. This removes
the old glob chain without an incompatible callback-to-Promise substitution or
an install-time patch. The helper is not bundled in the installed application.

Seven temporary-fixture checks cover real ASAR create/read/unpack and directory
links, builder inclusion/exclusion patterns, glob exclusions under brace-bearing
roots, TAR round trips and nested-symlink escapes, and the installer's actual
temporary-directory adapter and exit cleanup. Loading the universal API is
checked; producing a universal/Windows installer remains outside this Mac ARM64
preview's acceptance scope. These seven checks passed on Node.js 22.12.0 and
24.15.0. The complete Mac ARM64 build/typecheck, packaged rendered-window suite,
post-launch signature, DMG checksum and ZIP integrity checks passed on Node.js
24.15.0.

## Runtime dependencies

Preview.12 pinned Next.js 16.4.6, replacing 16.4.2. The maintainers' [November
security release](https://nextjs.org/blog/november-2026-security-release)
introduced the relevant fixes in 16.4.5; 16.4.6 includes those fixes and later
patch corrections. No security check or build warning is disabled.

Compatible dependency updates also resolve the reported cross-spawn and Hono
advisories. The lockfile records the tested dependency tree. Run:

```sh
npm ci
npm run test:security
npm run test:toolchain
npm run test:security:production
```

Production dependency checks remain separate from packaged runtime and desktop
acceptance. Use trusted build inputs; an audit is not a review of every dependency.

The Apple Silicon preview is ad-hoc signed, not Developer ID signed or
notarized. Dependency fixes do not change Gatekeeper's downloaded-app approval
requirements. Do not disable macOS security or remove quarantine as an upgrade
mechanism.
