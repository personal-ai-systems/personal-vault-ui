const fs = require('node:fs/promises');
const path = require('node:path');

// Only the selected Vault can supply a desktop reveal target. Never follow a
// renderer-supplied absolute path, traversal or symlink out of that folder.
async function resolveRevealTarget(root, relativePath = '') {
  if (!root) throw new Error('No Vault is open.');
  if (typeof relativePath !== 'string' || relativePath.includes('\0')
    || relativePath.includes('\\') || path.isAbsolute(relativePath)
    || path.win32.isAbsolute(relativePath) || /^[a-zA-Z]:/.test(relativePath)
    || (relativePath && relativePath.split('/').some(part => !part || part === '.' || part === '..'))) {
    throw new Error('Choose a file or folder inside this Vault.');
  }
  const realRoot = await fs.realpath(root);
  if (!(await fs.stat(realRoot)).isDirectory()) throw new Error('The selected Vault is not a folder.');
  if (!relativePath) return realRoot;
  let target = realRoot;
  let entry;
  for (const part of relativePath.split('/')) {
    target = path.join(target, part);
    try { entry = await fs.lstat(target); }
    catch { throw new Error('That file or folder is no longer available.'); }
    if (entry.isSymbolicLink()) throw new Error('Linked locations cannot be opened from this Vault.');
  }
  if (!entry.isFile() && !entry.isDirectory()) throw new Error('Choose a regular file or folder.');
  const realTarget = await fs.realpath(target);
  const fromRoot = path.relative(realRoot, realTarget);
  if (fromRoot === '..' || fromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(fromRoot)) {
    throw new Error('Choose a file or folder inside this Vault.');
  }
  return realTarget;
}

module.exports = { resolveRevealTarget };
