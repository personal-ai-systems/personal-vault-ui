# Dependency security — 10 December 2026

Preview.12 pins Next.js 16.4.6, replacing 16.4.2. The maintainers' [November
security release](https://nextjs.org/blog/november-2026-security-release)
introduced the relevant fixes in 16.4.5; 16.4.6 includes those fixes and later
patch corrections. No security check or build warning is disabled.

Compatible dependency updates also resolve the reported cross-spawn and Hono
advisories. The lockfile records the tested dependency tree. Run:

```sh
npm ci
npm run test:security
npm audit
```

The production dependency audit returned zero known vulnerabilities on this
date. This is advisory-database coverage, not proof that the application has no
security defects. Packaged runtime checks and desktop acceptance are separate
release gates.

The full development audit still reports 12 findings: 11 moderate and 1 high,
within the electron-builder toolchain (tar, glob, minimatch and their parents).
They are not production dependencies of the app. Compatible updates do not
resolve them; the audit's forced recommendation downgrades electron-builder
across a major version. This release does not apply that downgrade or replace
transitive packages with unverified major versions. Restrict build inputs to
trusted source/dependencies; toolchain remediation remains open.

The Apple Silicon preview is ad-hoc signed, not Developer ID signed or
notarized. Dependency fixes do not change Gatekeeper's downloaded-app approval
requirements. Do not disable macOS security or remove quarantine as an upgrade
mechanism.
