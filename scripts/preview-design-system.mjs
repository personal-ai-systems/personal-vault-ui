import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Isolated browser QA, never the selected personal Vault or an installed app.
const root = fileURLToPath(new URL('..', import.meta.url));
const fixture = await mkdtemp(join(tmpdir(), 'vault-design-review-'));
await mkdir(join(fixture, 'raw'));
await writeFile(join(fixture, 'raw', '2026-11-06-design-review.md'), '# A memory to revisit\n\nA temporary review fixture. No personal data.\n');
const token = randomBytes(24).toString('hex');
const children = [];
let closing = false;
async function cleanup() {
  if (closing) return;
  closing = true;
  for (const child of children) child.kill('SIGTERM');
  await Promise.all(children.map(child => child.exitCode !== null ? Promise.resolve() : new Promise(resolve => child.once('exit', resolve))));
  await rm(fixture, { recursive: true, force: true });
}
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => cleanup().then(() => process.exit(0)));
function start(script, args, env) {
  const child = spawn(process.execPath, [script, ...args], { cwd: root, env: { ...process.env, ...env }, stdio: 'inherit' });
  children.push(child);
  child.once('error', error => { console.error(error.message); cleanup().then(() => process.exit(1)); });
  child.once('exit', code => { if (!closing) { console.error('Fixture service exited', code); cleanup().then(() => process.exit(1)); } });
}
start(join(root, '..', 'personal-vault', 'mcp', 'personal-vault-server.mjs'), [], {
  PERSONAL_VAULT_ROOT: fixture, MCP_HOST: '127.0.0.1', MCP_PORT: '5091',
  PERSONAL_VAULT_TOKEN: token, MCP_SERVICE_TOKENS: token, MCP_CONTEXT_FILE: '',
  MCP_GOOGLE_AUTH: 'false', MCP_TRUST_LOCALHOST: 'false',
});
start(join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), ['start', '-H', '127.0.0.1', '-p', '5090'], {
  PERSONAL_VAULT_ROOT: fixture, PERSONAL_VAULT_MCP_URL: 'http://127.0.0.1:5091/mcp',
  PERSONAL_VAULT_TOKEN: token, PERSONAL_VAULT_UI_TOKEN: '', NEXT_TELEMETRY_DISABLED: '1',
});
console.log('Fixture-only browser review: http://127.0.0.1:5090');
