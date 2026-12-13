// Rendered navigation checks on the temporary smoke Vault only.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

module.exports = async (window, { root, invoke, js, wait, click }) => {
  assert.ok(process.env.PV_DESKTOP_SMOKE_ROOT);
  assert.equal(await fs.realpath(root), await fs.realpath(process.env.PV_DESKTOP_SMOKE_ROOT));
  const projectRoot = 'structured/projects';
  const projectParent = projectRoot + '/Navigation # Идеи';
  const projectLeaf = projectParent + '/stocks/deep';
  const fileLeaf = 'navigation-fixture/Research # 📝/stocks/deep';
  const fixtures = new Map([
    [projectParent + '/parent.md', '# Parent navigation fixture\n'],
    [projectLeaf + '/leaf.md', '# ProjectNavigationNeedle\n'],
    ['navigation-fixture/parent.md', '# Files parent fixture\n'],
    [fileLeaf + '/leaf.md', '# FileNavigationNeedle\n'],
  ]);
  for (const [file, content] of fixtures) await invoke('create', { path: file, content });
  const row = (attribute, value) => `[${attribute}=${JSON.stringify(value)}]`;
  const navigation = kind => `[data-folder-navigation="${kind}"]`;
  const current = (kind, folder) => `${navigation(kind)}[data-current-folder=${JSON.stringify(folder)}]`;
  const up = kind => `${navigation(kind)} button[aria-label="Up one level"]`;
  async function checkUpSize(kind) {
    const height = await js(`document.querySelector('${up(kind)}').getBoundingClientRect().height`);
    const touch = await js(`matchMedia('(hover: none) and (pointer: coarse)').matches`);
    assert.equal(height, touch ? 40 : 24, `${kind} Up should match the folder toolbar controls`);
  }
  async function location(kind, folder) { await wait(`Boolean(document.querySelector(${JSON.stringify(current(kind, folder))})) && !document.querySelector('main .animate-spin')`, `${kind} folder ${folder}`); }
  async function enter(attribute, folder) { await wait(`Boolean(document.querySelector(${JSON.stringify(row(attribute, folder))}))`, 'visible folder ' + folder); await click(row(attribute, folder)); }
  async function ancestor(kind, folder) {
    const selector = `${navigation(kind)} button${row('data-breadcrumb-path', folder)}`;
    const visible = await js(`Boolean(document.querySelector(${JSON.stringify(selector)})?.getClientRects().length)`);
    if (!visible) await click(`${navigation(kind)} summary`);
    await click(selector);
    await location(kind, folder);
  }
  await click('aside button[aria-label="Projects"]');
  await location('projects', projectRoot);
  assert.equal(await js(`document.querySelector(${JSON.stringify(up('projects'))}).disabled`), true, 'Up stops at Projects root.');
  for (const folder of [projectParent, projectParent + '/stocks', projectLeaf]) await enter('data-project-folder', folder);
  await location('projects', projectLeaf);
  await checkUpSize('projects');
  assert.equal(await js(`document.querySelector('${navigation('projects')} [aria-current="page"]')?.textContent`), 'deep');
  await enter('data-project-document', projectLeaf + '/leaf.md');
  await wait(`document.querySelector('main .markdown-content')?.textContent.includes('ProjectNavigationNeedle')`, 'project leaf preview');
  await click(up('projects'));
  await location('projects', projectParent + '/stocks');
  assert.equal(await js(`Boolean(document.querySelector('[data-file-preview]'))`), false, 'Up closes the old project preview.');
  await ancestor('projects', projectParent);
  await enter('data-project-folder', projectParent + '/stocks');
  await enter('data-project-folder', projectLeaf);
  // Breadcrumbs update before the project request finishes. A disabled button cannot take focus.
  await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-project-document', projectLeaf + '/leaf.md'))})) &&
    Array.from(document.querySelectorAll('[data-projects-view] button')).some(button => button.textContent.trim() === 'Add existing' && !button.disabled)`,
    'loaded project leaf and enabled keyboard destination');
  window.setSize(600, 800);
  await wait(`window.innerWidth <= 650 && Boolean(document.querySelector('${navigation('projects')} summary'))`, 'narrow breadcrumb overflow');
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true);
  await click(`${navigation('projects')} summary`);
  await wait(`Boolean(document.querySelector('${navigation('projects')} details[open]'))`, 'parent folders menu');
  assert.equal(await js(`(() => { const nav=document.querySelector('${navigation('projects')} nav').getBoundingClientRect();const menu=document.querySelector('${navigation('projects')} details[open] ul').getBoundingClientRect();return menu.left>=nav.left-1 && menu.right<=nav.right+1; })()`), true, 'The parent menu stays inside the narrow content pane.');
  await js(`document.querySelector('${navigation('projects')} summary').focus()`);
  window.focus();
  window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(`!document.querySelector('${navigation('projects')} details[open]') && document.activeElement?.tagName === 'SUMMARY'`, 'overflow Escape restores focus');
  await click(`${navigation('projects')} summary`);
  await js(`Array.from(document.querySelectorAll('main button')).find(button => button.textContent.trim() === 'Add existing').focus()`);
  assert.equal(await js('document.activeElement?.textContent.trim()'), 'Add existing', 'Leaving the menu retains keyboard focus on the destination control.');
  window.webContents.focus();
  window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
  window.webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
  window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
  await wait(`Boolean(document.querySelector('dialog[open]')) && !document.querySelector('${navigation('projects')} details[open]')`, 'keyboard focus leaves the overflow before opening a dialog');
  window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
  window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
  await wait(`!document.querySelector('dialog[open]')`, 'breadcrumb handler does not steal dialog Escape');
  await ancestor('projects', projectParent);
  await click(up('projects')); await location('projects', projectRoot);
  assert.equal(await js(`document.querySelector(${JSON.stringify(up('projects'))}).disabled`), true);
  window.setSize(1200, 850);
  await click('aside button[aria-label="Files"]');
  await location('files', '');
  assert.equal(await js(`document.querySelector(${JSON.stringify(up('files'))}).disabled`), true, 'Files cannot navigate above the Vault root.');
  for (const folder of ['navigation-fixture', 'navigation-fixture/Research # 📝', 'navigation-fixture/Research # 📝/stocks', fileLeaf]) await enter('data-vault-folder', folder);
  await location('files', fileLeaf);
  await checkUpSize('files');
  await enter('data-vault-file', fileLeaf + '/leaf.md');
  await wait(`document.querySelector('main .markdown-content')?.textContent.includes('FileNavigationNeedle')`, 'Files leaf preview');
  await click(up('files')); await location('files', 'navigation-fixture/Research # 📝/stocks');
  assert.equal(await js(`Boolean(document.querySelector('[data-file-preview]'))`), false, 'Up closes the old Files preview.');
  await ancestor('files', 'navigation-fixture');
  // Native keyboard activation of an ancestor, not an artificial click event.
  await js(`document.querySelector('${navigation('files')} button[data-breadcrumb-path=""]').focus()`);
  window.focus();
  window.webContents.focus();
  window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Return' });
  window.webContents.sendInputEvent({ type: 'char', keyCode: '\r' });
  window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Return' });
  await location('files', '');
  await enter('data-vault-folder', 'navigation-fixture');
  await enter('data-vault-folder', 'navigation-fixture/Research # 📝');
  await enter('data-vault-folder', 'navigation-fixture/Research # 📝/stocks');
  await enter('data-vault-folder', fileLeaf);
  window.setSize(600, 800);
  await wait(`window.innerWidth <= 650 && Boolean(document.querySelector('${navigation('files')} summary'))`, 'narrow Files breadcrumb menu');
  assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'), true);
  await click(`${navigation('files')} summary`);
  await wait(`Boolean(document.querySelector('${navigation('files')} details[open]'))`, 'Files parent menu');
  assert.equal(await js(`(() => { const nav=document.querySelector('${navigation('files')} nav').getBoundingClientRect();const menu=document.querySelector('${navigation('files')} details[open] ul').getBoundingClientRect();return menu.left>=nav.left-1 && menu.right<=nav.right+1; })()`), true, 'Files parent menu stays inside its narrow pane.');
  await ancestor('files', 'navigation-fixture');
  await click(up('files')); await location('files', '');
  assert.equal(await js(`document.querySelector(${JSON.stringify(up('files'))}).disabled`), true);
  for (const [file, content] of fixtures) assert.equal(await fs.readFile(path.join(root, file), 'utf8'), content, 'Navigation leaves original fixture bytes unchanged.');
  window.setSize(1200, 850);
  console.log('DESKTOP_FOLDER_NAVIGATION_OK: shared Projects/Files breadcrumbs, root limits, immediate parent, intermediate ancestors, Unicode/hash paths, closed previews, narrow overflow/Escape, native keyboard activation and unchanged source bytes.');
};
