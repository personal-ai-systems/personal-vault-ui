// Neutral folder organization through generic Vault operations. Originals are
// never copied, moved or deleted when project membership changes.
import path from 'node:path';
import { createHash } from 'node:crypto';
import { folderOrder, newestFirst } from './file-order.mjs';

export const PROJECT_ROOT = 'structured/projects';
export const LINKS_FILE = 'project-links.md';
const START = '<!-- personal-vault:project-links:start -->';
const END = '<!-- personal-vault:project-links:end -->';
const LIMIT = 1000;
const locks = new Map();
const hash = text => createHash('sha256').update(text).digest('hex');
const missing = error => /ENOENT|no such file/i.test(error.message);

export function filePath(value) {
  if (typeof value !== 'string' || !value || value.startsWith('/') || /^[a-z][\w+.-]*:/i.test(value)
    || /[\\\0\r\n]/.test(value) || value.split('/').some(p => !p || p === '.' || p === '..' || p.startsWith('.'))) {
    throw Error('Choose a file inside this Vault.');
  }
  return value;
}
export function projectPath(value = PROJECT_ROOT) {
  const clean = filePath(value);
  if (clean !== PROJECT_ROOT && !clean.startsWith(PROJECT_ROOT + '/')) throw Error('Choose a folder under structured/projects.');
  if (clean.split('/').some(p => p.endsWith('.assets'))) throw Error('An attachment folder is not a project.');
  return clean;
}
function title(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 200 || /[\x00-\x1f]/.test(value)) throw Error('Use a title of 1–200 characters.');
  return value.trim();
}
function hrefFor(from, target) {
  return path.posix.relative(path.posix.dirname(from), target).split('/').map(encodeURIComponent).join('/');
}
function resolveHref(from, href) {
  if (!href || href.startsWith('/') || /^[a-z][\w+.-]*:/i.test(href) || /[?#\\]/.test(href)) throw Error('Project links must point to files inside this Vault.');
  const decoded = decodeURIComponent(href);
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(from), decoded));
  return filePath(resolved);
}
const escapeLabel = label => label.replace(/[\\\[\]]/g, '\\$&');
const unescapeLabel = label => label.replace(/\\([\\\[\]])/g, '$1');

export function parseProjectLinks(content, documentPath) {
  if (content === null) return { links: [], revision: null };
  if (content.split(START).length !== 2 || content.split(END).length !== 2 || content.indexOf(END) < content.indexOf(START)) {
    throw Error('project-links.md has no readable project-links section. Open it in Files; it has not been changed.');
  }
  const body = content.slice(content.indexOf(START) + START.length, content.indexOf(END));
  const links = [];
  for (const line of body.split(/\r?\n/).filter(line => line.trim())) {
    const match = /^- \[((?:\\.|[^\\\]])*)\]\((?:<([^>]+)>|([^\s)]+))\)$/.exec(line);
    if (!match) throw Error('A project link could not be read. Open project-links.md in Files; it has not been changed.');
    const target = resolveHref(documentPath, match[2] || match[3]);
    if (!links.some(link => link.path === target)) links.push({ path: target, title: unescapeLabel(match[1]) });
  }
  return { links, revision: hash(content) };
}
function render(content, links, documentPath) {
  const body = '\n' + links.map(link => `- [${escapeLabel(link.title)}](<${hrefFor(documentPath, link.path)}>)`).join('\n') + '\n';
  return content.slice(0, content.indexOf(START) + START.length) + body + content.slice(content.indexOf(END));
}
async function readLinks(vault, folder) {
  const documentPath = folder + '/' + LINKS_FILE;
  let content = null;
  try { content = (await vault('read', { path: documentPath })).content; }
  catch (error) { if (!missing(error)) throw error; }
  return { content, documentPath, ...parseProjectLinks(content, documentPath) };
}
async function list(vault, folder) {
  const result = await vault('list', { path: folder, recursive: false, limit: LIMIT });
  return result.items;
}
async function existingProject(vault, folder) {
  if (folder === PROJECT_ROOT) return;
  const items = await list(vault, path.posix.dirname(folder));
  if (!items.some(item => item.path === folder && item.kind === 'folder')) throw Error('This project folder is unavailable or could not be verified. Open Files to inspect it.');
}
async function membershipStatus(vault, links) {
  const parents = new Map();
  return Promise.all(links.map(async link => {
    const parent = path.posix.dirname(link.path);
    if (!parents.has(parent)) parents.set(parent, list(vault, parent === '.' ? '' : parent).catch(() => null));
    const items = await parents.get(parent);
    const item = items?.find(item => item.path === link.path && item.kind === 'file');
    return { ...link, status: item ? 'available' : !items || items.length >= LIMIT ? 'unverified' : 'missing' };
  }));
}
export async function projectsView(vault, selected = PROJECT_ROOT) {
  const folder = projectPath(selected);
  await existingProject(vault, folder);
  const items = await list(vault, folder);
  const folders = items.filter(item => item.kind === 'folder' && !item.path.endsWith('.assets'))
    .map(item => ({ path: item.path, title: path.posix.basename(item.path), name: path.posix.basename(item.path) })).sort(folderOrder);
  // The home page is a list of project folders, not a second technical-file
  // inventory. Loose root files remain accessible in Files and the picker.
  const documents = folder === PROJECT_ROOT ? [] : items.filter(item => item.kind === 'file' && path.posix.basename(item.path) !== LINKS_FILE)
    .map(item => ({ path: item.path, title: path.posix.basename(item.path), name: path.posix.basename(item.path), mtime: Date.parse(item.modifiedAt) })).sort(newestFirst);
  const saved = folder === PROJECT_ROOT ? { links: [], revision: null } : await readLinks(vault, folder);
  return { folder, title: path.posix.basename(folder), folders, documents,
    links: await membershipStatus(vault, saved.links), revision: saved.revision,
    warning: items.length >= LIMIT ? 'This folder has 1000 or more items; this list may be incomplete. Open Files to inspect it.' : null };
}
async function locked(key, work) {
  const previous = locks.get(key) || Promise.resolve();
  const next = previous.catch(() => {}).then(work);
  locks.set(key, next);
  try { return await next; } finally { if (locks.get(key) === next) locks.delete(key); }
}
export async function changeProject(vault, input) {
  const folder = projectPath(input.folder || PROJECT_ROOT);
  return locked(folder, async () => {
    if (input.action === 'create') {
      const name = title(input.title);
      if (/[\\/:*?"<>|]/.test(name) || name.startsWith('.') || /[. ]$/.test(name)) throw Error('Use a project name without path separators or reserved filename characters.');
      const items = await list(vault, PROJECT_ROOT);
      if (items.some(item => path.posix.basename(item.path).toLowerCase() === name.toLowerCase())) throw Error('A project with this name already exists.');
      if (items.length >= LIMIT) throw Error('The project list is incomplete. Open Files before creating another project.');
      const target = PROJECT_ROOT + '/' + name;
      const content = `# ${name}\n\n## Linked memories and files\n\n${START}\n${END}\n`;
      await vault('create', { path: target + '/' + LINKS_FILE, content });
      return { folder: target };
    }
    if (!['add', 'remove'].includes(input.action) || folder === PROJECT_ROOT) throw Error('Choose a project first.');
    await existingProject(vault, folder);
    const target = filePath(input.target);
    const saved = await readLinks(vault, folder);
    if (saved.revision !== input.revision) throw Error('Project links changed since you opened them. Refresh the project and try again.');
    let links = saved.links;
    if (input.action === 'add') {
      if (links.some(link => link.path === target)) return { folder, unchanged: true };
      if (target === saved.documentPath) throw Error('The project links file cannot link to itself.');
      if (links.length >= 200) throw Error('This project already has 200 links. Create a smaller group or edit the readable links file.');
      const [checked] = await membershipStatus(vault, [{ path: target }]);
      if (checked.status !== 'available') throw Error('This file is missing or could not be verified. Refresh before adding it.');
      links = [...links, { path: target, title: title(input.title || path.posix.basename(target)) }];
    } else links = links.filter(link => link.path !== target);
    if (JSON.stringify(links) === JSON.stringify(saved.links)) return { folder, unchanged: true };
    const current = await readLinks(vault, folder);
    if (current.revision !== saved.revision) throw Error('Project links changed while saving. Refresh the project and try again.');
    const original = saved.content ?? `# ${path.posix.basename(folder)}\n\n## Linked memories and files\n\n${START}\n${END}\n`;
    const content = render(original, links, saved.documentPath);
    await vault(saved.content === null ? 'create' : 'update', { path: saved.documentPath, content });
    if ((await vault('read', { path: saved.documentPath })).content !== content) throw Error('The saved project links changed. Refresh before making another change.');
    return { folder };
  });
}
