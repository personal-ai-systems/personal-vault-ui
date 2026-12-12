import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, writeFile, readdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));
const pin = JSON.parse(await readFile(new URL('../desktop/vault-dependency.json', import.meta.url)));
const platform = process.platform;
const expected = platform === 'win32'
  ? [`Personal-Vault-${pkg.version}-win-x64-setup.exe`, `Personal-Vault-${pkg.version}-win-x64.zip`]
  : [`Personal Vault-${pkg.version}-arm64.dmg`, `Personal Vault-${pkg.version}-arm64-mac.zip`];
const available = await readdir('dist');
const checks = [];
for (const file of expected) {
  if (!available.includes(file)) throw Error(`Missing desktop artifact: ${file}`);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path.join('dist', file))) hash.update(chunk);
  checks.push(`${hash.digest('hex')}  ${file}`);
}
await writeFile('dist/SHA256SUMS.txt', checks.join('\n') + '\n');
await copyFile('.desktop-stage/build-info.json', 'dist/build-info.json');
await writeFile('dist/source-revisions.json', JSON.stringify({ version: pkg.version, platform, arch: process.arch, ui: process.env.GITHUB_SHA || null, core: pin.ref, run: process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` : null }, null, 2) + '\n');
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFile } = await import('node:fs/promises');
  await appendFile(process.env.GITHUB_STEP_SUMMARY, checks.join('\n') + '\n');
}
console.log(checks.join('\n'));
