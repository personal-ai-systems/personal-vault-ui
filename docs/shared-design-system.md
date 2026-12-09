# Shared Design Tokens

The Vault client consumes variables from the independent
`personal-ai-systems/design-system` package. It does not import the marketing
base reset, hero styles, creator logic or grant narrative. Recent, Memory,
Files, contextual search, Archive and Recently Deleted keep their existing
behavior; no real Vault data is migrated for this integration.

`npm run sync:design-system` regenerates
`styles/vendor/personal-ai-systems/variables.css` and `VERSION.json` from the
sibling source. The receipt records base commit, whether the working tree was
modified and the exact SHA256. A modified candidate must not be described as
reproducible from the base commit alone. No npm fetch is required at runtime.

`app/globals.css` maps existing application roles onto shared semantic roles.
The application retains compact `interface` typography; a marketing `hero`
must never enlarge file-browser headings. Primary-action text uses
`on-primary`, including dark mode. Browser zoom is not disabled.

Run `npm test`, `npm run build` and `npm run test:design-system`. Verify the
rendered candidate with temporary fixtures before a desktop release. The
existing dependency-pin/staging checks still apply; do not silently repin the
Vault backend to get a CSS change through. A successful web build does not
prove that the installed desktop app includes these changes.

Remaining legacy literal utility colors in views are not claimed migrated by
this adapter. Review them by actual state before widening the change; retain
the user's accepted browser density and interaction patterns.
