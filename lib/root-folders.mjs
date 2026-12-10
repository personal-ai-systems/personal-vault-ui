// Presentation only: omit empty legacy roots, never populated or unverified
// folders. The shared file API still exposes every original path directly.
export async function rootFolderEntries(items, listFolder) {
  const hidden = new Set();
  for (const item of items) {
    if (item.kind !== 'folder' || !['archive', 'attachments'].includes(item.path)) continue;
    try {
      const result = await listFolder(item.path);
      if (Array.isArray(result.items) && result.items.length < 1000
        && result.items.every(child => child.kind === 'folder')) hidden.add(item.path);
    } catch { /* A failed inspection must leave the folder accessible. */ }
  }
  return items.filter(item => !hidden.has(item.path));
}
