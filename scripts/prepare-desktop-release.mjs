import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

async function regularFile(file) {
  const stat = await lstat(file);
  assert.ok(stat.isFile() && !stat.isSymbolicLink(), `Expected a regular release file: ${path.basename(file)}`);
}

async function json(file) {
  await regularFile(file);
  return JSON.parse(await readFile(file, 'utf8'));
}

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

export async function prepareDesktopRelease({ input, output, version, ui, core, run }) {
  assert.match(version, /^\d+\.\d+\.\d+-preview\.\d+$/);
  assert.match(ui, /^[a-f0-9]{40}$/);
  assert.match(core, /^[a-f0-9]{40}$/);
  const platforms = [
    { folder: 'macos', platform: 'darwin', arch: 'arm64', files: [`Personal Vault-${version}-arm64.dmg`, `Personal Vault-${version}-arm64-mac.zip`] },
    { folder: 'windows', platform: 'win32', arch: 'x64', files: [`Personal-Vault-${version}-win-x64-setup.exe`, `Personal-Vault-${version}-win-x64.zip`] },
  ];
  const verified = [];
  const sources = [];
  for (const platform of platforms) {
    const directory = path.join(input, platform.folder);
    const stat = await lstat(directory);
    assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), 'Artifact directory must not be a link.');
    const source = await json(path.join(directory, 'source-revisions.json'));
    for (const [key, expected] of Object.entries({ version, ui, core, run, platform: platform.platform, arch: platform.arch })) {
      assert.equal(source[key], expected, `Artifact ${platform.folder} has a different ${key}.`);
    }
    const build = await json(path.join(directory, 'build-info.json'));
    assert.equal(build.platform, platform.platform);
    assert.equal(build.arch, platform.arch);
    assert.equal(build.vault.ref, core);
    const checksFile = path.join(directory, 'SHA256SUMS.txt');
    await regularFile(checksFile);
    const checks = new Map();
    for (const line of (await readFile(checksFile, 'utf8')).trim().split(/\r?\n/)) {
      const match = /^([a-f0-9]{64})  (.+)$/.exec(line);
      assert.ok(match && platform.files.includes(match[2]) && !checks.has(match[2]), 'Unexpected or repeated checksum entry.');
      checks.set(match[2], match[1]);
    }
    assert.equal(checks.size, platform.files.length, 'Both native packages must have a checksum.');
    for (const name of platform.files) {
      const file = path.join(directory, name);
      await regularFile(file);
      const hash = await sha256(file);
      assert.equal(hash, checks.get(name), `Checksum mismatch: ${name}`);
      verified.push({ file, name: name.replaceAll(' ', '.'), hash });
    }
    sources.push({ ...source, builtAt: build.builtAt, signed: build.signed });
  }
  // Publish nothing until both platforms and all four payloads have passed.
  await mkdir(output); // An occupied directory must never supply stale assets.
  for (const file of verified) await copyFile(file.file, path.join(output, file.name));
  await writeFile(path.join(output, 'SHA256SUMS.txt'), verified.map(file => `${file.hash}  ${file.name}\n`).join(''));
  await writeFile(path.join(output, 'source-revisions.json'), JSON.stringify({ version, ui, core, run, platforms: sources }, null, 2) + '\n');
  return verified.map(({ name, hash }) => ({ name, sha256: hash }));
}

// A repeated publish request verifies the frozen release, not a fresh rebuild's
// timestamp-dependent package bytes. This function never changes release files.
export async function verifyPublishedDesktopRelease({ release, directory, version, ui, core, run }) {
  assert.match(version, /^\d+\.\d+\.\d+-preview\.\d+$/);
  assert.match(ui, /^[a-f0-9]{40}$/);
  assert.match(core, /^[a-f0-9]{40}$/);
  assert.equal(release.tag_name, 'v' + version);
  assert.equal(release.target_commitish, ui, 'Published release target differs from its tag.');
  assert.equal(release.draft, false);
  assert.equal(release.prerelease, true);
  const payloads = [
    `Personal.Vault-${version}-arm64.dmg`, `Personal.Vault-${version}-arm64-mac.zip`,
    `Personal-Vault-${version}-win-x64-setup.exe`, `Personal-Vault-${version}-win-x64.zip`,
  ];
  const names = [...payloads, 'SHA256SUMS.txt', 'source-revisions.json'];
  assert.deepEqual(release.assets.map(asset => asset.name).sort(), names.toSorted(), 'Published release assets are incomplete or unexpected.');
  for (const asset of release.assets) {
    assert.equal(asset.state, 'uploaded');
    const file = path.join(directory, asset.name);
    await regularFile(file);
    assert.equal('sha256:' + await sha256(file), asset.digest, `Published file changed: ${asset.name}`);
  }
  const source = await json(path.join(directory, 'source-revisions.json'));
  for (const [key, expected] of Object.entries({ version, ui, core, run })) assert.equal(source[key], expected, `Published source has a different ${key}.`);
  assert.equal(source.platforms?.length, 2);
  assert.deepEqual(source.platforms.map(item => `${item.platform}/${item.arch}`).sort(), ['darwin/arm64', 'win32/x64']);
  for (const platform of source.platforms) {
    for (const [key, expected] of Object.entries({ version, ui, core, run })) assert.equal(platform[key], expected);
  }
  const hashes = new Map();
  for (const line of (await readFile(path.join(directory, 'SHA256SUMS.txt'), 'utf8')).trim().split(/\r?\n/)) {
    const match = /^([a-f0-9]{64})  (.+)$/.exec(line);
    assert.ok(match && payloads.includes(match[2]) && !hashes.has(match[2]), 'Unexpected or repeated published checksum.');
    hashes.set(match[2], match[1]);
  }
  assert.equal(hashes.size, payloads.length);
  for (const name of payloads) assert.equal(release.assets.find(asset => asset.name === name).digest, 'sha256:' + hashes.get(name), `Published checksum differs: ${name}`);
  return { url: release.html_url, ui, core, payloads: payloads.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));
  const pin = JSON.parse(await readFile(new URL('../desktop/vault-dependency.json', import.meta.url)));
  console.log(JSON.stringify(await prepareDesktopRelease({ input: 'artifacts', output: 'publish', version: pkg.version, ui: process.env.GITHUB_SHA, core: pin.ref, run: `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}` })));
}
