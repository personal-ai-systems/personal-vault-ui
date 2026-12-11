import test from 'node:test';
import assert from 'node:assert/strict';
import { folderLocation } from '../lib/folder-navigation.mjs';

test('Files root has no parent and never points outside the Vault', () => {
  assert.deepEqual(folderLocation('', '', 'My Vault'), { items: [{ label: 'My Vault', path: '' }], parent: null });
  assert.equal(folderLocation('raw').parent, '');
});
test('Projects root and nested parents stay inside the project hierarchy', () => {
  const root = 'structured/projects';
  assert.equal(folderLocation(root, root, 'Projects').parent, null);
  const view = folderLocation(root + '/wealth/stocks', root, 'Projects');
  assert.deepEqual(view.items, [
    { label: 'Projects', path: root },
    { label: 'wealth', path: root + '/wealth' },
    { label: 'stocks', path: root + '/wealth/stocks' },
  ]);
  assert.equal(view.parent, root + '/wealth');
  assert.equal(folderLocation(view.parent, root).parent, root);
});
test('Up follows hierarchy rather than any previously visited location', () => {
  assert.equal(folderLocation('projects/a/research').parent, 'projects/a');
  assert.equal(folderLocation('other/location').parent, 'other');
});
test('each ancestor is a complete readable relative path', () => {
  const view = folderLocation('raw/2026/12/11');
  assert.deepEqual(view.items.map(item => item.path), ['', 'raw', 'raw/2026', 'raw/2026/12', 'raw/2026/12/11']);
});
test('Unicode, spaces, percent signs and hash characters are preserved literally', () => {
  const view = folderLocation('structured/projects/Идеи # 📝/50% ready', 'structured/projects', 'Projects');
  assert.equal(view.items.at(-1).label, '50% ready');
  assert.equal(view.parent, 'structured/projects/Идеи # 📝');
});
test('deep trails retain every ancestor for the overflow menu', () => {
  const parts = Array.from({ length: 30 }, (_, n) => `level-${n}`);
  const view = folderLocation(parts.join('/'));
  assert.equal(view.items.length, 31);
  for (let n = 0; n < parts.length; n++) assert.equal(view.items[n + 1].path, parts.slice(0, n + 1).join('/'));
});
test('invalid paths and siblings of a restricted root are rejected', () => {
  for (const input of ['/absolute', '../outside', 'a/../outside', 'a/./b', 'a//b', 'a\\b', 'a\0b']) assert.throws(() => folderLocation(input));
  for (const input of ['', 'structured', 'structured/projects-other/a', 'raw/a']) assert.throws(() => folderLocation(input, 'structured/projects'));
});
