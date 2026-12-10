import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rootFolderEntries } from '../lib/root-folders.mjs';

const folder = path => ({ path, kind: 'folder' });
const file = path => ({ path, kind: 'file' });
const roots = [folder('archive'), folder('attachments'), folder('raw'), folder('custom')];

test('empty legacy root branches disappear without changing supplied entries', async () => {
  const before = structuredClone(roots), calls = [];
  const result = await rootFolderEntries(roots, async path => {
    calls.push(path);
    return { items: path === 'archive' ? [folder('archive/2026-09-19'), folder('archive/2026-09-19/tmp')] : [] };
  });
  assert.deepEqual(result, [folder('raw'), folder('custom')]);
  assert.deepEqual(calls, ['archive', 'attachments']);
  assert.deepEqual(roots, before);
});

test('populated legacy roots retain text and binary originals', async () => {
  const result = await rootFolderEntries(roots, async path => ({ items: [file(`${path}/original.${path === 'archive' ? 'md' : 'png'}`)] }));
  assert.deepEqual(result, roots);
});

test('unreadable, malformed, unknown or capped inspection remains visible', async () => {
  for (const inspect of [
    async () => { throw Error('Permission denied'); },
    async () => ({}),
    async () => ({ items: [{ path: 'unknown', kind: 'unknown' }] }),
    async () => ({ items: Array.from({ length: 1000 }, (_, i) => folder(`archive/${i}`)) }),
  ]) assert.deepEqual(await rootFolderEntries(roots, inspect), roots);
});

test('custom names and ordinary files are never classified as empty legacy roots', async () => {
  const items = [folder('custom/archive'), folder('raw/attachments'), file('archive'), folder('other')];
  assert.deepEqual(await rootFolderEntries(items, () => assert.fail('unrelated folders must not be inspected')), items);
});
