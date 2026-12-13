const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { desktopTarget, appLayout, commandInvocation } = require('../desktop/platform.cjs');
const { protectConnectionFile, assertPrivateConnectionFile } = require('../desktop/connection-security.cjs');
const { codexCommand, assistantMenu } = require('../desktop/mcp-connection.cjs');

test('builds select native Mac arm64 or Windows x64, and reject unsupported combinations', () => {
  assert.deepEqual(desktopTarget('darwin', 'arm64').builderArgs, ['--mac', '--arm64']);
  assert.deepEqual(desktopTarget('win32', 'x64').builderArgs, ['--win', '--x64']);
  for (const [platform, arch] of [['linux', 'x64'], ['win32', 'arm64'], ['darwin', 'x64']]) assert.throws(() => desktopTarget(platform, arch), /not yet supported/);
});

test('resource/executable locations respect platform layouts and paths with spaces', () => {
  assert.equal(appLayout('/tmp/Test build', 'darwin').resources, '/tmp/Test build/Personal Vault.app/Contents/Resources');
  const win = appLayout('C:\\Test build\\café', 'win32');
  assert.equal(win.resources, 'C:\\Test build\\café\\resources');
  assert.equal(win.executable, 'C:\\Test build\\café\\Personal Vault.exe');
});

test('Windows npm commands use Node, retain literal arguments, and never need a shell', () => {
  const options = { platform: 'win32', execPath: 'C:\\Node tools\\node.exe', npmExecPath: 'C:\\Node tools\\npm-cli.js' };
  const args = ['install', 'C:\\Folder & $(keep)\\a\'b'];
  assert.deepEqual(commandInvocation('npm', args, options), { command: options.execPath, args: [options.npmExecPath, ...args] });
  assert.deepEqual(commandInvocation('npx', ['--no-install', 'electron-builder', '--win'], options).args, [options.npmExecPath, 'exec', '--no', '--', 'electron-builder', '--win']);
  assert.throws(() => commandInvocation('npm', [], { ...options, npmExecPath: '' }), /npm CLI path/);
  assert.deepEqual(commandInvocation('git', ['status'], options), { command: 'git', args: ['status'] });
  assert.equal(commandInvocation('npm', args, { platform: 'darwin' }).command, 'npm');
});

test('Codex registration uses the selected shell quoting and never embeds a token', () => {
  const command = codexCommand("C:\\O'Brien & Co\\Personal Vault.exe", 'C:\\app.asar\\bridge.cjs', 'C:\\Private data\\connection.json', 'win32');
  assert.ok(command.includes("'C:\\O''Brien & Co\\Personal Vault.exe'"));
  assert.ok(command.includes('--env ELECTRON_RUN_AS_NODE=1 --'));
  assert.ok(codexCommand("/O'Brien/app", '/bridge', '/connection', 'darwin').includes("'\\''"));
});

test('connection credentials reject broader access using real OS permissions', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "vault-private ' & café-"));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
  const file = path.join(root, 'connection.json');
  await fs.writeFile(file, '{"fixture":true}');
  await protectConnectionFile(file);
  await assertPrivateConnectionFile(file);
  if (process.platform === 'win32') {
    // MCP clients deliberately inherit fewer environment variables than a shell.
    const { getDefaultEnvironment } = await import('@modelcontextprotocol/sdk/client/stdio.js');
    const script = `require(${JSON.stringify(require.resolve('../desktop/connection-security.cjs'))}).assertPrivateConnectionFile(process.argv[1]).catch(error=>{console.error(error.message);process.exitCode=1})`;
    execFileSync(process.execPath, ['-e', script, file], { env: getDefaultEnvironment(), timeout: 20000, windowsHide: true });
  }
  if (process.platform === 'win32') {
    const script = `$p=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${Buffer.from(file).toString('base64')}')); $acl=Get-Acl -LiteralPath $p; $sid=New-Object Security.Principal.SecurityIdentifier('S-1-1-0'); $rule=New-Object Security.AccessControl.FileSystemAccessRule($sid,[Security.AccessControl.FileSystemRights]::Read,[Security.AccessControl.AccessControlType]::Allow); $acl.AddAccessRule($rule); Set-Acl -LiteralPath $p -AclObject $acl;`;
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true });
  } else await fs.chmod(file, 0o644);
  await assert.rejects(assertPrivateConnectionFile(file), /private/);
  await protectConnectionFile(file);
  await assertPrivateConnectionFile(file);
  assert.equal(await fs.readFile(file, 'utf8'), '{"fixture":true}');
  await assert.rejects(assertPrivateConnectionFile(root), /regular file/);
});

test('after-pack copies the required runtime dependencies into the native resource directory', { skip: !['darwin', 'win32'].includes(process.platform) }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vault-pack-layout-'));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
  for (const [runtime, file] of [['web', 'next/package.json'], ['vault', '@modelcontextprotocol/sdk/package.json']]) {
    const target = path.join(root, '.desktop-stage', runtime, 'node_modules', file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, '{"fixture":true}');
  }
  const old = process.env.CSC_IDENTITY_AUTO_DISCOVERY;
  process.env.CSC_IDENTITY_AUTO_DISCOVERY = 'true'; // This fixture tests layout, not signing.
  try { await require('../desktop/after-pack.cjs')({ appOutDir: path.join(root, 'out'), electronPlatformName: process.platform, packager: { projectDir: root } }); }
  finally { if (old === undefined) delete process.env.CSC_IDENTITY_AUTO_DISCOVERY; else process.env.CSC_IDENTITY_AUTO_DISCOVERY = old; }
  const resources = appLayout(path.join(root, 'out'), process.platform).resources;
  assert.equal(await fs.readFile(path.join(resources, 'web/node_modules/next/package.json'), 'utf8'), '{"fixture":true}');
  assert.equal(await fs.readFile(path.join(resources, 'vault/node_modules/@modelcontextprotocol/sdk/package.json'), 'utf8'), '{"fixture":true}');
});

test('Windows installer is per-user, does not auto-launch, and retains application data', async () => {
  const pkg = JSON.parse(await fs.readFile(path.join(__dirname, '../package.json')));
  assert.deepEqual(pkg.build.win.target, [{ target: 'nsis', arch: ['x64'] }, { target: 'zip', arch: ['x64'] }]);
  assert.equal(pkg.build.nsis.perMachine, false);
  assert.equal(pkg.build.nsis.allowElevation, false);
  assert.equal(pkg.build.nsis.deleteAppDataOnUninstall, false);
  assert.equal(pkg.build.nsis.runAfterFinish, false);
});

function setupMenuFixture(responses, readPrompt) {
  const dialogs = [];
  const copies = [];
  const menu = assistantMenu({
    ask: async options => {
      dialogs.push(options);
      return { response: responses.shift() };
    },
    readPrompt,
    copy: text => copies.push(text),
    manualCommand: () => 'codex mcp add personal_vault -- LOCAL_PATHS',
  });
  return { menu, dialogs, copies };
}

test('Connect AI Assistant copies only the shared setup instructions for either client', async () => {
  const guide = await fs.readFile(path.join(__dirname, '../docs/guide/README.md'), 'utf8');
  const prompt = guide.split('## Connect your assistant')[1].split('```text')[1].split('```')[0].trim();
  const { menu, dialogs, copies } = setupMenuFixture([0], async () => prompt);
  assert.equal(menu.label, 'Connect AI Assistant…');
  await menu.click();
  assert.equal(dialogs.length, 1);
  const dialog = dialogs[0];
  assert.equal(dialog.buttons[dialog.defaultId], 'Copy setup prompt');
  assert.equal(dialog.buttons[dialog.cancelId], 'Cancel');
  assert.match(dialog.message, /Codex or Claude Code/);
  assert.doesNotMatch(dialog.detail, /Terminal|PowerShell|MCP/);
  assert.deepEqual(copies, [prompt]);
  assert.match(prompt, /codex mcp add personal_vault/);
  assert.match(prompt, /claude mcp add --scope local/);
  assert.match(prompt, /vault_files_list with recursive=false and limit=1/);
  assert.doesNotMatch(prompt, /LOCAL_PATHS|Bearer |\/Users\/|[A-Z]:\\Users\\/i);
});

test('Cancel and Advanced never load the prompt, and only explicit manual copy writes the command', async () => {
  for (const responses of [[1], [2, 1], [2, 0]]) {
    const { menu, dialogs, copies } = setupMenuFixture([...responses], () => assert.fail('Unexpected prompt read'));
    await menu.click();
    assert.equal(dialogs.length, responses.length);
    assert.equal(dialogs[0].buttons[2], 'Advanced…');
    assert.deepEqual(copies, responses[1] === 0 ? ['codex mcp add personal_vault -- LOCAL_PATHS'] : []);
  }
});

test('A missing or empty offline prompt reports an error without copying paths or falling back to a command', async () => {
  for (const readPrompt of [async () => '   ', async () => { throw Error('private-path'); }]) {
    const { menu, dialogs, copies } = setupMenuFixture([0], readPrompt);
    await menu.click();
    assert.equal(dialogs[1].type, 'error');
    assert.doesNotMatch(JSON.stringify(dialogs), /private-path/);
    assert.deepEqual(copies, []);
  }
});
