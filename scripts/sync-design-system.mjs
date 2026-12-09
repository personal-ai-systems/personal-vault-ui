import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, '..', 'design-system');
const target = join(root, 'styles', 'vendor', 'personal-ai-systems');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const cssFile = join(target, 'variables.css');
const manifestFile = join(target, 'VERSION.json');
if (process.argv.includes('--check')) {
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
  if (hash(readFileSync(cssFile)) !== manifest.sha256) throw new Error('Vendored design tokens drifted; re-sync the source, do not edit generated CSS');
  console.log('Shared design-token vendor checksum verified');
} else {
  const bytes = readFileSync(join(source, 'dist', 'web', 'variables.css'));
  const pkg = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
  const git = (...args) => execFileSync('git', ['-C', source, ...args], { encoding: 'utf8' }).trim();
  const manifest = {
    package: pkg.name, version: pkg.version, status: 'provisional', brandApproval: 'pending',
    source: 'design-system/dist/web/variables.css', sourceBaseCommit: git('rev-parse', 'HEAD'),
    sourceWorkingTree: git('status', '--porcelain') ? 'modified; checksum identifies the exact candidate' : 'clean',
    sha256: hash(bytes), bytes: bytes.length,
    note: 'Variables only. No reset, marketing layout or creator features. Regenerate with npm run sync:design-system.',
  };
  mkdirSync(target, { recursive: true });
  writeFileSync(cssFile, bytes);
  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`Synced ${pkg.name} ${pkg.version}, ${manifest.sha256}`);
}
