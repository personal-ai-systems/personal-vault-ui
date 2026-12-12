import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import { closeSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const builderRequire = createRequire(require.resolve('app-builder-lib/package.json'));
const installerRequire = createRequire(require.resolve('electron-winstaller/package.json'));

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'vault-toolchain-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

test('updated ASAR APIs preserve binary, Unicode, unpacked files and directory links', async t => {
  const root = await fixture(t);
  const source = path.join(root, 'source');
  await fs.mkdir(path.join(source, 'nested'), { recursive: true });
  const text = Buffer.from('Readable memory — пример 📝\r\n');
  const binary = Buffer.from([0, 255, 13, 10, 128]);
  await fs.writeFile(path.join(source, 'nested', 'memory #1.md'), text);
  await fs.writeFile(path.join(source, 'fixture.node'), binary);
  await fs.symlink('nested', path.join(source, 'alias'), 'dir');
  const asar = builderRequire('@electron/asar');
  assert.equal(typeof asar.createPackageFromStreams, 'function', 'electron-builder uses this API');
  const archive = path.join(root, 'app.asar');
  await asar.createPackageWithOptions(source, archive, { unpack: '*.node' });
  assert.deepEqual(asar.extractFile(archive, 'nested/memory #1.md'), text);
  assert.deepEqual(asar.extractFile(archive, 'alias/memory #1.md'), text);
  assert.deepEqual(asar.extractFile(archive, 'fixture.node'), binary);
  assert.equal(asar.statFile(archive, 'fixture.node').unpacked, true);
  assert.equal(typeof builderRequire('@electron/universal').makeUniversalApp, 'function');
});

test('electron-builder includes nested files and excludes secrets with updated matchers', async t => {
  const root = await fixture(t);
  const { FileMatcher } = builderRequire('./out/fileMatcher.js');
  const matcher = new FileMatcher(root, root, value => value, ['**/*', '!**/*.secret']);
  const filter = matcher.createFilter();
  const stats = { isDirectory: () => false };
  assert.equal(filter(path.join(root, 'nested', 'memory.md'), stats), true);
  assert.equal(filter(path.join(root, '.hidden.md'), stats), true);
  assert.equal(filter(path.join(root, 'nested', 'private.secret'), stats), false);
});

test('absolute glob exclusions remain effective when the root contains braces', async t => {
  const root = path.join(await fixture(t), 'project{7,8}');
  await fs.mkdir(root);
  await fs.writeFile(path.join(root, 'keep.txt'), 'public fixture');
  await fs.writeFile(path.join(root, 'skip.log'), 'excluded fixture');
  const { glob } = builderRequire('glob');
  assert.deepEqual(await glob('*', { cwd: root, root, ignore: ['/skip.log'] }), ['keep.txt']);
  const { escape, minimatch } = builderRequire('minimatch');
  const literal = 'report[1]*?.md';
  assert.equal(minimatch(literal, escape(literal)), true);
  assert.equal(minimatch('report1different.md', escape(literal)), false);
});

test('updated tar creates and extracts the formats used by the builder', async t => {
  const root = await fixture(t);
  const source = path.join(root, 'source');
  const destination = path.join(root, 'destination');
  await fs.mkdir(path.join(source, 'folder'), { recursive: true });
  await fs.mkdir(destination);
  await fs.writeFile(path.join(source, 'folder', 'file.txt'), 'unchanged archive bytes\n');
  await fs.symlink('folder/file.txt', path.join(source, 'link'));
  const tar = builderRequire('tar');
  const archive = path.join(root, 'fixture.tar.gz');
  await tar.create({ file: archive, cwd: source, gzip: true, portable: true }, ['.']);
  await tar.extract({ file: archive, cwd: destination, strip: 1 });
  assert.equal(await fs.readFile(path.join(destination, 'folder/file.txt'), 'utf8'), 'unchanged archive bytes\n');
  assert.equal(await fs.readlink(path.join(destination, 'link')), path.join('folder', 'file.txt'));
  assert.equal(await fs.readFile(path.join(destination, 'link'), 'utf8'), 'unchanged archive bytes\n');
});

// Minimal USTAR headers keep malicious-link fixtures independent of tar's writer.
function linkHeader(name, target) {
  const header = Buffer.alloc(512);
  header.write(name, 0, 100);
  header.write('0000777\0', 100, 8);
  header.write('0000000\0', 108, 8);
  header.write('0000000\0', 116, 8);
  header.write('00000000000\0', 124, 12);
  header.write('00000000000\0', 136, 12);
  header.fill(32, 148, 156);
  header.write('2', 156);
  header.write(target, 157, 100);
  header.write('ustar\0', 257, 6);
  header.write('00', 263, 2);
  const checksum = header.reduce((sum, byte) => sum + byte, 0);
  header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148, 8);
  return header;
}

test('tar rejects a nested symlink plus dotdot escape instead of exposing a sibling file', async t => {
  const root = await fixture(t);
  const destination = path.join(root, 'extract');
  await fs.mkdir(destination);
  await fs.writeFile(path.join(root, 'private.txt'), 'outside fixture');
  const archive = path.join(root, 'attack.tar');
  await fs.writeFile(archive, Buffer.concat([
    linkHeader('first', '.'), linkHeader('escape', 'first/../private.txt'), Buffer.alloc(1024),
  ]));
  const warnings = [];
  await builderRequire('tar').extract({ file: archive, cwd: destination, onwarn: code => warnings.push(code) });
  await assert.rejects(fs.lstat(path.join(destination, 'escape')), { code: 'ENOENT' });
  assert.ok(warnings.length, 'An unsafe link must be reported');
  assert.equal(await fs.readFile(path.join(root, 'private.txt'), 'utf8'), 'outside fixture');
});

test('legacy temp callback/promise/sync cleanup is literal and preserves unrelated symlink targets', async t => {
  const root = await fixture(t);
  const temp = installerRequire('temp').track();
  const keep = path.join(root, 'keep');
  await fs.mkdir(keep);
  await fs.writeFile(path.join(keep, 'unchanged.txt'), 'keep');
  const directory = await temp.mkdir({ dir: root, prefix: process.platform === 'win32' ? 'job[1]-' : 'job[1]*-' });
  await fs.symlink(keep, path.join(directory, 'outside'), 'dir');
  const file = temp.openSync({ dir: root, prefix: process.platform === 'win32' ? 'job[1]-' : 'job[1]*-' });
  closeSync(file.fd);
  if (process.platform !== 'win32') {
    assert.equal((await fs.stat(directory)).mode & 0o777, 0o700);
    assert.equal((await fs.stat(file.path)).mode & 0o777, 0o600);
  } // Windows connection credentials have separate native ACL acceptance tests.
  assert.deepEqual(await temp.cleanup(), { files: 1, dirs: 1 });
  assert.equal(await fs.readFile(path.join(keep, 'unchanged.txt'), 'utf8'), 'keep');
  await assert.rejects(fs.lstat(directory), { code: 'ENOENT' });
  const syncDir = temp.mkdirSync({ dir: root });
  assert.deepEqual(temp.cleanupSync(), { files: 0, dirs: 1 });
  await assert.rejects(fs.lstat(syncDir), { code: 'ENOENT' });
});

test('the real Windows-installer temp adapter creates a directory and removes it on exit', async t => {
  const root = await fixture(t);
  const adapter = installerRequire.resolve('./lib/temp-utils.js');
  const result = spawnSync(process.execPath, ['-e', `require(${JSON.stringify(adapter)}).createTempDir('si-').then(p=>{require('fs').writeFileSync(require('path').join(p,'fixture'),'bytes');console.log(p)})`], {
    env: { ...process.env, TMPDIR: root, TMP: root, TEMP: root }, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 0, result.stderr);
  const created = result.stdout.trim();
  assert.ok(created.startsWith(root + path.sep));
  await assert.rejects(fs.lstat(created), { code: 'ENOENT' });
  assert.deepEqual(await fs.readdir(root), []);
});
