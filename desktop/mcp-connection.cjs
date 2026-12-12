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

module.exports = { publishConnection, removeConnection, codexCommand };
