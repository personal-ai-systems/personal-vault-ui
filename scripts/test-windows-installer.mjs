// Run only on the disposable GitHub Windows runner. This installs/uninstalls the
// current-user NSIS package, then exercises the actual installed application.
import assert from 'node:assert/strict';
import { mkdtemp, readdir, mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
if (process.platform !== 'win32' || process.env.GITHUB_ACTIONS !== 'true' || !process.env.RUNNER_TEMP) throw Error('Installer acceptance requires the disposable GitHub Windows runner.');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));
const root = await mkdtemp(path.join(process.env.RUNNER_TEMP, 'vault-installer-'));
const installed = path.join(root, 'installed');
const outside = path.join(root, 'Existing Vault');
let profileSentinel;
const bytes = Buffer.from('# Keep this existing original — café 📝\r\n');
await mkdir(outside);
await writeFile(path.join(outside, 'original.md'), bytes);
await mkdir(path.join(outside, '.smoke-user-data'));
await writeFile(path.join(outside, '.smoke-user-data/settings.json'), '{"fixture":"preserve"}');
function run(command, args, timeout = 420000, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', windowsHide: true, env: { ...process.env, ...extraEnv } });
    const timer = setTimeout(() => { child.kill(); reject(Error('Installer acceptance timed out.')); }, timeout);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(Error(`${path.basename(command)} exited ${code}`)); });
  });
}
const files = await readdir('dist');
const installers = files.filter(file => file === `Personal-Vault-${pkg.version}-win-x64-setup.exe`);
assert.equal(installers.length, 1);
let hasInstallation = false;
try {
  await run(path.resolve('dist', installers[0]), ['/S', `/D=${installed}`]);
  hasInstallation = true;
  await access(path.join(installed, 'Personal Vault.exe'));
  await access(path.join(installed, 'resources', 'vault', 'node_modules', 'personal-vault', 'lib', 'index.mjs'));
  const reportPath = path.join(root, 'installed-app-report.json');
  await run(process.execPath, ['scripts/test-desktop.mjs', installed], 420000, { PV_DESKTOP_SMOKE_REPORT: reportPath });
  const report = JSON.parse(await readFile(reportPath));
  assert.equal(report.version, pkg.version);
  const relativeProfile = path.relative(report.appData, report.defaultUserData);
  assert.ok(relativeProfile && !relativeProfile.startsWith('..') && !path.isAbsolute(relativeProfile));
  await mkdir(report.defaultUserData, { recursive: true });
  profileSentinel = path.join(report.defaultUserData, path.basename(root) + '-preserve.json');
  await writeFile(profileSentinel, '{"fixture":"retain app profile"}', { flag: 'wx' });
  console.log('WINDOWS_INSTALLED_APP_OK: NSIS payload launched and full rendered/MCP acceptance passed.');
  await run(path.join(installed, 'Uninstall Personal Vault.exe'), ['/S', '_?=' + installed]);
  hasInstallation = false;
  assert.equal(await readFile(profileSentinel, 'utf8'), '{"fixture":"retain app profile"}');
  assert.deepEqual(await readFile(path.join(outside, 'original.md')), bytes);
  assert.equal(await readFile(path.join(outside, '.smoke-user-data/settings.json'), 'utf8'), '{"fixture":"preserve"}');
  console.log('WINDOWS_INSTALLER_OK: per-user silent install, installed executable and uninstall; existing Vault/settings fixture bytes retained.');
} finally {
  if (hasInstallation) await run(path.join(installed, 'Uninstall Personal Vault.exe'), ['/S', '_?=' + installed]).catch(error => console.error(error.message));
  if (profileSentinel) await rm(profileSentinel, { force: true });
  await rm(root, { recursive: true, force: true, maxRetries: 15, retryDelay: 300 });
}
