import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { prepareDesktopRelease, verifyPublishedDesktopRelease } from './prepare-desktop-release.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vault-release-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const options = { input: path.join(root, 'artifacts'), output: path.join(root, 'publish'), version: '0.2.1-preview.17', ui: '1'.repeat(40), core: '2'.repeat(40), run: 'https://github.com/example/vault/actions/runs/123' };
  for (const [folder, platform, arch, names] of [
    ['macos', 'darwin', 'arm64', ['Personal Vault-0.2.1-preview.17-arm64.dmg', 'Personal Vault-0.2.1-preview.17-arm64-mac.zip']],
    ['windows', 'win32', 'x64', ['Personal-Vault-0.2.1-preview.17-win-x64-setup.exe', 'Personal-Vault-0.2.1-preview.17-win-x64.zip']],
  ]) {
    const directory = path.join(options.input, folder);
    await mkdir(directory, { recursive: true });
    const checks = [];
    for (const name of names) {
      const bytes = Buffer.from('Synthetic package: ' + name);
      await writeFile(path.join(directory, name), bytes);
      checks.push(createHash('sha256').update(bytes).digest('hex') + '  ' + name);
    }
    await writeFile(path.join(directory, 'SHA256SUMS.txt'), checks.join('\n') + '\n');
    await writeFile(path.join(directory, 'source-revisions.json'), JSON.stringify({ version: options.version, ui: options.ui, core: options.core, run: options.run, platform, arch }));
    await writeFile(path.join(directory, 'build-info.json'), JSON.stringify({ platform, arch, signed: false, vault: { ref: options.core } }));
  }
  return options;
}

test('all four packages retain their bytes; public names and merged checksums match', async t => {
  const options = await fixture(t);
  const files = await prepareDesktopRelease(options);
  assert.equal(files.length, 4);
  assert.equal((await readdir(options.output)).length, 6);
  for (const file of files) {
    assert.equal(createHash('sha256').update(await readFile(path.join(options.output, file.name))).digest('hex'), file.sha256);
    assert.ok((await readFile(path.join(options.output, 'SHA256SUMS.txt'), 'utf8')).includes(`${file.sha256}  ${file.name}\n`));
  }
  assert.ok(files.some(file => file.name === 'Personal.Vault-0.2.1-preview.17-arm64.dmg'));
  assert.equal(JSON.parse(await readFile(path.join(options.output, 'source-revisions.json'))).platforms.length, 2);
});

test('a changed package or a different source run cannot produce release assets', async t => {
  const changed = await fixture(t);
  await writeFile(path.join(changed.input, 'windows', 'Personal-Vault-0.2.1-preview.17-win-x64-setup.exe'), 'Changed bytes');
  await assert.rejects(prepareDesktopRelease(changed), /Checksum mismatch/);
  await assert.rejects(readdir(changed.output), { code: 'ENOENT' });
  const wrong = await fixture(t);
  await assert.rejects(prepareDesktopRelease({ ...wrong, ui: '3'.repeat(40) }), /different ui/);
  await assert.rejects(prepareDesktopRelease({ ...wrong, run: wrong.run + '4' }), /different run/);
  await assert.rejects(readdir(wrong.output), { code: 'ENOENT' });
});

test('unsafe or repeated checksum names and occupied output directories are rejected', async t => {
  const options = await fixture(t);
  const checks = path.join(options.input, 'windows', 'SHA256SUMS.txt');
  const original = await readFile(checks, 'utf8');
  await writeFile(checks, original + original.split('\n')[0] + '\n');
  await assert.rejects(prepareDesktopRelease(options), /repeated checksum/);
  await writeFile(checks, original.replace('Personal-Vault-', '../Personal-Vault-'));
  await assert.rejects(prepareDesktopRelease(options), /Unexpected/);
  await writeFile(checks, original);
  await mkdir(options.output);
  await writeFile(path.join(options.output, 'keep.txt'), 'Unrelated');
  await assert.rejects(prepareDesktopRelease(options), { code: 'EEXIST' });
  assert.equal(await readFile(path.join(options.output, 'keep.txt'), 'utf8'), 'Unrelated');
});

async function publishedFixture(t) {
  const options = await fixture(t);
  await prepareDesktopRelease(options);
  const assets = await Promise.all((await readdir(options.output)).map(async name => ({ name, state: 'uploaded', digest: 'sha256:' + createHash('sha256').update(await readFile(path.join(options.output, name))).digest('hex') })));
  const release = { tag_name: 'v' + options.version, target_commitish: options.ui, draft: false, prerelease: true, html_url: 'https://github.com/example/vault/releases/tag/v' + options.version, assets };
  return { ...options, directory: options.output, release };
}

test('an existing published release is verified against its original tag and files without writes', async t => {
  const options = await publishedFixture(t);
  const before = await Promise.all((await readdir(options.directory)).map(async name => [name, await readFile(path.join(options.directory, name), 'hex')]));
  assert.equal((await verifyPublishedDesktopRelease(options)).payloads, 4);
  assert.deepEqual(await Promise.all((await readdir(options.directory)).map(async name => [name, await readFile(path.join(options.directory, name), 'hex')])), before);
  await assert.rejects(verifyPublishedDesktopRelease({ ...options, ui: '3'.repeat(40) }), /differs from its tag/);
});

test('existing-release verification refuses damaged payloads, incomplete assets and mismatched sources', async t => {
  const options = await publishedFixture(t);
  await assert.rejects(verifyPublishedDesktopRelease({ ...options, release: { ...options.release, assets: options.release.assets.slice(1) } }), /incomplete or unexpected/);
  await assert.rejects(verifyPublishedDesktopRelease({ ...options, core: '4'.repeat(40) }), /different core/);
  const payload = options.release.assets.find(asset => asset.name.endsWith('.exe'));
  await writeFile(path.join(options.directory, payload.name), 'Corrupt package');
  await assert.rejects(verifyPublishedDesktopRelease(options), /Published file changed/);
});
