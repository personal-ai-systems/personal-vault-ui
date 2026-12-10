'use client';

import { useEffect, useState } from 'react';

/** Optional folder diagnostics belong in Files, not the everyday Recent list. */
export default function AttachmentFolders({ onOpenFolder, refreshKey = 0 }: { onOpenFolder: (path: string) => void; refreshKey?: number }) {
  const [open, setOpen] = useState(false);
  const [folders, setFolders] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true); setError(null); setWarning(null);
    fetch('/api/materials?kind=files', { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'These folders could not be listed.');
        if (!controller.signal.aborted) { setFolders(data.orphanAssetFolders || []); setWarning(data.listingWarning || null); }
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, refreshKey, retry]);

  return <details data-attachment-folders open={open} onToggle={event => setOpen(event.currentTarget.open)} className="shrink-0 border-b border-border text-sm">
    <summary className="cursor-pointer px-5 py-3 text-on-surface-variant hover:bg-hover">Attachment folders{folders !== null ? ` (${folders.length})` : ''}</summary>
    <div className="px-5 pb-3">
      <p className="mb-3 text-xs text-on-surface-variant">These folders have no memory file with the same name beside them. The memory may use a different name; the files are still available.</p>
      {loading && <p role="status" className="text-on-surface-variant">Checking attachment folders…</p>}
      {error && <p role="alert">{error} <button onClick={() => setRetry(value => value + 1)} className="text-primary underline">Try again</button></p>}
      {warning && <p role="status" className="mb-3 text-on-surface-variant">{warning}</p>}
      {!loading && !error && folders?.length === 0 && <p className="text-on-surface-variant">No folders to review.</p>}
      {!loading && !error && !!folders?.length && <ul className="max-h-64 overflow-y-auto divide-y divide-border">
        {folders.map(folder => <li key={folder} data-attachment-folder={folder} className="flex flex-wrap items-center gap-2 py-2">
          <span className="min-w-0 flex-1 break-all text-xs">{folder}</span>
          <button onClick={() => { setOpen(false); onOpenFolder(folder); }} className="shrink-0 rounded border border-border px-3 py-2 text-xs hover:bg-hover">Open in Files</button>
        </li>)}
      </ul>}
    </div>
  </details>;
}
