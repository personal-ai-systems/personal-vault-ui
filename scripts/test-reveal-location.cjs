const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { resolveRevealTarget } = require('../desktop/reveal-location.cjs');

let base, root;
const relative = 'logs/nested # Тест/ngrok.out.log';
const bytes = Buffer.from('read-only reveal fixture\n');
before(async () => {
  base = await fs.mkdtemp(path.join(os.tmpdir(), 'vault-reveal-'));
  root = path.join(base, 'Vault');
  await fs.mkdir(path.dirname(path.join(root, relative)), { recursive: true });
  root = await fs.realpath(root);
  await fs.writeFile(path.join(root, relative), bytes);
  await fs.writeFile(path.join(root, 'root.log'), bytes);
  await fs.mkdir(path.join(base, 'outside'));
  await fs.symlink(path.join(base, 'outside'), path.join(root, 'external-link'));
  await fs.symlink(path.join(root, 'logs'), path.join(root, 'internal-link'));
  await fs.symlink(path.join(root, relative), path.join(root, 'linked.log'));
});
after(async () => { await fs.rm(base, { recursive: true, force: true }); });

test('reveals the exact nested file, including spaces, Unicode and #', async () => {
  assert.equal(await resolveRevealTarget(root, relative), path.join(root, relative));
  assert.deepEqual(await fs.readFile(path.join(root, relative)), bytes);
});
test('root actions and root-level files retain their distinct targets', async () => {
  assert.equal(await resolveRevealTarget(root), root);
  assert.equal(await resolveRevealTarget(root, ''), root);
  assert.equal(await resolveRevealTarget(root, 'root.log'), path.join(root, 'root.log'));
  assert.equal(await resolveRevealTarget(root, 'logs'), path.join(root, 'logs'));
});
test('rejects traversal, absolute paths and malformed path values', async () => {
  for (const bad of ['../outside', 'logs/../../outside', '/tmp/outside', 'C:/outside', 'C:relative', '\\\\server\\share', 'logs\\root.log', 'logs//root.log', './root.log', 'logs/./root.log', 'bad\0name', null, {}, 42]) {
    await assert.rejects(resolveRevealTarget(root, bad), /inside this Vault/);
  }
});
test('rejects leaf and intermediate symlinks, including links inside the Vault', async () => {
  for (const bad of ['external-link', 'external-link/missing.log', 'internal-link', 'internal-link/nested # Тест/ngrok.out.log', 'linked.log']) {
    await assert.rejects(resolveRevealTarget(root, bad), /Linked locations/);
  }
});
test('a missing file fails instead of silently opening the Vault root', async () => {
  await assert.rejects(resolveRevealTarget(root, 'logs/missing.log'), /no longer available/);
  assert.deepEqual(await fs.readFile(path.join(root, relative)), bytes);
});
test('a configured file cannot act as a Vault folder', async () => {
  await assert.rejects(resolveRevealTarget(path.join(root, 'root.log')), /not a folder/);
});
