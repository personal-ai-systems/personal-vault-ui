// Only the native menu can change Claude's settings. Never pass the connection
// descriptor contents or any existing client settings to the renderer.
const fs = require('node:fs/promises');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const { randomUUID } = require('node:crypto');
const { assertPrivateConnectionFile, protectConnectionFile } = require('./connection-security.cjs');

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const invalid = 'Claude Desktop settings could not be read safely. Check the configuration file and try again.';
const changed = 'Claude Desktop settings changed during setup. Please try again.';
class SetupError extends Error {}

async function readSettings(file) {
  try {
    const dir = await fs.lstat(path.dirname(file));
    if (!dir.isDirectory() || dir.isSymbolicLink()) throw new SetupError(invalid);
  } catch (error) {
    if (error.code === 'ENOENT') throw new SetupError('Open Claude Desktop once on this computer, then try again.');
    throw error;
  }
  let stat;
  try { stat = await fs.lstat(file); }
  catch (error) {
    if (error.code === 'ENOENT') return { text: null, data: {} };
    throw error;
  }
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 ||
      (process.platform !== 'win32' && stat.uid !== process.getuid())) throw new SetupError(invalid);
  const text = await fs.readFile(file, 'utf8');
  let data;
  try { data = JSON.parse(text); } catch { throw new SetupError(invalid); }
  if (!isObject(data) || (Object.hasOwn(data, 'mcpServers') && !isObject(data.mcpServers))) throw new SetupError(invalid);
  return { text, data };
}

async function saveSettings(file, before, data) {
  const temp = file + '.' + randomUUID() + '.tmp';
  const text = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(temp, '', { flag: 'wx', mode: 0o600 });
  try {
    await protectConnectionFile(temp);
    await fs.writeFile(temp, text);
    if ((await readSettings(file)).text !== before) throw new SetupError(changed);
    if (before === null) {
      // Do not replace a configuration created concurrently on first use.
      await fs.link(temp, file);
      await fs.unlink(temp);
    } else {
      await fs.rename(temp, file);
    }
    if ((await readSettings(file)).text !== text) throw new SetupError(changed);
  } finally {
    await fs.rm(temp, { force: true });
  }
}

function claudeDesktopMenu({ ask, appData, executable, bridge, descriptor, root }) {
  const file = path.join(appData, 'Claude', 'claude_desktop_config.json');
  const entry = { command: executable, args: [bridge, descriptor], env: { ELECTRON_RUN_AS_NODE: '1' } };
  const title = 'Connect Claude Desktop';
  return {
    label: title + '…',
    async click() {
      try {
        const { text, data } = await readSettings(file);
        const servers = data.mcpServers ?? {};
        const existing = Object.hasOwn(servers, 'personal_vault');
        if (existing && !isDeepStrictEqual(servers.personal_vault, entry)) {
          throw new SetupError('Claude Desktop already has a different personal_vault connection. Review it in Claude Desktop before trying again.');
        }
        const choice = await ask({
          type: 'question', title,
          message: existing ? 'Claude Desktop is already configured.' : 'Allow Claude Desktop to use your Vault?',
          detail: existing
            ? 'Keep the current setup or remove just the Personal Vault connection. Disconnecting leaves your files in place.'
            : 'Claude can read and change files in the open Vault. Content it reads can be sent to Anthropic. This connection follows you when you switch Vaults. It does not automatically save chats.\n\nCurrent Vault\n' + root,
          buttons: existing ? ['Keep connection', 'Disconnect'] : ['Connect', 'Cancel'],
          defaultId: existing ? 0 : 1, cancelId: existing ? 0 : 1, noLink: true,
        });
        if (choice.response !== (existing ? 1 : 0)) return;
        if (existing) delete servers.personal_vault;
        else {
          await assertPrivateConnectionFile(descriptor);
          await fs.access(bridge);
          await fs.access(executable);
          data.mcpServers = { ...servers, personal_vault: entry };
        }
        await saveSettings(file, text, data);
        await ask({
          type: 'info', title,
          message: existing ? 'Connection removed from settings' : 'Claude Desktop configured',
          detail: existing
            ? 'Fully quit Claude Desktop and reopen it to finish disconnecting.'
            : 'Keep Personal Vault open. Fully quit and reopen Claude Desktop. In a new chat, ask about a saved decision and check the source. Approve the search and read requests if prompted.',
          buttons: ['OK'],
        });
      } catch (error) {
        await ask({ type: 'error', title, message: 'Could not configure Claude Desktop',
          detail: error instanceof SetupError ? error.message : 'Check access to Claude Desktop settings and reopen Personal Vault before trying again.',
          buttons: ['OK'] });
      }
    },
  };
}
module.exports = { claudeDesktopMenu };
