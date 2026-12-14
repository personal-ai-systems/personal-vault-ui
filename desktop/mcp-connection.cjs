const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { protectConnectionFile } = require('./connection-security.cjs');

async function publishConnection(directory, connection) {
  await fsp.mkdir(directory, { recursive: true });
  const target = path.join(directory, 'mcp-connection.json');
  const temporary = `${target}.${process.pid}.tmp`;
  await fsp.writeFile(temporary, '', { mode: 0o600, flag: 'wx' });
  try {
    await protectConnectionFile(temporary);
    // Windows ignores POSIX mode bits: protect the empty file before adding a token.
    await fsp.writeFile(temporary, JSON.stringify({ version: 1, ...connection }));
    await fsp.rename(temporary, target);
  } catch (error) { await fsp.rm(temporary, { force: true }); throw error; }
  return target;
}

function removeConnection(target, pid = process.pid) {
  if (!target) return;
  try {
    if (JSON.parse(fs.readFileSync(target, 'utf8')).pid === pid) fs.unlinkSync(target);
  } catch {}
}

function codexCommand(executable, bridge, descriptor, platform = process.platform) {
  const posixQuote = (value) => `'${value.replaceAll("'", "'\\''")}'`;
  const quote = platform === 'win32' ? value => `'${value.replaceAll("'", "''")}'` : posixQuote;
  return `codex mcp add personal_vault --env ELECTRON_RUN_AS_NODE=1 -- ${[executable, bridge, descriptor].map(quote).join(' ')}`;
}

function assistantMenu({ ask, readPrompt, copy, manualCommand, connectClaude }) {
  return {
    label: 'Connect AI Assistant…',
    async click() {
      const { response } = await ask({
        type: 'info',
        title: 'Connect AI Assistant',
        message: 'Connect an AI assistant',
        detail: 'Choose Connect Claude Desktop for automatic setup, or copy the setup prompt into Codex or Claude Code. Keep Personal Vault open.\n\nThe connection can read and change files in the open Vault. The setup check is read-only. Automatic chat saving is separate.',
        buttons: ['Copy setup prompt', 'Cancel', 'Advanced…', 'Connect Claude Desktop'],
        defaultId: 0, cancelId: 1, noLink: true,
      });
      if (response === 0) {
        try {
          const prompt = (await readPrompt()).trim();
          if (!prompt) throw Error('Empty setup prompt');
          copy(prompt);
        } catch {
          await ask({
            type: 'error', message: 'Could not copy the setup prompt.',
            detail: 'Try again or use the setup prompt in the Personal Vault user guide.',
            buttons: ['OK'],
          });
        }
      } else if (response === 3) {
        await connectClaude();
      } else if (response === 2) {
        const command = manualCommand();
        const choice = await ask({
          type: 'info', title: 'Connect AI Assistant', message: 'Manual Codex setup',
          detail: `Run this command in ${process.platform === 'win32' ? 'PowerShell' : 'Terminal'}, then start a new Codex conversation. Keep Personal Vault open.\n\n${command}`,
          buttons: ['Copy command', 'Cancel'], defaultId: 0, cancelId: 1, noLink: true,
        });
        if (choice.response === 0) copy(command);
      }
    },
  };
}

module.exports = { publishConnection, removeConnection, codexCommand, assistantMenu };
