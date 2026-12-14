const { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, shell } = require('electron');
const { fork } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const net = require('node:net');
const { pathToFileURL } = require('node:url');
const { randomBytes } = require('node:crypto');
const { publishConnection, removeConnection, codexCommand, assistantMenu } = require('./mcp-connection.cjs');
const { claudeDesktopMenu } = require('./claude-desktop.cjs');
const { resolveRevealTarget } = require('./reveal-location.cjs');
const { assertPrivateConnectionFile } = require('./connection-security.cjs');
let window, children = [], quitting = false, vaultRoot;
const smokeRevealRequests = [];
let connectionFile;
const smokeDefaultUserData = process.env.PV_DESKTOP_SMOKE_ROOT ? app.getPath('userData') : null;
const token = randomBytes(32).toString('hex');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
// The Vault is installed as a real npm dependency, pinned by
// desktop/vault-dependency.json. Nothing here points at a hand-copied file any
// more, so the server and the app cannot drift apart without the build failing.
const vaultPackageDir = (resources) => path.join(resources, 'vault', 'node_modules', 'personal-vault');
async function port() {
  const server = net.createServer();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const value = server.address().port;
  await new Promise(resolve=>server.close(resolve));
  return value;
}
async function ready(url, headers = {}) {
  for (let i=0;i<300;i++) {
    try { const r=await fetch(url,{headers,signal:AbortSignal.timeout(1000)});if(r.ok)return; } catch {}
    await new Promise(r=>setTimeout(r,100));
  }
  throw Error('The local service did not start.');
}
function start(script, env, onMessage) {
  const child = fork(script,[],{execPath:process.execPath,cwd:path.dirname(script),env:{...process.env,...env,ELECTRON_RUN_AS_NODE:'1'},stdio:['ignore','pipe','pipe','ipc']});
  // Do not record user file contents or paths in a persistent log.
  child.stderr.on('data',data=>console.error(String(data)));
  child.on('error',error=>{if(!quitting)dialog.showErrorBox('Personal Vault',error.message);});
  child.on('exit',code=>{if(!quitting){console.error('Service exited',code);if(!process.env.PV_DESKTOP_SMOKE_ROOT)dialog.showErrorBox('Personal Vault','A local service stopped unexpectedly. Please restart the app.');app.quit();}});
  if(onMessage)child.on('message',message=>{Promise.resolve(onMessage(message)).catch(error=>console.error(error));});
  children.push(child);
}

// Next.js writes a small route cache while it serves the UI. A packaged macOS
// app is sealed, so even a harmless cache file inside Personal Vault.app makes
// macOS treat the bundle as modified after its first launch. Run the web UI
// from an app-managed working copy instead; the installed app stays untouched.
async function writableWebRuntime(resources) {
  const bundledWeb = path.join(resources, 'web');
  if (!app.isPackaged) return bundledWeb;
  let buildKey = app.getVersion();
  try {
    const buildInfo = JSON.parse(await fs.readFile(path.join(resources, 'build-info.json'), 'utf8'));
    if (buildInfo.builtAt) buildKey += `-${buildInfo.builtAt}`;
  } catch {}
  buildKey = buildKey.replace(/[^a-zA-Z0-9._-]/g, '-');
  const runtimeParent = path.join(app.getPath('userData'), 'runtime');
  const runtimeRoot = path.join(runtimeParent, buildKey);
  const runtimeWeb = path.join(runtimeRoot, 'web');
  try { await fs.access(path.join(runtimeWeb, 'server.js')); return runtimeWeb; } catch {}
  await fs.mkdir(runtimeParent, { recursive: true });
  const temporaryRoot = path.join(runtimeParent, `.install-${buildKey}-${process.pid}-${randomBytes(4).toString('hex')}`);
  try {
    await fs.cp(bundledWeb, path.join(temporaryRoot, 'web'), { recursive: true });
    await fs.rm(runtimeRoot, { recursive: true, force: true });
    await fs.rename(temporaryRoot, runtimeRoot);
  } finally {
    await fs.rm(temporaryRoot, { recursive: true, force: true });
  }
  return runtimeWeb;
}

// The About panel is the only place the running version is shown. Ordinary
// settings stay user-focused, so version and build date live here instead.
// The MCP endpoint is likewise not user-facing: the connection still runs, the
// address is simply not something a person needs to read in Settings.
async function configureAboutPanel() {
  let builtAt = '';
  try {
    const buildInfo = JSON.parse(await fs.readFile(path.join(process.resourcesPath, 'build-info.json'), 'utf8'));
    if (buildInfo.builtAt) builtAt = String(buildInfo.builtAt);
  } catch {}
  app.setAboutPanelOptions({
    applicationName: 'Personal Vault',
    applicationVersion: app.getVersion(),
    version: builtAt ? `Built ${builtAt.slice(0, 10)}` : '',
    copyright: 'Your memory stays in your own folder.',
  });
}

// ------------------------------------------------------------------ onboarding
// The first run explains the product before it asks for anything: no folder is
// created, moved or imported until the user confirms one. These screens use
// only the Electron modules imported above, so the renderer keeps its sandbox,
// the web server keeps its token, and no preload or extra dependency is added.
function ask(options) {
  return window ? dialog.showMessageBox(window, options) : dialog.showMessageBox(options);
}
function pickFolder(options) {
  return window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options);
}
const staysPut = 'Your files stay where they are. Nothing is moved or imported.';
async function openExistingVault() {
  const selected = await pickFolder({ title: 'Open an existing folder', message: staysPut, buttonLabel: 'Open', properties: ['openDirectory', 'createDirectory'] });
  return selected.canceled || !selected.filePaths[0] ? null : selected.filePaths[0];
}
async function createNewVault() {
  let target = path.join(app.getPath('documents'), 'Personal Vault');
  for (;;) {
    const choice = await ask({
      type: 'info', title: 'Create a new Vault',
      message: 'Create your Vault in this folder?',
      detail: `${target}\n\nThe folder is created only if it is not there yet, and everything stays inside it.`,
      buttons: ['Create Vault Here', 'Choose location…', 'Back'], defaultId: 0, cancelId: 2, noLink: true,
    });
    if (choice.response === 2) return null;
    if (choice.response === 1) {
      const selected = await pickFolder({ title: 'Choose where to create your Vault', message: staysPut, buttonLabel: 'Choose', defaultPath: app.getPath('documents'), properties: ['openDirectory', 'createDirectory'] });
      if (!selected.canceled && selected.filePaths[0]) target = selected.filePaths[0];
      continue; // Show the confirmed path again before anything is created.
    }
    try { await fs.mkdir(target, { recursive: true }); await fs.access(target); return target; }
    catch (error) { dialog.showErrorBox('That folder could not be used', error.message); }
  }
}
async function firstRunVault() {
  for (;;) {
    const choice = await ask({
      type: 'info', title: 'Personal Vault',
      message: 'Your memory, in files you own.',
      detail: 'Open them here, in your file manager, or in any text editor.',
      buttons: ['Create a new Vault', 'Open an existing folder', 'Quit'], defaultId: 0, cancelId: 2, noLink: true,
    });
    if (choice.response === 2) return null;
    const root = choice.response === 0 ? await createNewVault() : await openExistingVault();
    if (root) return root;
  }
}
async function chooseAnotherVault() {
  for (;;) {
    const choice = await ask({
      type: 'question', title: 'Personal Vault',
      message: 'Open another Vault?',
      detail: 'Your current Vault stays open if you cancel. Your files are never moved between folders.',
      buttons: ['Open an existing folder', 'Create a new Vault', 'Cancel'], defaultId: 0, cancelId: 2, noLink: true,
    });
    if (choice.response === 2) return null;
    const root = choice.response === 0 ? await openExistingVault() : await createNewVault();
    if (root) return root;
  }
}
const validTheme = value => ['system', 'light', 'dark'].includes(value);
let preferences = {};
let pendingSettings = Promise.resolve();
function saveSettings(change) {
  // A folder switch and an appearance change can overlap. Keep both preferences.
  const write = pendingSettings.then(async () => {
    const next = { ...preferences, ...change };
    const file = settingsFile();
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file + '.tmp', JSON.stringify(next, null, 2), { mode: 0o600 });
    await fs.rename(file + '.tmp', file);
    preferences = next;
  });
  pendingSettings = write.catch(() => {});
  return write;
}

ipcMain.handle('vault:theme', async (event, value) => {
  if (!window || event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame) {
    throw Error('Invalid theme request.');
  }
  if (value !== undefined) {
    if (!validTheme(value)) throw Error('Invalid theme.');
    await saveSettings({ theme: value });
    nativeTheme.themeSource = value;
  }
  return nativeTheme.themeSource;
});
// Cancelling this leaves settings.json untouched, so the open Vault survives.
async function switchVault() {
  const chosen = await chooseAnotherVault();
  if (!chosen) return;
  let resolved;
  try { resolved = await fs.realpath(chosen); } catch { return; }
  if (resolved === vaultRoot) return;
  await saveSettings({ vaultRoot: resolved });
  app.relaunch();
  app.quit();
}
// File requests reveal the actual selected item in its containing folder. Root
// actions still open the selected Vault; no outside/symlink target is accepted.
async function revealVault(relativePath = '') {
  if (!vaultRoot) return;
  try {
    const target = await resolveRevealTarget(vaultRoot, relativePath);
    if (process.env.PV_DESKTOP_SMOKE_ROOT) { smokeRevealRequests.push({ relativePath, target }); return; }
    if (relativePath) shell.showItemInFolder(target);
    else {
      const error = await shell.openPath(target);
      if (error) throw new Error('The Vault folder could not be opened.');
    }
  } catch (error) { dialog.showErrorBox('Could not open folder', error.message); }
}

function runOpenAIImporter(script, inputPath, root) {
  return new Promise((resolve, reject) => {
    const child = fork(script, [inputPath, '--vault', root, '--json'], {
      execPath: process.execPath,
      cwd: path.dirname(path.dirname(script)),
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    });
    let output = '', errors = '';
    child.stdout.on('data', (data) => { output += String(data); });
    child.stderr.on('data', (data) => { errors += String(data); });
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code !== 0) { reject(new Error(errors.trim() || `Import stopped with code ${code}.`)); return; }
      try { resolve(JSON.parse(output.trim())); }
      catch { reject(new Error('The importer returned an unreadable result.')); }
    });
    children.push(child);
  });
}

async function importOpenAI() {
  if (!window || !vaultRoot) return { ok: false, error: 'No Vault is open.' };
  const selected = await dialog.showOpenDialog(window, {
    title: 'Import OpenAI data',
    message: 'Choose the ZIP downloaded from OpenAI, or its conversations.json file.',
    buttonLabel: 'Import conversations',
    defaultPath: app.getPath('downloads'),
    properties: ['openFile'],
    filters: [
      { name: 'OpenAI export', extensions: ['zip', 'json'] },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  if (selected.canceled || !selected.filePaths[0]) return { ok: false, canceled: true };
  try {
    const resources = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..', '.desktop-stage');
    const result = await runOpenAIImporter(path.join(vaultPackageDir(resources), 'scripts', 'import-openai-export.mjs'), selected.filePaths[0], vaultRoot);
    await ask({
      type: 'info',
      title: 'OpenAI import complete',
      message: result.imported === 1 ? 'Imported 1 conversation.' : `Imported ${result.imported} conversations.`,
      detail: result.skipped
        ? `${result.skipped} conversation${result.skipped === 1 ? ' was' : 's were'} already in this Vault and skipped. Your conversations are readable Markdown files inside raw/year/month.`
        : 'Your conversations are now readable Markdown files inside raw/year/month.',
      buttons: ['Done'],
      defaultId: 0,
      noLink: true,
    });
    return { ok: true, ...result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    dialog.showErrorBox('OpenAI import failed', message);
    return { ok: false, error: message };
  }
}

ipcMain.handle('vault:import-openai', (event) => {
  if (!window || event.sender !== window.webContents) return { ok: false, error: 'Import request was refused.' };
  return importOpenAI();
});
// The bundled web server asks through its authenticated POST endpoint. Relative
// reveal targets are checked in this process against the selected Vault.
async function onWebServerMessage(message) {
  if (!message || typeof message !== 'object') return;
  if (message.type === 'vault:reveal') { await revealVault(message.path); return; }
  if (message.type === 'vault:choose') { await switchVault(); return; }
}

async function boot() {
  let root;
  try {
    const saved = JSON.parse(await fs.readFile(settingsFile(), 'utf8'));
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) preferences = saved;
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
  }
  nativeTheme.themeSource = validTheme(preferences.theme) ? preferences.theme : 'system';
  if (process.env.PV_DESKTOP_SMOKE_ROOT) root=process.env.PV_DESKTOP_SMOKE_ROOT;
  else {
    try { root=preferences.vaultRoot;await fs.access(root); } catch {root=null;}
    if (!root) {
      root=await firstRunVault();
      if(!root){app.quit();return;}
      await saveSettings({ vaultRoot: root });
    }
  }
  root=await fs.realpath(root);
  vaultRoot=root;
  const resources=app.isPackaged ? process.resourcesPath : path.join(__dirname,'..','.desktop-stage');
  const webRuntime=await writableWebRuntime(resources);
  const backendPort=await port(),uiPort=await port();
  const backendURL=`http://127.0.0.1:${backendPort}`;
  const uiURL=`http://127.0.0.1:${uiPort}`;
  start(path.join(vaultPackageDir(resources),'mcp','personal-vault-server.mjs'),{PERSONAL_VAULT_ROOT:root,MCP_HOST:'127.0.0.1',MCP_PORT:String(backendPort),PERSONAL_VAULT_TOKEN:token,MCP_SERVICE_TOKENS:token,MCP_GOOGLE_AUTH:'false',MCP_TRUST_LOCALHOST:'false',MCP_AUTH_CHALLENGE_MODE:'http-401',MCP_CONTEXT_FILE:''});
  await ready(backendURL+'/status',{Authorization:`Bearer ${token}`});
  connectionFile = await publishConnection(app.getPath('userData'), { url: backendURL+'/mcp', token, root, pid: process.pid });
  start(path.join(webRuntime,'server.js'),{NODE_ENV:'production',HOSTNAME:'127.0.0.1',PORT:String(uiPort),PERSONAL_VAULT_ROOT:root,PERSONAL_VAULT_MCP_URL:backendURL+'/mcp',PERSONAL_VAULT_APP_VERSION:app.getVersion(),PERSONAL_VAULT_TOKEN:token,PERSONAL_VAULT_UI_TOKEN:token,NEXT_TELEMETRY_DISABLED:'1'},onWebServerMessage);
  await ready(uiURL+'/api/files',{'x-vault-desktop-token':token});
  window=new BrowserWindow({width:1200,height:850,show:!process.env.PV_DESKTOP_SMOKE_ROOT || process.env.PV_DESKTOP_SMOKE_SHOW === '1',webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
  window.webContents.session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
  window.webContents.session.webRequest.onBeforeSendHeaders({urls:[uiURL+'/*']},(details,callback)=>callback({requestHeaders:{...details.requestHeaders,'x-vault-desktop-token':token}}));
  const openWebLink = (url) => {
    try { if (['https:', 'http:'].includes(new URL(url).protocol)) void shell.openExternal(url); } catch {}
  };
  window.webContents.setWindowOpenHandler(({url})=>{openWebLink(url);return {action:'deny'};});
  window.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==uiURL){event.preventDefault();openWebLink(url);}});
  await configureAboutPanel();
  const smoke = Boolean(process.env.PV_DESKTOP_SMOKE_ROOT);
  const claudeData = smoke ? app.getPath('userData') : app.getPath('appData');
  const claudeMenu = claudeDesktopMenu({
    ask: smoke ? async () => ({ response: 0 }) : ask,
    appData: claudeData, root, executable: process.execPath,
    bridge: path.join(__dirname, 'codex-mcp-bridge.cjs'), descriptor: connectionFile,
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{label:'Personal Vault',submenu:[{role:'about'},{type:'separator'},{label:'Open another Vault…',click:()=>{switchVault().catch(error=>console.error(error));}},{label:process.platform === 'win32' ? 'Show Vault in File Explorer' : 'Show Vault in Finder',click:()=>{revealVault().catch(error=>console.error(error));}},assistantMenu({
    ask, connectClaude: claudeMenu.click,
    readPrompt: () => fs.readFile(path.join(resources, 'assistant-setup.txt'), 'utf8'),
    copy: text => require('electron').clipboard.writeText(text),
    manualCommand: () => codexCommand(process.execPath, path.join(__dirname, 'codex-mcp-bridge.cjs'), connectionFile),
  }),claudeMenu,{type:'separator'},{role:'quit'}]},{role:'editMenu'},{role:'viewMenu'}]));
  await window.loadURL(uiURL);
  if(process.env.PV_DESKTOP_SMOKE_ROOT){
    const assert=require('node:assert/strict');
    for(let attempt=0;attempt<100;attempt++){
      const ready=await window.webContents.executeJavaScript(`Boolean(document.querySelector('[data-onboarding-import]')) || Array.from(document.querySelectorAll('button')).some(button=>button.textContent.includes('1. Import OpenAI data'))`);
      if(ready)break;
      await new Promise(resolve=>setTimeout(resolve,50));
    }
    const importFirst=await window.webContents.executeJavaScript(`Boolean(document.querySelector('[data-onboarding-import]')) || Array.from(document.querySelectorAll('button')).some(button=>button.textContent.includes('1. Import OpenAI data'))`);
    assert.equal(importFirst,true,'The empty Vault did not offer conversation import.');
    const preloadImport=await window.webContents.executeJavaScript(`typeof window.personalVault?.importOpenAI`);
    assert.equal(preloadImport,'function','The packaged renderer cannot reach the native OpenAI importer.');
    if(process.env.PV_DESKTOP_SMOKE_ONBOARDING_SCREENSHOT){
      const onboardingScreenshot=await window.webContents.capturePage();
      await fs.writeFile(process.env.PV_DESKTOP_SMOKE_ONBOARDING_SCREENSHOT,onboardingScreenshot.toPNG());
    }
    const smokeExport=path.join(app.getPath('temp'),`personal-vault-openai-smoke-${process.pid}.json`);
    try {
      const timestamp=Date.UTC(2026,9,25,0,0,0)/1000;
      await fs.writeFile(smokeExport,JSON.stringify([{id:'desktop-smoke-openai',title:'Packaged import',create_time:timestamp,current_node:'answer',mapping:{question:{id:'question',parent:null,message:{author:{role:'user'},create_time:timestamp,content:{parts:['Keep this readable.']}}},answer:{id:'answer',parent:'question',message:{author:{role:'assistant'},create_time:timestamp+1,content:{parts:['Saved as Markdown.']}}}}}]));
      const resources=app.isPackaged ? process.resourcesPath : path.join(__dirname,'..','.desktop-stage');
      const importer=await import(pathToFileURL(path.join(vaultPackageDir(resources),'scripts','import-openai-export.mjs')).href);
      const imported=await importer.importOpenAIExport({inputPath:smokeExport,vaultRoot:root});
      assert.equal(imported.imported,1);
      assert.match(await fs.readFile(path.join(root,imported.files[0]),'utf8'),/## Assistant\n\nSaved as Markdown\./);
    } finally { await fs.rm(smokeExport,{force:true}); }
    assert.equal((await fetch(uiURL+'/api/files')).status,401);
    // Readiness metadata is intentionally public on loopback; Vault operations
    // remain protected by the bearer token on the MCP endpoint.
    const backendStatus=await fetch(backendURL+'/status');
    assert.equal(backendStatus.status,200);
    const backendStatusBody=await backendStatus.json();
    assert.equal(backendStatusBody.status,'ok');
    assert.equal(backendStatusBody.server,'personal-vault');
    assert.equal((await fetch(backendURL+'/mcp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}})})).status,401);
    await assertPrivateConnectionFile(connectionFile);
    const connectionMenu = Menu.getApplicationMenu().items[0].submenu.items.find(item=>item.label==='Connect AI Assistant…');
    assert.ok(connectionMenu, 'The Connect AI Assistant menu is absent.');
    const prompt = await fs.readFile(path.join(resources, 'assistant-setup.txt'), 'utf8');
    assert.ok(prompt.includes('codex mcp add personal_vault') && prompt.includes('claude mcp add --scope local'));
    assert.ok(prompt.includes('vault_files_list') && !prompt.includes(token) && !prompt.includes(root));
    console.log('DESKTOP_ASSISTANT_SETUP_OK: native menu and offline setup prompt');
    const desktopMenu = Menu.getApplicationMenu().items[0].submenu.items.find(item => item.label === 'Connect Claude Desktop…');
    assert.ok(desktopMenu, 'The Claude Desktop menu is absent.');
    assert.equal(claudeData, path.join(process.env.PV_DESKTOP_SMOKE_ROOT, '.smoke-user-data'));
    const claudeDir = path.join(claudeData, 'Claude');
    await fs.mkdir(claudeDir, { recursive: true });
    await claudeMenu.click();
    const config = await fs.readFile(path.join(claudeDir, 'claude_desktop_config.json'), 'utf8');
    assert.ok(!config.includes(token));
    const registration = JSON.parse(config).mcpServers.personal_vault;
    const packagePaths = { paths: [path.join(resources, 'vault')] };
    const { Client } = require(require.resolve('@modelcontextprotocol/sdk/client/index.js', packagePaths));
    const { StdioClientTransport } = require(require.resolve('@modelcontextprotocol/sdk/client/stdio.js', packagePaths));
    const bridgeClient = new Client({ name:'packaged-codex-bridge-test',version:'1.0.0' });
    try {
      await bridgeClient.connect(new StdioClientTransport({...registration,env:{...process.env,...registration.env},stderr:'pipe'}));
      const bridgeTools = await bridgeClient.listTools();
      assert.ok(bridgeTools.tools.some(tool=>tool.name==='capture_note'));
      const check = await bridgeClient.callTool({ name: 'vault_files_list', arguments: { recursive: false, limit: 1 } });
      assert.ok(!check.isError && Array.isArray(check.structuredContent?.items) && check.structuredContent.items.length <= 1);
      console.log('DESKTOP_CLAUDE_CONFIG_OK: generated registration launched the packaged bridge and listed the fixture');
      const bridgeSaved = await bridgeClient.callTool({name:'capture_note',arguments:{title:'Packaged MCP connection',input:'MCP-bridge-7429'}});
      assert.ok(bridgeSaved.structuredContent?.path);
      const bridgeRead = await bridgeClient.callTool({name:'vault_files_read',arguments:{path:bridgeSaved.structuredContent.path}});
      assert.match(bridgeRead.structuredContent.content,/MCP-bridge-7429/);
      console.log('DESKTOP_CODEX_BRIDGE_OK: bundled runtime, tools, capture/read round trip and protected backend');
    } finally { await bridgeClient.close(); }
    assert.equal((await fetch(uiURL+'/api/today',{headers:{'x-vault-desktop-token':token}})).status,404);
    assert.equal((await fetch(uiURL+'/api/vault-info')).status,401);
    const info=await fetch(uiURL+'/api/vault-info',{headers:{'x-vault-desktop-token':token}}).then(r=>r.json());
    assert.equal(info.root,root);
    assert.equal(info.name,path.basename(root));
    const invoke=async(operation,args)=>{
      const r=await fetch(uiURL+'/api/vault',{method:'POST',headers:{'Content-Type':'application/json','x-vault-desktop-token':token},body:JSON.stringify({operation,args})});
      const data=await r.json();assert.equal(r.ok,true,JSON.stringify(data));return data;
    };
    const file='raw/desktop-smoke.md';
    await invoke('create',{path:file,content:'# Desktop smoke'});
    await invoke('update',{path:file,content:'# Edited desktop smoke'});
    await invoke('attach',{markdownPath:file,name:'sample.txt',dataBase64:Buffer.from('sample').toString('base64')});
    const archived=await invoke('archive',{path:file});
    await invoke('restore',{path:archived.to});
    assert.equal(await fs.readFile(path.join(root,file),'utf8'),'# Edited desktop smoke');
    assert.equal(await fs.readFile(path.join(root,'raw/desktop-smoke.assets/sample.txt'),'utf8'),'sample');
    const search=await fetch(uiURL+'/api/search?q=Edited',{headers:{'x-vault-desktop-token':token}}).then(r=>r.json());
    assert.equal(search.results[0].relativePath,file);
    const title=await window.webContents.executeJavaScript('document.title');
    assert.equal(title,'Personal Vault');
    const newNoteButton=await window.webContents.executeJavaScript(`Boolean(document.querySelector('button[title="Add to memory"]'))`);
    assert.equal(newNoteButton,true);
    await window.webContents.executeJavaScript(`document.querySelector('button[title="Add to memory"]').click()`);
    await new Promise(resolve=>setTimeout(resolve,100));
    const newNoteDialog=await window.webContents.executeJavaScript(`(() => {
      const dialog=document.querySelector('[role="dialog"][aria-label="Add to memory"]');
      return dialog ? {width:Math.round(dialog.getBoundingClientRect().width),text:dialog.textContent} : null;
    })()`);
    assert.ok(newNoteDialog,'The Add to memory dialog did not open.');
    assert.ok(newNoteDialog.width>=500,`The Add to memory dialog collapsed to ${newNoteDialog.width}px.`);
    assert.match(newNoteDialog.text,/Saved in .* plain Markdown file/s);
    if(process.env.PV_DESKTOP_SMOKE_SCREENSHOT){
      const screenshot=await window.webContents.capturePage();
      await fs.writeFile(process.env.PV_DESKTOP_SMOKE_SCREENSHOT,screenshot.toPNG());
    }
    await require('./qa-smoke.cjs')(window, { root, invoke, uiURL, backendURL, token, resources, smokeRevealRequests });
    console.log('DESKTOP_OPENAI_IMPORT_OK: first onboarding action and native bridge are available');
    console.log(`DESKTOP_NEW_NOTE_OK: dialog width ${newNoteDialog.width}px`);
    if (process.env.PV_DESKTOP_SMOKE_REPORT) await fs.writeFile(process.env.PV_DESKTOP_SMOKE_REPORT, JSON.stringify({ version: app.getVersion(), defaultUserData: smokeDefaultUserData, appData: app.getPath('appData') }));
    console.log('DESKTOP_SMOKE_OK: packaged window, visible Add to memory dialog, UI -> MCP -> files, create/update/attach/search/archive/restore, auth, vault info');app.quit();
  }
}
if(process.env.PV_DESKTOP_SMOKE_ROOT) app.setPath('userData',path.join(process.env.PV_DESKTOP_SMOKE_ROOT,'.smoke-user-data'));
if(!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance',()=>{if(window){window.restore();window.focus();}});
  app.whenReady().then(() => { if (process.platform === 'win32') app.setAppUserModelId('org.personalaisystems.vault'); return boot(); }).catch(error=>{console.error(error);if(!process.env.PV_DESKTOP_SMOKE_ROOT)dialog.showErrorBox('Personal Vault could not start',error.message);app.quit();});
}
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>{quitting=true;removeConnection(connectionFile);for(const child of children)child.kill('SIGTERM');});
