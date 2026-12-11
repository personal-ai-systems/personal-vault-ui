// Display/navigation only; no file operations or history stack.
export function folderLocation(current, root = '', rootLabel = 'Vault') {
  const parts = value => {
    if (typeof value !== 'string' || value.startsWith('/') || /[\\\0]/.test(value)
      || value && value.split('/').some(part => !part || part === '.' || part === '..')) throw Error('Invalid folder location.');
    return value ? value.split('/') : [];
  };
  const currentParts = parts(current), rootParts = parts(root);
  if (rootParts.some((part, index) => currentParts[index] !== part)) throw Error('Folder is outside this navigation root.');
  const children = currentParts.slice(rootParts.length);
  const items = [{ label: rootLabel, path: root }, ...children.map((label, index) => ({ label, path: currentParts.slice(0, rootParts.length + index + 1).join('/') }))];
  return { items, parent: children.length ? currentParts.slice(0, -1).join('/') : null };
}
