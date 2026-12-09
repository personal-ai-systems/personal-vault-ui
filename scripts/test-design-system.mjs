import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
execFileSync(process.execPath, ['scripts/sync-design-system.mjs', '--check'], { cwd: root, stdio: 'inherit' });
const css = read('app/globals.css');
assert.match(css, /@import "\.\.\/styles\/vendor\/personal-ai-systems\/variables.css"/);
for (const role of ['surface', 'on-surface', 'primary', 'primary-hover', 'surface-hover', 'success', 'warning', 'focus']) {
  assert.ok(css.includes(`var(--pas-color-${role})`), role);
}
assert.match(css, /font-size: var\(--pas-font-interface-size\)/);
assert.doesNotMatch(css, /--primary:\s*#|--background:\s*#|--font-sans:\s*['"]Roboto/);
assert.doesNotMatch(read('app/layout.tsx'), /maximumScale:\s*1|userScalable:\s*false/);
assert.match(read('components/TopAppBar.tsx'), /bg-primary text-on-primary/);
assert.match(read('app/page.tsx'), /bg-background text-foreground/);
console.log('Shared token adapter and zoom accessibility contracts passed');
