// Rendered-window acceptance for the simpler UI. The desktop smoke harness is
// the only caller: both the selected Vault and application settings are temporary.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');

module.exports = async (window, { root, invoke, uiURL, token, smokeRevealRequests }) => {
  assert.ok(process.env.PV_DESKTOP_SMOKE_ROOT, 'Simple UI QA requires the isolated desktop smoke harness.');
  const realRoot = await fs.realpath(root);
  const smokeRoot = await fs.realpath(process.env.PV_DESKTOP_SMOKE_ROOT);
  const tempRoot = await fs.realpath(os.tmpdir());
  const relativeRoot = path.relative(tempRoot, realRoot);
  assert.equal(realRoot, smokeRoot, 'Simple UI QA must use the smoke harness Vault.');
  assert.ok(relativeRoot && relativeRoot !== '..' && !relativeRoot.startsWith(`..${path.sep}`) && !path.isAbsolute(relativeRoot), 'Simple UI QA refuses a Vault outside the system temporary folder.');
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(uiURL).hostname), 'Simple UI QA requires the local fixture UI.');
  assert.ok(token, 'Simple UI QA requires the smoke harness UI token.');

  // A fixture window may be occluded by the owner's active application. Keep
  // actual animation/paint checks running without changing production behavior.
  const backgroundThrottling = window.webContents.getBackgroundThrottling();
  window.webContents.setBackgroundThrottling(false);
  const js = async expression => {
    let timer;
    try { return await Promise.race([window.webContents.executeJavaScript(expression, true), new Promise((_, reject) => { timer = setTimeout(() => reject(Error('UI expression timed out: ' + expression)), 20000); })]); }
    catch (error) { console.error('Simple UI expression failed:', expression); throw error; }
    finally { clearTimeout(timer); }
  };
  const pause = () => new Promise(resolve => setTimeout(resolve, 50));
  // capturePage waits for a compositor frame. Unlike requestAnimationFrame it
  // also completes for an occluded macOS fixture window. Actual geometry,
  // hit-testing, native wheel and saved screenshot assertions remain below.
  const paint = () => window.webContents.capturePage();
  async function wait(expression, label) {
    if (process.env.PV_QA_TRACE) console.log('UI_QA_STEP:', label);
    for (let attempt = 0; attempt < 200; attempt++) {
      if (await js(expression)) return;
      await pause();
    }
    console.error('Simple UI fixture state:', await js('document.body.innerText.slice(0, 6000)'));
    throw new Error(`Simple UI did not reach: ${label}`);
  }
  async function click(selector, label = selector) {
    assert.equal(await js(`(() => { const element = document.querySelector(${JSON.stringify(selector)}); if (!element || element.disabled) return false; element.click(); return true; })()`), true, `Missing or disabled ${label}`);
  }
  async function clickButton(text, scope = 'main') {
    assert.equal(await js(`(() => { const roots = Array.from(document.querySelectorAll(${JSON.stringify(scope)})); const button = roots.flatMap(root => Array.from(root.querySelectorAll('button'))).find(button => button.textContent.trim() === ${JSON.stringify(text)}); if (!button || button.disabled) return false; button.click(); return true; })()`), true, `Missing or disabled button: ${text}`);
  }
  async function search(value) {
    await js(`(() => { const input = Array.from(document.querySelectorAll('input[data-vault-search]')).find(input => input.getClientRects().length); if (!input) throw Error('No visible search input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(value)}); input.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  }
  async function searchLabel(label) {
    await wait(`Array.from(document.querySelectorAll('input[data-vault-search]')).filter(input => input.getClientRects().length).every(input => input.placeholder === ${JSON.stringify(label)} && input.getAttribute('aria-label') === ${JSON.stringify(label)}) && Array.from(document.querySelectorAll('input[data-vault-search]')).some(input => input.getClientRects().length)`, label);
  }
  const row = (attribute, value) => `[${attribute}=${JSON.stringify(value)}]`;
  const notesButton = 'aside button[aria-label="Memory"]';
  const recentTab = '#memory-recent-tab';
  const allTab = '#memory-all-tab';
  async function openAllMemory(label) {
    await click(notesButton, label);
    await wait(`document.querySelector('#memory-recent-tab')?.getAttribute('aria-selected') === 'true'`, 'sidebar entry defaults to Recent');
    await click(allTab, 'All memories');
  }
  const userPath = 'custom/logs/2026-10-30-Идеи.md';
  const userSource = '---\ntitle: Идеи 📝\n---\n# Идеи 📝\n\nSurfaceNeedle — ordinary user content in a custom folder.\n';
  const sourceHash = value => createHash('sha256').update(value).digest('hex');
  const transcript = (messages, id = 'service-fixture') => `<!-- personal-vault-codex-session:${sourceHash(id)} -->\n# Codex conversation\n\nSession: ${JSON.stringify(id)}\n` + messages.map(([role, text, turnId = 'fixture-turn']) => `\n<!-- personal-vault-codex-event:${sourceHash(JSON.stringify([id, turnId, role, text]))} -->\n## ${role} — 2026-12-09T00:00:00Z\n\nProvenance: ${JSON.stringify({ turnId, contentSha256: sourceHash(text) })}\n\n${text}\n`).join('');
  const conversationPath = 'raw/2026/12/09/Direct dialogue.md';
  const conversationSource = transcript([['user', 'DialogueNeedle: keep my direct conversation.'], ['assistant', 'Confirmed answer with the original context.']], 'direct-fixture')
    .replace('# Codex conversation', '# Direct dialogue')
    .replaceAll(/Provenance: ([^\n]+)/g, '<!-- provenance: $1 -->');
  const serviceSources = new Map([
    ['indexes/technical.md', '# Technical index\n\nServiceNeedle index fixture.\n'],
    ['logs/technical.md', '# Technical log\n\nServiceNeedle log fixture.\n'],
    ['AGENTS.md', '# Agent instructions fixture\n\nServiceNeedle root fixture.\n'],
    ['raw/2026-12-09-codex-aaaaaaaaaaaaaaaa.md', transcript([['user', 'This is an app-generated request for a suggested next user message. The user did not write this message.\nServiceNeedle suggestion.'], ['assistant', 'Generated suggestion.']])],
  ]);
  const ownerReply = '<send_user_message_question_reply>\n[{"question":"How long?","answer":"OwnerReplyNeedle — six months, полгода"}]\n</send_user_message_question_reply>';
  const referencePrompt = '## Referenced ChatGPT conversation:\nReferenceServiceNeedle';
  const maintenancePrompt = 'Consolidate the supplied rollout summaries into `memory_summary.md`\nMaintenanceServiceNeedle';
  serviceSources.set('raw/2026-12-09-codex-dddddddddddddddd.md', transcript([['user', maintenancePrompt], ['assistant', 'MaintenanceServiceNeedle automatic result.']], 'maintenance-fixture'));
  serviceSources.set('raw/2026-12-09-codex-eeeeeeeeeeeeeeee.md', transcript([['user', referencePrompt, 'shared'], ['user', maintenancePrompt, 'service-split']], 'classification-fixture'));
  const readerPath = 'qa-reader-long.md';
  const readerSource = '# Long reader fixture\n\n' + Array.from({length:120}, (_,i) => `Paragraph ${i}: Long dialogue should be readable in the application.\n\n`).join('') + '## ReaderEndNeedle\n';
  await invoke('create', { path: readerPath, content: readerSource });
  const ownerDialoguePath = 'raw/2026/12/09/Real clarification replies.md';
  const ownerDialogueSource = transcript([
    ['user', referencePrompt, 'shared'], ['user', ownerReply, 'shared'], ['user', 'Keep my genuine six-month request.', 'shared'],
    ['assistant', 'OwnerAnswerNeedle — genuine answer.', 'shared'], ['assistant', 'PairedServiceNeedle — automatic result.', 'service-split'],
  ], 'classification-fixture');
  for (const [file, content] of serviceSources) await invoke('create', { path: file, content });
  await invoke('create', { path: userPath, content: userSource });
  await invoke('create', { path: conversationPath, content: conversationSource });
  await invoke('create', { path: ownerDialoguePath, content: ownerDialogueSource });
  const duplicatePaths = ['files-a/shared-result.md', 'files-b/shared-result.md'];
  for (const file of duplicatePaths) await invoke('create', { path: file, content: '# DuplicatePathNeedle\n' });
  const exportMemoryPath = 'exports/2026-10-30-export-memory.md';
  await invoke('create', { path: exportMemoryPath, content: '# ExportOnlyNeedle\n' });
  const previewSources = new Map([
    ['qa-preview-a.md', '# PreviewANeedle\n'],
    ['qa-preview-b.md', '# PreviewBNeedle\n'],
  ]);
  for (const [file, content] of previewSources) await invoke('create', { path: file, content });

  const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/pkAAAAASUVORK5CYII=';
  const png = Buffer.from(pngBase64, 'base64');
  // A small real PDF fixture; only binary documents/media are written directly.
  const pdfObjects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R >>',
    '<< /Length 0 >>\nstream\n\nendstream',
  ];
  let pdfSource = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of pdfObjects.entries()) {
    offsets.push(Buffer.byteLength(pdfSource));
    pdfSource += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdfSource);
  pdfSource += `xref\n0 5\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const pdf = Buffer.from(pdfSource);
  const imagePath = 'exports/2024-01-15-sample.png';
  const pdfPath = 'output/2025-02-03-report.pdf';
  for (const directory of ['exports', 'output']) await fs.mkdir(path.join(realRoot, directory), { recursive: true });
  await fs.writeFile(path.join(realRoot, imagePath), png, { flag: 'wx' });
  await fs.writeFile(path.join(realRoot, pdfPath), pdf, { flag: 'wx' });
  const orphanFolder = 'review/Inbox # Тест.assets';
  const orphanFile = `${orphanFolder}/nested/ngrok.out.log`;
  const orphanBytes = Buffer.from('unsupported-file fixture; do not change\n');
  await fs.mkdir(path.dirname(path.join(realRoot, orphanFile)), { recursive: true });
  await fs.writeFile(path.join(realRoot, orphanFile), orphanBytes, { flag: 'wx' });
  await invoke('create', { path: 'review/Inbox # Тест-agent.md', content: '# A differently named memory\n' });

  const deletePath = 'notes/2026-10-30-simple-ui-delete.md';
  const assetPath = deletePath.replace(/\.md$/, '.assets/kept.png');
  const deleteSource = '# Disposable delete fixture\n\nRestoreNeedle stays readable.\n\n![Kept evidence](./2026-10-30-simple-ui-delete.assets/kept.png)\n';
  await invoke('create', { path: deletePath, content: deleteSource });
  await invoke('attach', { markdownPath: deletePath, name: 'kept.png', dataBase64: pngBase64 });
  const unchanged = new Map();
  for (const file of [...serviceSources.keys(), ...previewSources.keys(), ...duplicatePaths, exportMemoryPath, userPath, conversationPath, ownerDialoguePath, readerPath, imagePath, pdfPath, orphanFile]) unchanged.set(file, await fs.readFile(path.join(realRoot, file)));
  const recentScopeFixtures = [];
  await fs.mkdir(path.join(realRoot, 'archive/2026-09-19/tmp'), { recursive: true });
  await fs.mkdir(path.join(realRoot, 'attachments/empty'), { recursive: true });

  try {
    window.setSize(1200, 850);
    if (process.env.PV_QA_TRACE) console.log('UI_QA_WINDOW:', JSON.stringify({ visible: window.isVisible(), minimized: window.isMinimized(), focused: window.isFocused(), backgroundThrottling: window.webContents.getBackgroundThrottling() }));
    await require('./projects-qa.cjs')(window, { root: realRoot, invoke, js, wait, click, clickButton, searchLabel });
    await require('./folder-navigation-qa.cjs')(window, { root: realRoot, invoke, js, wait, click });
    window.webContents.reload();
    await wait(`document.querySelector('aside button[aria-current="page"]')?.getAttribute('aria-label') === 'Memory'`, 'Memory as the default section');
    await searchLabel('Search recent memories');
    assert.equal(await js(`document.querySelectorAll('aside button[aria-label="Memory"]').length`), 1);
    assert.equal(await js(`Boolean(document.querySelector('aside button[aria-label="Recent"]'))`), false, 'Recent is a Memory range, not a separate navigation section.');
    await wait(`document.querySelector('#memory-recent-tab')?.getAttribute('aria-selected') === 'true' && document.querySelector('[role="tabpanel"]')?.getAttribute('aria-labelledby') === 'memory-recent-tab'`, 'Recent is the default Memory range');
    await js(`document.querySelector('#memory-recent-tab').focus(); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight', bubbles:true})); true`);
    await wait(`document.querySelector('#memory-all-tab')?.getAttribute('aria-selected') === 'true' && document.activeElement.id === 'memory-all-tab'`, 'keyboard changes to All');
    await js(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown', {key:'Home', bubbles:true})); true`);
    await wait(`document.querySelector('#memory-recent-tab')?.getAttribute('aria-selected') === 'true' && document.activeElement.id === 'memory-recent-tab'`, 'keyboard returns to Recent');
    assert.equal(await js(`Boolean(document.querySelector('aside button[aria-label="Archive"]'))`), false, 'Archive must stay out of navigation.');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-recent-path', userPath))}))`, 'custom-folder user memory in Recent');
    const sizes = await js(`(() => {
      const row = document.querySelector(${JSON.stringify(row('data-recent-path', userPath))});
      return ['.truncate', 'p.line-clamp-2', '.rounded.font-medium', '.text-right span'].map(selector =>
        parseFloat(getComputedStyle(row.querySelector(selector)).fontSize));
    })()`);
    assert.deepEqual(sizes, [16, 15, 13, 14], 'Desktop Recent title, excerpt, badge and time');
    assert.ok(await js(`document.querySelector('header').scrollWidth <= document.querySelector('header').clientWidth`), 'Header fits desktop width');
    assert.equal(await js(`document.querySelector('main').innerText.includes('no matching memory file')`), false, 'Attachment filename diagnostics must not become a Recent banner.');
    assert.equal(await js(`Boolean(document.querySelector('main [data-attachment-folders]'))`), false, 'Attachment diagnostics belong only in Files.');
    assert.equal(await js(`Boolean(document.querySelector('aside [data-vault-folder], aside button[aria-label^="Expand "]'))`), false, 'Normal navigation must not expose the original folder tree.');
    assert.equal(await js(`/(?:AGENTS\.md|technical\.md|indexes|^logs$)/m.test(document.querySelector('aside').innerText)`), false, 'Normal navigation must not show service folders/files.');
    for (const file of serviceSources.keys()) assert.equal(await js(`Boolean(document.querySelector(${JSON.stringify(row('data-recent-path', file))}))`), false, `Service file leaked into Recent: ${file}`);
    assert.equal(await js(`document.querySelector('main').innerText.includes('ServiceNeedle')`), false);

    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-recent-path', conversationPath))}))`, 'direct conversation in Recent');
    await click(row('data-recent-path', conversationPath), 'direct conversation row');
    await wait(`document.querySelector('[role="dialog"] .markdown-content')?.textContent.includes('Confirmed answer with the original context.')`, 'readable direct conversation');
    assert.equal(await js(`/Provenance:|Session:|contentSha256/.test(document.querySelector('[role="dialog"] .markdown-content').textContent)`), false, 'Dialogue display must not expose capture bookkeeping.');
    await click('[role="dialog"] button[title="Close"]', 'close conversation preview');

    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-recent-path', ownerDialoguePath))}))`, 'real clarification in Recent');
    await click(row('data-recent-path', ownerDialoguePath), 'real clarification preview');
    await wait(`document.querySelector('[role="dialog"] .markdown-content')?.textContent.includes('OwnerReplyNeedle')`, 'human answer envelope in Recent preview');
    assert.equal(await js(`getComputedStyle(document.querySelector('[role="dialog"] .markdown-content')).fontSize`), '16px');
    console.log('DESKTOP_READABLE_TYPE_OK: Recent and Markdown sizes');
    assert.equal(await js(`/ReferenceServiceNeedle|MaintenanceServiceNeedle|PairedServiceNeedle/.test(document.querySelector('[role="dialog"] .markdown-content').textContent)`), false, 'Recent preview must use shared cross-file classification.');
    await click('[role="dialog"] button[title="Close"]', 'close real clarification preview');
    for (const query of ['ReferenceServiceNeedle', 'MaintenanceServiceNeedle', 'PairedServiceNeedle']) {
      await search(query);
      await wait(`document.querySelector('main').innerText.includes(${JSON.stringify(`0 results for "${query}"`)}) && !document.querySelector('[data-search-path]')`, `Recent excludes ${query}`);
    }

    await search('SurfaceNeedle');
    await wait(`document.querySelector('main').innerText.includes('1 result for "SurfaceNeedle"') && document.querySelector('main').innerText.includes('SurfaceNeedle')`, 'ordinary user search result');
    assert.equal(await js(`document.querySelector('main').innerText.includes('ServiceNeedle')`), false);
    await search('ServiceNeedle');
    await wait(`document.querySelector('main').innerText.includes('0 results for "ServiceNeedle"') && !document.querySelector('[data-search-path]')`, 'Recent search excludes service content');

    await openAllMemory('Memory navigation');
    await searchLabel('Search all memories');
    assert.equal(await js(`Array.from(document.querySelectorAll('input[data-vault-search]')).every(input => input.value === '')`), true, 'Changing tabs must clear the previous search.');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', userPath))}))`, 'custom-folder memory in Memory');
    for (const file of serviceSources.keys()) assert.equal(await js(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', file))}))`), false, `Service file leaked into Memory: ${file}`);
    for (const query of ['ServiceNeedle', 'ReferenceServiceNeedle', 'MaintenanceServiceNeedle', 'PairedServiceNeedle', 'sample.png', 'ExportOnlyNeedle']) {
      await search(query);
      await wait(`document.querySelector('main').innerText.includes(${JSON.stringify(`0 results for "${query}"`)}) && !document.querySelector('[data-search-path]')`, `Memory search excludes ${query}`);
    }
    await search('');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', userPath))}))`, 'Memory collection restored after search');
    await click(row('data-material-path', ownerDialoguePath), 'real clarification in Memory');
    await wait(`document.querySelector('main .markdown-content')?.textContent.includes('OwnerReplyNeedle') && document.querySelector('main .markdown-content')?.textContent.includes('OwnerAnswerNeedle')`, 'real dialogue in Memory preview');
    assert.equal(await js(`/ReferenceServiceNeedle|PairedServiceNeedle/.test(document.querySelector('main .markdown-content').textContent)`), false, 'Memory preview excludes reference and paired service messages.');
    await click('button[title="Close memory"]', 'close real dialogue in Memory');
    console.log('DESKTOP_SHARED_CLASSIFICATION_OK: Recent/Memory lists, searches and previews hide service envelopes and cross-file paired replies, preserve human answer envelopes/same-turn dialogue, and leave raw bytes unchanged.');
    await click(row('data-material-path', userPath), 'Unicode user-memory row');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('SurfaceNeedle')`, 'memory opened through the rendered Memory row');
    assert.equal(await js(`(() => { const summary = Array.from(document.querySelectorAll('main summary')).find(summary => summary.textContent.trim() === 'File details'); return !!summary && !summary.parentElement.open; })()`), true, 'The source path belongs in a closed File details disclosure.');
    assert.equal(await js(`document.querySelector('main').innerText.includes(${JSON.stringify(userPath)})`), false, 'Ordinary memory details should not expose the full source path by default.');
    await js(`Array.from(document.querySelectorAll('main summary')).find(summary => summary.textContent.trim() === 'File details').click()`);

    await clickButton('Edit', 'main section');
    await wait(`Boolean(document.querySelector('section textarea'))`, 'ordinary editor');
    assert.equal(await js(`document.querySelector('section textarea').value.startsWith('# Идеи') && !document.querySelector('section textarea').value.includes('title:')`), true, 'Ordinary editing must show memory text without its saved header.');
    assert.equal(await js(`document.querySelector('section input[type="file"]')?.disabled`), true, 'Attaching a file must not overwrite an unsaved draft.');
    await clickButton('Cancel', 'main section');
    assert.equal(await js(`document.querySelector('section input[type="file"]')?.disabled`), false, 'Attachment controls become available after cancelling the edit.');
    assert.equal(await fs.readFile(path.join(realRoot, userPath), 'utf8'), userSource, 'Cancelling an ordinary edit preserves the entire source.');
    await wait(`document.querySelector('main').innerText.includes(${JSON.stringify(userPath)})`, 'expanded source path');
    await js(`Array.from(document.querySelectorAll('main summary')).find(summary => summary.textContent.trim() === 'File details').click()`);

    await click('aside button[aria-label="Files"]', 'Files navigation');
    await searchLabel('Search in Files');
    assert.equal(await js(`Boolean(document.querySelector('[role="tablist"][aria-label="Memory range"]'))`), false, 'Files has no Memory range switch.');
    await wait(`Boolean(document.querySelector('[data-vault-folder="indexes"]')) && Boolean(document.querySelector('[data-vault-folder="logs"]')) && Boolean(document.querySelector('[data-vault-file="AGENTS.md"]'))`, 'Files opens the original Vault root, including technical folders');
    assert.equal(await js(`Boolean(document.querySelector('aside button[aria-label="Expand indexes"]')) && Boolean(document.querySelector('aside button[aria-label="Expand logs"]'))`), true, 'Files retains the original expandable folder tree.');
    assert.equal(await js(`Boolean(document.querySelector('[data-vault-folder="archive"], [data-vault-folder="attachments"], aside button[aria-label="Expand archive"], aside button[aria-label="Expand attachments"]'))`), false, 'Empty legacy roots must be absent from the root list and tree.');
    assert.deepEqual(await fs.readdir(path.join(realRoot, 'archive/2026-09-19/tmp')), [], 'Presentation must not delete empty folders.');
    await invoke('create', { path: 'archive/2026-10-30/legacy.md', content: '# Legacy original retained\n' });
    await fs.writeFile(path.join(realRoot, 'attachments/legacy.png'), png);
    await openAllMemory('Memory before refreshed Files');
    await wait(`document.querySelector('aside button[aria-current="page"]')?.getAttribute('aria-label') === 'Memory'`, 'Memory navigation');
    await click('aside button[aria-label="Files"]', 'Files with populated legacy roots');
    await wait(`Boolean(document.querySelector('[data-vault-folder="archive"]')) && Boolean(document.querySelector('[data-vault-folder="attachments"]')) && Boolean(document.querySelector('aside button[aria-label="Expand archive"]')) && Boolean(document.querySelector('aside button[aria-label="Expand attachments"]'))`, 'Populated legacy roots remain accessible in Files and the tree');
    assert.equal(await fs.readFile(path.join(realRoot, 'archive/2026-10-30/legacy.md'), 'utf8'), '# Legacy original retained\n');
    assert.deepEqual(await fs.readFile(path.join(realRoot, 'attachments/legacy.png')), png);
    console.log('DESKTOP_NAVIGATION_CLEANUP_OK: no Archive navigation/action; empty legacy roots omitted, populated originals and recovery preserved.');
    await wait(`Boolean(document.querySelector('[data-attachment-folders] summary'))`, 'Files attachment disclosure');
    assert.equal(await js(`document.querySelector('[data-attachment-folders]').open`), false, 'Attachment details start collapsed.');
    await click('[data-attachment-folders] summary', 'attachment-folder disclosure');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-attachment-folder', orphanFolder))}))`, 'specific folder path in the disclosure');
    await click(`${row('data-attachment-folder', orphanFolder)} button`, 'Open in Files for the selected folder');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-folder', orphanFolder + '/nested'))}))`, 'Open in Files navigates to the exact attachment folder');
    assert.equal(await js(`document.querySelector('[data-attachment-folders]').open`), false, 'Opening the folder closes the optional disclosure.');
    await click(row('data-vault-folder', orphanFolder + '/nested'), 'nested attachment folder');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', orphanFile))}))`, 'nested unsupported file');
    await click(row('data-vault-file', orphanFile), 'unsupported log preview');
    await wait(`document.querySelector('[data-file-preview]')?.textContent.includes('Open it with your usual app.')`, 'unsupported-file folder action');
    const revealsBefore = smokeRevealRequests.length;
    await clickButton('Open folder', '[data-file-preview]');
    for (let attempt = 0; attempt < 100 && smokeRevealRequests.length === revealsBefore; attempt++) await pause();
    assert.deepEqual(smokeRevealRequests.at(-1), { relativePath: orphanFile, target: path.join(realRoot, orphanFile) }, 'Rendered Open folder must send the exact file through authenticated API and checked desktop IPC, not the Vault root.');
    assert.deepEqual(await fs.readFile(path.join(realRoot, orphanFile)), orphanBytes);
    await click('aside button[aria-label="Files"]', 'return to original Files root');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', readerPath))}))`, 'root files after exact-folder navigation');
    console.log('DESKTOP_ATTACHMENT_LOCATIONS_OK: Recent is quiet; Files disclosure lists exact paths, opens the correct folder and preserves bytes; unsupported-file reveal reaches the checked desktop target.');
    await click(row('data-vault-file', readerPath), 'long file preview');
    await wait(`document.querySelector('[data-file-preview] .markdown-content')?.textContent.includes('ReaderEndNeedle')`, 'long file content');
    await js(`window.__readerScroll = document.querySelector('[data-reader-scroll]'); window.__readerScroll.scrollTop = 100; true`);
    await click('[aria-label="Expand preview"]', 'expand diagonal-arrow button');
    await wait(`Boolean(document.querySelector('[role="dialog"][data-expanded="true"]'))`, 'expanded file dialog');
    assert.equal(await js(`document.querySelector('[data-reader-scroll]') === window.__readerScroll && document.querySelector('[data-reader-scroll]').scrollTop > 0`), true, 'Expansion preserves the same content and scroll element.');
    assert.equal(await js(`(() => { const r=document.querySelector('[role="dialog"][data-expanded]').getBoundingClientRect(); return r.width > innerWidth*0.85 && r.height > innerHeight*0.85; })()`), true, 'The expanded reader uses the application viewport.');
    const wheelPoint = await js(`(() => { const e=document.querySelector('[data-reader-scroll]');e.scrollTop=0;const r=e.getBoundingClientRect();return {x:Math.round(r.right-30),y:Math.round(r.top+r.height/2)}; })()`);
    window.focus();
    window.webContents.focus();
    await paint();
    assert.equal(await js(`document.querySelector('[data-reader-scroll]').contains(document.elementFromPoint(${wheelPoint.x}, ${wheelPoint.y}))`), true, 'Native wheel input must target the visible reader after layout settles.');
    window.webContents.sendInputEvent({ type: 'mouseMove', ...wheelPoint });
    window.webContents.sendInputEvent({ type: 'mouseWheel', ...wheelPoint, deltaX: 0, deltaY: -500, canScroll: true });
    await wait(`document.querySelector('[data-reader-scroll]').scrollTop > 0`, 'wheel scroll inside expanded reader');
    await js(`(() => { const e=document.querySelector('[data-reader-scroll]');e.scrollTop=e.scrollHeight;return true; })()`);
    assert.equal(await js(`(() => { const e=document.querySelector('[data-reader-scroll]'); const end=Array.from(e.querySelectorAll('h2')).find(n=>n.textContent==='ReaderEndNeedle');return end.getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1; })()`), true, 'The final dialogue paragraph is reachable in the expanded scroll area.');
    await js(`(() => { const e=Array.from(document.querySelectorAll('[role="dialog"][data-expanded] button')).filter(b=>!b.disabled).at(-1);e.focus();return true; })()`);
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Tab' });
    window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Tab' });
    await wait(`document.activeElement === document.querySelector('[role="dialog"][data-expanded] summary')`, 'Tab wraps to the first focusable control inside the expanded reader');
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    await wait(`!document.querySelector('[role="dialog"][data-expanded]') && Boolean(document.querySelector('[data-file-preview]'))`, 'Escape returns to the inline preview');
    assert.equal(await js(`document.activeElement?.getAttribute('aria-label')`), 'Expand preview', 'Escape restores focus to the expand button.');
    const readerPoint=await js(`(() => { const e=document.querySelector(${JSON.stringify(row('data-vault-file', readerPath))});e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}; })()`);
    for (const clickCount of [1,2]) {
      window.webContents.sendInputEvent({type:'mouseDown',...readerPoint,button:'left',clickCount});
      window.webContents.sendInputEvent({type:'mouseUp',...readerPoint,button:'left',clickCount});
    }
    await wait(`document.querySelector('[role="dialog"][data-expanded] .markdown-content')?.textContent.includes('ReaderEndNeedle')`, 'native double-click opens the file in a large dialog');
    await click('[aria-label="Collapse preview"]', 'collapse reader');
    await click('[data-vault-file="qa-preview-a.md"]', 'editable preview before expansion');
    await wait(`document.querySelector('[data-file-preview] .markdown-content')?.textContent.includes('PreviewANeedle')`, 'editable source loaded');
    await clickButton('Edit', 'main section');
    await js(`(() => { const e=document.querySelector('section textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,'Unsaved reader draft');e.dispatchEvent(new Event('input',{bubbles:true}));return true; })()`);
    await click('[aria-label="Expand preview"]', 'expand unsaved draft');
    await wait(`document.querySelector('[role="dialog"][data-expanded] textarea')?.value === 'Unsaved reader draft'`, 'expansion preserves the unsaved editor');
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    await wait(`!document.querySelector('[role="dialog"][data-expanded]') && document.querySelector('section textarea')?.value === 'Unsaved reader draft'`, 'collapse preserves the unsaved draft');
    await clickButton('Cancel', 'main section');
    await openAllMemory('Memory double-click');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', ownerDialoguePath))}))`, 'Memory dialogue row');
    await click(row('data-material-path', ownerDialoguePath));
    await wait(`Boolean(document.querySelector('[data-file-preview] .markdown-content'))`, 'Memory side preview');
    await js(`document.querySelector(${JSON.stringify(row('data-material-path', ownerDialoguePath))}).dispatchEvent(new MouseEvent('dblclick',{bubbles:true})); true`);
    await wait(`document.querySelector('[role="dialog"][data-expanded] .markdown-content')?.textContent.includes('OwnerReplyNeedle')`, 'Memory double-click expands the same classified dialogue');
    assert.equal(await js(`/ReferenceServiceNeedle|PairedServiceNeedle/.test(document.querySelector('[role="dialog"][data-expanded]').textContent)`), false, 'Expanded Memory keeps shared service classification.');
    window.setSize(620,760);
    await wait('window.innerWidth <= 650', 'narrow expanded reader');
    assert.equal(await js(`(() => { const r=document.querySelector('[role="dialog"][data-expanded]').getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth+1; })()`), true, 'Expanded reader stays within a narrow application window.');
    await click('[aria-label="Collapse preview"]');
    window.setSize(1200,850);
    await wait('window.innerWidth >= 1100', 'wide reader window restored');
    await click('aside button[aria-label="Files"]');
    await wait(`Boolean(document.querySelector('[data-vault-file="qa-preview-a.md"]'))`, 'Files root after reader regressions');
    console.log('DESKTOP_EXPANDED_READER_OK: native double-click, expand/collapse, independent wheel scroll, end-of-dialogue access, focus/Escape, preserved draft, Memory classification and narrow layout.');
    await click('[data-vault-file="qa-preview-a.md"]', 'preview fixture before Files reset');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('PreviewANeedle')`, 'first preview fixture');
    await clickButton('Edit', 'main section');
    await wait(`Boolean(document.querySelector('section textarea'))`, 'file editor before Files reset');
    await click('aside button[aria-label="Files"]', 'active Files resets its browser');
    await wait(`Boolean(document.querySelector('[data-vault-file="qa-preview-a.md"]')) && !document.querySelector('.markdown-content') && !document.querySelector('section textarea')`, 'active Files clears old preview/editor actions at the root');
    await click('[data-vault-file="qa-preview-a.md"]', 'preview fixture before breadcrumb reset');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('PreviewANeedle')`, 'preview before root breadcrumb');
    await click('[data-folder-navigation="files"] button[data-breadcrumb-path=""]');
    await wait(`!document.querySelector('.markdown-content') && !document.querySelector('section textarea')`, 'root breadcrumb clears preview/actions even at the current root');

    // Complete A's real fixture read, then hold a copied response while B opens.
    // The copied response deliberately ignores cancellation: the UI must check
    // its aborted request before rendering, rather than trusting completion order.
    await js(`(() => { window.__pvPreviewOriginalFetch = window.fetch; window.__pvPreviewAborted = false; window.__pvPreviewHeld = false; window.__pvPreviewReleased = false; window.fetch = async (input, init) => { if (String(input) !== '/api/files/qa-preview-a.md') return window.__pvPreviewOriginalFetch(input, init); init?.signal?.addEventListener('abort', () => { window.__pvPreviewAborted = true; }, { once: true }); const response = await window.__pvPreviewOriginalFetch(input, init); const body = await response.text(); const copy = new Response(body, { status: response.status, headers: response.headers }); window.__pvPreviewHeld = true; await new Promise(resolve => { window.__pvPreviewRelease = resolve; }); window.__pvPreviewReleased = true; return copy; }; })()`);
    try {
      await click('[data-vault-file="qa-preview-a.md"]', 'delayed preview A');
      await wait('window.__pvPreviewHeld === true', 'A response held until B loads');
      await click('[data-vault-file="qa-preview-b.md"]', 'newer preview B');
      await wait(`document.querySelector('.markdown-content')?.textContent.includes('PreviewBNeedle')`, 'B renders before the delayed A response');
      assert.equal(await js('window.__pvPreviewAborted'), true, 'Selecting B aborts the old A request.');
      await js('window.__pvPreviewRelease(); new Promise(resolve => setTimeout(resolve, 100))');
      assert.equal(await js(`window.__pvPreviewReleased && document.querySelector('main h2')?.textContent === 'qa-preview-b.md' && document.querySelector('.markdown-content')?.textContent.includes('PreviewBNeedle') && !document.querySelector('.markdown-content')?.textContent.includes('PreviewANeedle')`), true, 'A late response must not replace the selected B header or body.');
    } finally {
      await js('if (window.__pvPreviewRelease) window.__pvPreviewRelease(); if (window.__pvPreviewOriginalFetch) window.fetch = window.__pvPreviewOriginalFetch; delete window.__pvPreviewOriginalFetch; delete window.__pvPreviewRelease; true');
    }
    await click('aside button[title="files-a"]', 'sidebar folder replaces old preview');
    await wait(`Boolean(document.querySelector('[data-vault-file="files-a/shared-result.md"]')) && !document.querySelector('.markdown-content') && !document.querySelector('section textarea')`, 'another sidebar folder clears old preview/editor actions');
    await click('[data-vault-file="files-a/shared-result.md"]', 'same-folder preview');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('DuplicatePathNeedle')`, 'same-folder memory opened');
    await click('aside button[title="files-a"]', 'reselect current sidebar folder');
    await wait(`Boolean(document.querySelector('[data-vault-file="files-a/shared-result.md"]')) && !document.querySelector('.markdown-content') && !document.querySelector('section textarea')`, 'reselecting the current sidebar folder clears stale preview/actions');
    await click('aside button[aria-label="Files"]', 'return to root before global search');
    await wait(`Boolean(document.querySelector('[data-vault-folder="exports"]'))`, 'Vault root before global-search checks');
    await click('[data-vault-folder="exports"]', 'exports folder');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', imagePath))}))`, 'exported image at its original filesystem path');
    await click(row('data-vault-file', imagePath), 'exported image');
    await wait(`Boolean(document.querySelector('main img')?.naturalWidth)`, 'exported image preview');
    await search('report.pdf');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-search-path', pdfPath))}))`, 'Files search finds a PDF outside the current exports folder');
    assert.equal(await js(`document.querySelector(${JSON.stringify(row('data-search-path', pdfPath))}).innerText.includes(${JSON.stringify(pdfPath)})`), true, 'Global file search shows the original relative path.');
    await search('sample.png');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-search-path', imagePath))}))`, 'Files search includes binary filenames');
    await search('ServiceNeedle');
    await wait(`document.querySelector('main').innerText.includes('${serviceSources.size + 1} results for "ServiceNeedle"')`, 'Files search includes technical content globally');
    for (const file of serviceSources.keys()) assert.equal(await js(`Boolean(document.querySelector(${JSON.stringify(row('data-search-path', file))}))`), true, `Global Files search omitted ${file}`);
    assert.equal(await js(`Boolean(document.querySelector(${JSON.stringify(row('data-search-path', ownerDialoguePath))}))`), true, 'Files retains service text inside a mixed original too.');
    await search('shared-result.md');
    await wait(`document.querySelector('main').innerText.includes('2 results for "shared-result.md"')`, 'same-named files in different folders');
    for (const file of duplicatePaths) assert.equal(await js(`document.querySelector(${JSON.stringify(row('data-search-path', file))})?.innerText.includes(${JSON.stringify(file)})`), true, `Duplicate filename must show its path: ${file}`);
    if (process.env.PV_SIMPLE_UI_SEARCH_SCREENSHOT) {
      await paint();
      await wait(`document.querySelectorAll('[data-search-path]').length === 2 && !document.querySelector('main .animate-spin') && document.querySelector('main').innerText.includes('2 results for "shared-result.md"')`, 'global search is ready for its screenshot');
      await fs.writeFile(process.env.PV_SIMPLE_UI_SEARCH_SCREENSHOT, (await window.webContents.capturePage()).toPNG());
    }
    await search('');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', imagePath))}))`, 'clearing search returns to the browsed folder');
    const fixtureVaultName = await js(`document.querySelector('[data-folder-navigation="files"] [data-breadcrumb-path=""]')?.textContent.trim()`);
    assert.ok(fixtureVaultName, 'Files has a Vault-root breadcrumb.');
    await click('[data-folder-navigation="files"] button[data-breadcrumb-path=""]');
    await wait(`Boolean(document.querySelector('[data-vault-folder="exports"]')) && Boolean(document.querySelector('[data-vault-file="AGENTS.md"]'))`, 'root breadcrumb returns to the selected Vault root');
    await click('[data-vault-folder="exports"]', 'exports folder before leaving Files');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', imagePath))}))`, 'nested Files view before tab change');
    await openAllMemory('Memory between Files visits');
    await click('aside button[aria-label="Files"]', 'return to Files');
    await wait(`Boolean(document.querySelector('[data-vault-folder="exports"]')) && Boolean(document.querySelector('[data-vault-file="AGENTS.md"]'))`, 'returning to Files starts at the Vault root');
    if (process.env.PV_SIMPLE_UI_FILES_SCREENSHOT) await fs.writeFile(process.env.PV_SIMPLE_UI_FILES_SCREENSHOT, (await window.webContents.capturePage()).toPNG());

    await openAllMemory('Memory navigation');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', deletePath))}))`, 'disposable memory');
    await click(row('data-material-path', deletePath), 'disposable memory row');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('RestoreNeedle') && Boolean(document.querySelector('.markdown-content img')?.naturalWidth)`, 'disposable memory and linked asset');
    await js('window.__pvSimpleConfirm = window.confirm; window.__pvSimpleConfirmCalls = 0; window.confirm = () => { window.__pvSimpleConfirmCalls++; return false; }; true');
    await clickButton('Delete', 'main section');
    await wait('window.__pvSimpleConfirmCalls === 1', 'Delete confirmation cancellation');
    assert.equal(await fs.readFile(path.join(realRoot, deletePath), 'utf8'), deleteSource, 'Cancelling Delete must preserve the original memory.');
    assert.deepEqual(await fs.readFile(path.join(realRoot, assetPath)), png, 'Cancelling Delete must preserve the adjacent asset.');
    assert.equal(await js(`Boolean(document.querySelector('.markdown-content'))`), true, 'Cancelling Delete must keep the memory open.');
    await js('window.confirm = () => { window.__pvSimpleConfirmCalls++; return true; }; true');
    await clickButton('Delete', 'main section');
    await wait(`!document.querySelector(${JSON.stringify(row('data-material-path', deletePath))}) && !document.querySelector('.markdown-content')`, 'memory removed from the ordinary view after Delete');
    await assert.rejects(fs.stat(path.join(realRoot, deletePath)), { code: 'ENOENT' });
    await assert.rejects(fs.stat(path.join(realRoot, assetPath)), { code: 'ENOENT' });

    await click('aside button[aria-label="Recently Deleted"]', 'Recently Deleted navigation');
    await searchLabel('Search in Recently Deleted');
    const deletedRowExpression = `Array.from(document.querySelectorAll('[data-deleted-path]')).find(element => element.textContent.includes(${JSON.stringify(path.basename(deletePath))}))`;
    await wait(`Boolean(${deletedRowExpression})`, 'recoverable deleted memory');
    assert.equal(await js(`Array.from(document.querySelectorAll('main button')).some(button => /permanent|empty\s+(?:trash|bin|recently deleted)|erase/i.test(button.textContent))`), false, 'Recently Deleted must not offer permanent deletion or empty-trash controls.');
    const deletedPath = await js(`(${deletedRowExpression}).getAttribute('data-deleted-path')`);
    assert.equal(await fs.readFile(path.join(realRoot, deletedPath), 'utf8'), deleteSource, 'Deleted memory remains an ordinary recoverable file.');
    assert.deepEqual(await fs.readFile(path.join(realRoot, deletedPath.replace(/\.md$/, '.assets/kept.png'))), png, 'Deleted memory retains its adjacent assets.');
    await search('SurfaceNeedle');
    await wait(`document.querySelector('main').innerText.includes('0 results for "SurfaceNeedle"')`, 'Recently Deleted search excludes active memory');
    await search('RestoreNeedle');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-search-path', deletedPath))}))`, 'Recently Deleted search finds recoverable content');
    await search('');
    await wait(`Boolean(${deletedRowExpression})`, 'Recently Deleted collection restored after search');
    await js(`(() => { const button = (${deletedRowExpression}).querySelector('button'); if (!button || button.textContent.trim() !== 'Restore' || button.disabled) throw Error('Missing enabled Restore button'); button.click(); })()`);
    await wait(`!(${deletedRowExpression}) && document.querySelector('main').innerText.includes('Restored.')`, 'Restore from Recently Deleted');
    assert.equal(await fs.readFile(path.join(realRoot, deletePath), 'utf8'), deleteSource);
    assert.deepEqual(await fs.readFile(path.join(realRoot, assetPath)), png);
    await assert.rejects(fs.stat(path.join(realRoot, deletedPath)), { code: 'ENOENT' });

    await click('button[title="Settings"]', 'Settings');
    await wait(`Boolean(document.querySelector('[role="menu"]'))`, 'Settings menu');
    assert.equal(await js(`Array.from(document.querySelectorAll('[role="menu"] button')).some(button => button.textContent.includes('All files'))`), false, 'Settings must not duplicate Files navigation.');
    await click('button[title="Settings"]', 'close Settings');
    await click('aside button[aria-label="Files"]', 'direct Files navigation');
    await wait(`Boolean(document.querySelector('[data-vault-file="AGENTS.md"]'))`, 'original root file in Files');
    await click('[data-vault-file="AGENTS.md"]', 'root instruction file');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('ServiceNeedle')`, 'technical content remains readable in Files');

    await openAllMemory('return to Memory');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', deletePath))}))`, 'restored memory in Memory');
    await click(row('data-material-path', deletePath), 'restored memory row');
    await wait(`document.querySelector('.markdown-content')?.textContent.includes('RestoreNeedle') && Boolean(document.querySelector('.markdown-content img')?.naturalWidth)`, 'restored relative asset link still works');
    await click('button[title="Close memory"]', 'Close memory');

    window.setSize(600, 800);
    await wait('window.innerWidth <= 600', 'narrow window');
    assert.equal(await js(`document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1`), true, 'The narrow window must not overflow horizontally.');
    assert.equal(await js(`Array.from(document.querySelectorAll('input[data-vault-search]')).some(input => { const bounds = input.getBoundingClientRect(); return bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth && bounds.bottom <= innerHeight; })`), true, 'Search must remain visible in the narrow window.');
    await searchLabel('Search all memories');
    assert.equal(await js(`['Memory', 'Files', 'Recently Deleted'].every(label => { const button = Array.from(document.querySelectorAll('aside button')).find(button => button.getAttribute('aria-label') === label); if (!button) return false; const bounds = button.getBoundingClientRect(); return bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth && bounds.top >= 0 && bounds.bottom <= innerHeight; })`), true, 'All navigation actions need visible, labelled controls in the narrow window.');
    assert.equal(await js(`['memory-recent-tab', 'memory-all-tab'].every(id => { const tab = document.getElementById(id); const bounds = tab?.getBoundingClientRect(); return bounds && bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth && bounds.bottom <= innerHeight; })`), true, 'Both Memory ranges remain visible in a narrow window.');
    await click('aside button[aria-label="Files"]', 'narrow Files navigation');
    await searchLabel('Search in Files');
    await wait(`Boolean(document.querySelector('[data-vault-folder="exports"]')) && Boolean(document.querySelector('[data-vault-file="AGENTS.md"]')) && !document.querySelector('main .animate-spin')`, 'narrow Files opens the Vault root');
    await paint();
    assert.equal(await js(`document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1`), true, 'The narrow Files root must not overflow horizontally.');
    await search('shared-result.md');
    await wait(`document.querySelectorAll('[data-search-path]').length === 2 && !document.querySelector('main .animate-spin')`, 'narrow global Files search');
    assert.equal(await js(`document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1`), true, 'Narrow Files search results and their paths must not overflow horizontally.');
    await openAllMemory('return to narrow Memory');
    await searchLabel('Search all memories');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-material-path', userPath))})) && !document.querySelector('main .animate-spin')`, 'Memory restored after narrow Files test');
    await click('button[title="Settings"]', 'narrow Settings');
    await wait(`Boolean(document.querySelector('[role="menu"]'))`, 'narrow Settings menu');
    window.focus();
    window.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'Escape' });
    window.webContents.sendInputEvent({ type: 'keyUp', keyCode: 'Escape' });
    await wait(`!document.querySelector('[role="menu"]')`, 'Settings closes with Escape');

    window.setSize(1200, 850);
    await wait('window.innerWidth >= 1100', 'wide window restored');
    // Search in Recent means exactly its newest 50 memories, not every saved
    // memory. These known fixture paths are created only after the temp-root
    // safety gate above and removed individually in finally.
    const olderPath = 'scope-history/older-memory.md';
    await invoke('create', { path: olderPath, content: '# OlderScopeNeedle\n' });
    recentScopeFixtures.push(olderPath);
    await fs.utimes(path.join(realRoot, olderPath), new Date('1999-01-01T00:00:00Z'), new Date('1999-01-01T00:00:00Z'));
    for (let index = 0; index < 51; index++) {
      const file = `scope-history/newer-${String(index).padStart(2, '0')}.md`;
      await invoke('create', { path: file, content: `# Newer fixture ${index}\n` });
      recentScopeFixtures.push(file);
    }
    await click(notesButton, 'Memory default Recent search scope');
    await searchLabel('Search recent memories');
    await wait(`document.querySelectorAll('[data-recent-path]').length === 50`, 'Recent newest50 collection');
    assert.equal(await js(`Boolean(document.querySelector(${JSON.stringify(row('data-recent-path', olderPath))}))`), false, 'The older memory is outside the displayed Recent collection.');
    await search('OlderScopeNeedle');
    await wait(`document.querySelector('main').innerText.includes('0 results for "OlderScopeNeedle"')`, 'Recent search does not reach outside its displayed collection');
    await click(allTab, 'All searches the complete memory collection');
    await searchLabel('Search all memories');
    assert.equal(await js(`Array.from(document.querySelectorAll('input[data-vault-search]')).every(input => input.value === 'OlderScopeNeedle')`), true, 'Changing the Memory range preserves the query and reruns it in the new scope.');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-search-path', olderPath))}))`, 'Memory search includes older saved memory');
    await click(recentTab, 'back to Recent with the same query');
    await wait(`document.querySelector('main').innerText.includes('0 results for "OlderScopeNeedle"') && !document.querySelector('[data-search-path]')`, 'All results do not leak into Recent');
    await search('');
    await openAllMemory('final Memory view');
    await paint();
    const finalMemoryReady = `Boolean(document.querySelector(${JSON.stringify(row('data-material-path', userPath))})) && !document.querySelector('main .animate-spin') && !document.querySelector('main').innerText.includes('Loading your notes')`;
    await wait(finalMemoryReady, 'final Memory content after navigation and loading');
    await paint();
    await wait(finalMemoryReady, 'painted final Memory content, not a loading frame');
    assert.equal(await js(`document.querySelector('aside button[aria-current="page"]')?.getAttribute('aria-label')`), 'Memory');
    for (const [file, bytes] of unchanged) assert.deepEqual(await fs.readFile(path.join(realRoot, file)), bytes, `Inspection must not change source bytes: ${file}`);
    if (process.env.PV_SIMPLE_UI_SCREENSHOT) await fs.writeFile(process.env.PV_SIMPLE_UI_SCREENSHOT, (await window.webContents.capturePage()).toPNG());
    // The daily projection is opt-in through a derived locator file. It must
    // browse all calendar levels, read exact original content, and offer no
    // mutation controls for a synthetic day/chat row.
    const crypto = require('node:crypto');
    const hash = value => crypto.createHash('sha256').update(value).digest('hex');
    const dailySourcePath = 'raw/2026/01/legacy-daily-fixture.md';
    const dailyText = '# Original source\n\nDailyProjectionNeedle — original dialogue.\n';
    await invoke('create', { path: dailySourcePath, content: dailyText });
    const dailyMessageText = 'DailyProjectionNeedle — original dialogue.';
    const dailyGroup = { id: hash('daily-fixture'), date: '2026-11-30', title: 'Readable daily chat', titleBasis: 'saved-export-title', messages: [{ role: 'user', eventId: hash('event'), recordedAt: '2026-11-30T00:00:00Z', dateBasis: 'source-message-time', sourcePath: dailySourcePath, sourceSha256: hash(dailyText), contentStart: dailyText.indexOf(dailyMessageText), contentEnd: dailyText.indexOf(dailyMessageText) + dailyMessageText.length, contentSha256: hash(dailyMessageText) }] };
    dailyGroup.path = `raw/2026/11/30/Readable daily chat (${dailyGroup.id.slice(0,12)}).md`;
    const dailyIndex = { kind: 'daily-conversation-index', schemaVersion: 1, timeZone: 'Australia/Sydney', builtAt: new Date().toISOString(), groups: [dailyGroup], sources: [], gaps: [], counts: {} };
    dailyIndex.contentSha256 = hash(JSON.stringify([dailyIndex.groups,dailyIndex.sources,dailyIndex.gaps,dailyIndex.timeZone]));
    await invoke('create', { path: 'indexes/conversations/index.json', content: JSON.stringify(dailyIndex) });
    await click('aside button[aria-label="Files"]', 'daily Files navigation');
    await wait(`Boolean(document.querySelector('[data-vault-folder="raw"]'))`, 'raw root');
    for (const [folder,next] of [['raw','raw/2026'], ['raw/2026','raw/2026/11'], ['raw/2026/11','raw/2026/11/30']]) {
      await click(row('data-vault-folder', folder), folder);
      await wait(`document.querySelector('main').innerText.includes('Conversations by message date.') && Boolean(document.querySelector(${JSON.stringify(row('data-vault-folder', next))})) && !document.querySelector('main .animate-spin')`, 'daily listing ' + folder);
    }
    await click(row('data-vault-folder','raw/2026/11/30'),'daily day');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', dailyGroup.path))}))`, 'named daily chat');
    await click(row('data-vault-file', dailyGroup.path), 'daily chat');
    await wait(`Boolean(document.querySelector('[data-daily-conversation="2026-11-30"]')) && document.querySelector('main .markdown-content')?.textContent.includes('DailyProjectionNeedle')`, 'source-linked daily conversation');
    assert.equal(await js(`Array.from(document.querySelectorAll('main button')).some(button => ['Edit','Delete','Archive'].includes(button.textContent.trim()))`), false, 'Synthetic chat must not edit or delete its source.');
    await click('[aria-label="Expand preview"]', 'expand daily conversation');
    await wait(`document.querySelector('[role="dialog"][data-expanded] [data-daily-conversation="2026-11-30"]')?.textContent.includes('DailyProjectionNeedle')`, 'daily dialogue remains source-linked in expanded reader');
    assert.equal(await js(`Array.from(document.querySelectorAll('[role="dialog"][data-expanded] button')).some(button => ['Edit','Delete','Archive'].includes(button.textContent.trim()))`), false, 'Expanded synthetic dialogue stays read-only.');
    await click('[aria-label="Collapse preview"]');
    await clickButton('Original files');
    await wait(`!document.querySelector('[data-daily-conversation]') && !document.querySelector('main .animate-spin')`, 'original Files mode');
    assert.equal(await fs.readFile(path.join(realRoot,dailySourcePath),'utf8'),dailyText);
    await clickButton('Daily conversations');
    await wait(`Boolean(document.querySelector(${JSON.stringify(row('data-vault-file', dailyGroup.path))}))`, 'daily mode restored');
    await fs.appendFile(path.join(realRoot,dailySourcePath),'External edit.\n');
    await click(row('data-vault-file',dailyGroup.path));
    await wait(`document.querySelector('main [role="alert"]')?.textContent.includes('changed after indexing')`, 'changed source is reported, not read with stale offsets');
    await openAllMemory('final Memory after daily projection test');
    await wait(finalMemoryReady,'final Memory after daily projection test');
    window.webContents.reload();
    await wait(`document.querySelector('#memory-recent-tab')?.getAttribute('aria-selected') === 'true' && document.querySelector('aside button[aria-current="page"]')?.getAttribute('aria-label') === 'Memory'`, 'relaunch/reload defaults to Memory Recent, even after All');
    await searchLabel('Search recent memories');
    await wait(`document.querySelectorAll('[data-recent-path]').length === 50`, 'recent memories loaded after reload');
    if (process.env.PV_SIMPLE_UI_SCREENSHOT) await fs.writeFile(process.env.PV_SIMPLE_UI_SCREENSHOT, (await window.webContents.capturePage()).toPNG());
    console.log('DESKTOP_DAILY_CONVERSATIONS_OK: year/month/day/chat navigation, original mode, source integrity and read-only derived views.');
    console.log('DESKTOP_SIMPLE_UI_QA_OK: single Memory section with default Recent / All, keyboard range controls and preserved-query scoped search, quiet Recent/All, contextual search labels and scopes including newest50 Recent, Files root/tree/breadcrumbs and global filename/content search, duplicate paths, unchanged source bytes, Unicode memory/editor, cancel/delete/restore with assets, narrow layout, Settings Escape; final view Memory Recent.');
  } finally {
    for (const file of recentScopeFixtures) await fs.unlink(path.join(realRoot, file)).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await js('if (window.__pvSimpleConfirm) { window.confirm = window.__pvSimpleConfirm; delete window.__pvSimpleConfirm; } delete window.__pvSimpleConfirmCalls; true').catch(() => {});
    window.setSize(1200, 850);
    window.webContents.setBackgroundThrottling(backgroundThrottling);
  }
};
