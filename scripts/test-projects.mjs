import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createVault } from 'personal-vault';
import { changeProject, projectsView, parseProjectLinks, projectPath } from '../lib/projects.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vault-projects-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = createVault({ root });
  const calls = [];
  const vault = async (operation, args) => {
    calls.push({ operation, args });
    if (operation === 'list') return { items: await files.list(args.path, args.recursive, args.limit) };
    if (operation === 'read') return files.readText(args.path);
    if (operation === 'create' || operation === 'update') return files.writeText(args.path, args.content, operation === 'update');
    throw Error('Unexpected operation: ' + operation);
  };
  const create = title => changeProject(vault, { action: 'create', title });
  const add = async (folder, target, title) => changeProject(vault, { action: 'add', folder, target, title, revision: (await projectsView(vault, folder)).revision });
  return { root, files, vault, calls, create, add };
}

test('empty navigation is read-only; existing folders and project documents remain usable', async t => {
  const f = await fixture(t);
  assert.deepEqual((await projectsView(f.vault)).folders, []);
  assert.equal(await f.files.exists('structured'), false);
  await f.files.writeText('structured/projects/existing/current-plan.md', '# Existing plan\n');
  await f.files.writeText('structured/projects/loose-root-file.json', '{"keep":"original"}\n');
  const view = await projectsView(f.vault);
  assert.equal(view.folders[0].title, 'existing');
  assert.deepEqual(view.documents, [], 'The Projects home lists folders; loose originals stay in Files.');
  const detail = await projectsView(f.vault, view.folders[0].path);
  assert.equal(detail.documents[0].path, 'structured/projects/existing/current-plan.md');
  assert.equal(detail.revision, null);
  assert.equal(f.calls.some(c => ['create', 'update'].includes(c.operation)), false);
});

test('create preserves Unicode and uses one ordinary readable Markdown file', async t => {
  const f = await fixture(t);
  const result = await f.create('Идеи # café 📝');
  assert.equal(result.folder, 'structured/projects/Идеи # café 📝');
  const entries = await f.files.list(result.folder);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, result.folder + '/project-links.md');
  assert.match((await f.files.readText(entries[0].path)).content, /^# Идеи # café 📝/);
  await assert.rejects(f.create('Идеи # café 📝'), /already exists/);
});

test('one original can belong to two projects; duplicates do not produce copies', async t => {
  const f = await fixture(t);
  const original = 'raw/2026/12/11/Original # [reply] 📝.md';
  const bytes = '# Direct dialogue\n\nUser: retain this original.\nAssistant: real reply.\n';
  await f.files.writeText(original, bytes);
  const a = (await f.create('Alpha')).folder, b = (await f.create('Beta')).folder;
  await f.add(a, original, 'Original [reply] 📝');
  await f.add(b, original, 'Another context');
  await f.add(a, original, 'Duplicate request');
  for (const folder of [a, b]) {
    const view = await projectsView(f.vault, folder);
    assert.equal(view.links.length, 1);
    assert.equal(view.links[0].path, original);
    assert.equal(view.links[0].status, 'available');
    assert.equal((await f.files.list(folder)).length, 1);
  }
  assert.equal((await f.files.readText(original)).content, bytes);
  assert.ok(f.calls.filter(c => ['create', 'update'].includes(c.operation)).every(c => c.args.path.endsWith('/project-links.md')));
  const serialized = (await f.files.readText(a + '/project-links.md')).content;
  assert.match(serialized, /\.\.\/\.\.\/\.\.\/raw\/2026/);
  assert.doesNotMatch(serialized, /Assistant: real reply/);
  assert.equal(parseProjectLinks(serialized, a + '/project-links.md').links[0].title, 'Original [reply] 📝');
});

test('removing membership changes only the link file, even when target is missing', async t => {
  const f = await fixture(t);
  await f.files.writeText('raw/original.md', '# Source\n');
  const folder = (await f.create('Project')).folder;
  await f.add(folder, 'raw/original.md', 'Source');
  const view = await projectsView(f.vault, folder);
  await changeProject(f.vault, { action: 'remove', folder, target: 'raw/original.md', revision: view.revision });
  assert.equal((await f.files.readText('raw/original.md')).content, '# Source\n');
  assert.equal((await projectsView(f.vault, folder)).links.length, 0);
  assert.ok(f.calls.every(c => !['trash', 'archive', 'move'].includes(c.operation)));
  await f.add(folder, 'raw/original.md', 'Source');
  await f.files.trash('raw/original.md');
  const missing = await projectsView(f.vault, folder);
  assert.equal(missing.links[0].status, 'missing');
  await changeProject(f.vault, { action: 'remove', folder, target: 'raw/original.md', revision: missing.revision });
  assert.equal((await f.files.listDeleted()).items.length, 1);
});

test('external edits reject a stale request and preserve text outside the links section', async t => {
  const f = await fixture(t);
  await f.files.writeText('raw/a.md', '# A\n');
  const folder = (await f.create('Project')).folder;
  const previous = await projectsView(f.vault, folder);
  const file = folder + '/project-links.md';
  const edited = 'Owner preface\n' + (await f.files.readText(file)).content + '\nOwner final note 📝\n';
  await f.files.writeText(file, edited, true);
  await assert.rejects(changeProject(f.vault, { action: 'add', folder, target: 'raw/a.md', revision: previous.revision }), /changed since/);
  assert.equal((await f.files.readText(file)).content, edited);
  await f.add(folder, 'raw/a.md', 'A');
  const saved = (await f.files.readText(file)).content;
  assert.ok(saved.startsWith('Owner preface\n'));
  assert.ok(saved.endsWith('\nOwner final note 📝\n'));
});

test('two UI edits from the same revision cannot silently overwrite one another', async t => {
  const f = await fixture(t);
  const folder = (await f.create('Project')).folder;
  await f.files.writeText('raw/a.md', '# A');
  await f.files.writeText('raw/b.md', '# B');
  const revision = (await projectsView(f.vault, folder)).revision;
  const results = await Promise.allSettled(['a', 'b'].map(name => changeProject(f.vault, { action: 'add', folder, target: `raw/${name}.md`, revision })));
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(results.filter(r => r.status === 'rejected').length, 1);
  assert.equal((await projectsView(f.vault, folder)).links.length, 1);
});

test('an existing unrelated or malformed links file is never overwritten', async t => {
  const f = await fixture(t);
  const folder = 'structured/projects/custom';
  const documentPath = folder + '/project-links.md';
  for (const original of ['# Owner material, not a managed list\n', '<!-- personal-vault:project-links:start -->\nunknown data\n<!-- personal-vault:project-links:end -->']) {
    await f.files.writeText(documentPath, original, await f.files.exists(documentPath));
    await assert.rejects(changeProject(f.vault, { action: 'remove', folder, target: 'raw/missing.md', revision: null }), /has not been changed/);
    assert.equal((await f.files.readText(documentPath)).content, original);
  }
});

test('invalid paths, external links and symlink targets cannot become project references', async t => {
  const f = await fixture(t);
  const folder = (await f.create('Project')).folder;
  for (const invalid of ['../outside', '/absolute', 'structured/projects/../escape', 'raw', 'structured/projects/a.assets']) assert.throws(() => projectPath(invalid));
  for (const name of ['../escape', '.hidden', 'nested/name', 'C:drive', 'bad\nname']) await assert.rejects(f.create(name));
  await assert.rejects(f.add(folder, '../outside.md'));
  await assert.rejects(f.add(folder, '/absolute.md'));
  await assert.rejects(f.add(folder, 'raw/missing.md'), /missing/);
  const outside = path.join(f.root, 'outside.txt');
  await writeFile(outside, 'Do not follow');
  await symlink(outside, path.join(f.root, 'linked.txt'));
  await assert.rejects(f.add(folder, 'linked.txt'), /missing|verified/);
  const wrap = target => `<!-- personal-vault:project-links:start -->\n- [Bad](<${target}>)\n<!-- personal-vault:project-links:end -->`;
  for (const href of ['https://example.com/file', '../../../../outside.md', 'javascript:alert(1)', '//outside/path']) assert.throws(() => parseProjectLinks(wrap(href), folder + '/project-links.md'));
  assert.equal(await readFile(outside, 'utf8'), 'Do not follow');
});

test('failed or capped listings remain unverified, not a false missing-original claim', async t => {
  const f = await fixture(t);
  const folder = (await f.create('Project')).folder;
  await f.files.writeText('raw/a.md', '# A');
  await f.add(folder, 'raw/a.md', 'A');
  const failed = (operation, args) => operation === 'list' && args.path === 'raw' ? Promise.reject(Error('Permission denied')) : f.vault(operation, args);
  assert.equal((await projectsView(failed, folder)).links[0].status, 'unverified');
  const capped = (operation, args) => operation === 'list' && args.path === 'raw' ? Promise.resolve({ items: Array.from({ length: 1000 }, (_, i) => ({ path: `raw/other-${i}.md`, kind: 'file' })) }) : f.vault(operation, args);
  assert.equal((await projectsView(capped, folder)).links[0].status, 'unverified');
});

test('a stale or absent project path cannot silently create another folder', async t => {
  const f = await fixture(t);
  await f.files.writeText('raw/a.md', '# A');
  await assert.rejects(changeProject(f.vault, { action: 'add', folder: 'structured/projects/Absent', target: 'raw/a.md', revision: null }), /folder is unavailable/);
  assert.equal(await f.files.exists('structured/projects/Absent'), false);
});

test('project documents follow newest modification first without changing saved dates', async t => {
  const f = await fixture(t);
  await f.files.writeText('structured/projects/Project/a-new.md', '# New');
  await f.files.writeText('structured/projects/Project/z-old.md', '# Old');
  const stamp = new Date('2000-01-01T00:00:00Z');
  await utimes(path.join(f.root, 'structured/projects/Project/z-old.md'), stamp, stamp);
  const detail = await projectsView(f.vault, 'structured/projects/Project');
  assert.deepEqual(detail.documents.map(d => d.title), ['a-new.md', 'z-old.md']);
});
