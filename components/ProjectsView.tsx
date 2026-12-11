'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FileText, Folder, Link2, LoaderCircle, Plus, RefreshCw, Unlink, X } from 'lucide-react';
import FileBrowser from './FileBrowser';
import FolderNavigation from './FolderNavigation';

const ROOT = 'structured/projects';
type Item = { path: string; title: string; status?: 'available' | 'missing' | 'unverified' };
type Project = { folder: string; title: string; folders: Item[]; documents: Item[]; links: Item[]; revision: string | null; warning?: string };
interface Props {
  query: string; onClearSearch: () => void; refreshKey: number; onChanged: () => void;
  onOpenFolder: (folder: string) => void; onNewNote: () => void; onImportOpenAI: () => Promise<boolean>;
}
function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-label={label} onCancel={event => { event.preventDefault(); onClose(); }}
    className="m-auto max-h-[85vh] w-[min(42rem,92vw)] overflow-auto rounded-2xl border border-border bg-surface p-5 text-on-surface shadow-xl backdrop:bg-black/50">
    <div className="mb-4 flex items-center justify-between gap-4"><h2 className="text-lg font-semibold">{label}</h2><button aria-label="Close dialog" onClick={onClose} className="rounded-lg p-2 hover:bg-hover"><X className="h-5 w-5" /></button></div>
    {children}
  </dialog>;
}
function ExistingPicker({ busy, error, onClose, onPick }: { busy: boolean; error: string | null; onClose: () => void; onPick: (item: Item) => void }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController(); setLoading(true); setFailure(null); setItems([]);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(query.trim() ? '/api/search?' + new URLSearchParams({ q: query, scope: 'all' }) : '/api/recent?limit=50', { signal: abort.signal });
        const data = await response.json();
        if (!response.ok || data.error) throw Error(data.error || 'Saved files could not be loaded.');
        if (!abort.signal.aborted) {
          setItems((data.results || data.files || []).map((file: any) => ({ path: file.relativePath || file.path, title: file.title || file.frontmatter?.title || file.name })));
          setWarning([data.listingWarning, data.searchWarning].filter(Boolean).join(' ') || null);
        }
      } catch (error) { if (!abort.signal.aborted) setFailure(error instanceof Error ? error.message : 'Saved files could not be loaded.'); }
      finally { if (!abort.signal.aborted) setLoading(false); }
    }, query.trim() ? 250 : 0);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query]);
  return <Dialog label="Add existing to project" onClose={onClose}>
    <label className="block text-sm">Find a saved memory or file<input autoFocus value={query} onChange={event => setQuery(event.target.value)} aria-label="Find a saved memory or file" className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2" /></label>
    <p className="my-3 text-xs text-on-surface-variant">{query.trim() ? 'Searching the original files in your Vault.' : 'Recent memories. Search to find other saved files.'} Adding a link keeps the original in place.</p>
    {(error || failure) && <p role="alert" className="my-3 text-sm text-red-600">{error || failure}</p>}
    {warning && <p role="status" className="my-3 text-sm">{warning}</p>}
    {loading ? <p role="status" className="p-5 text-center text-sm">Searching…</p> : <div className="max-h-[45vh] overflow-auto">
      {!items.length && !failure && <p className="p-5 text-sm text-on-surface-variant">No saved files found.</p>}
      {items.map(item => <button key={item.path} data-project-picker-path={item.path} disabled={busy} onClick={() => onPick(item)} className="flex w-full gap-3 border-b border-border px-2 py-3 text-left hover:bg-hover disabled:opacity-50"><FileText className="mt-1 h-4 w-4 shrink-0 text-primary" /><span className="min-w-0"><span className="block break-words font-medium">{String(item.title).replace(/\.md$/i, '')}</span><span className="block break-all text-xs text-on-surface-variant">{item.path}</span></span></button>)}
    </div>}
  </Dialog>;
}

export default function ProjectsView({ query, onClearSearch, refreshKey, onChanged, onOpenFolder, onNewNote, onImportOpenAI }: Props) {
  const [folder, setFolder] = useState(ROOT);
  const [project, setProject] = useState<Project | null>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'new' | 'add' | null>(null);
  const [name, setName] = useState('');
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [openRequest, setOpenRequest] = useState<string | null>(null);
  const [previewFolder, setPreviewFolder] = useState('');
  const [expanded, setExpanded] = useState(false);
  const isRoot = folder === ROOT;
  useEffect(() => {
    const abort = new AbortController(); setLoading(true); setError(null); setProject(null);
    fetch('/api/projects?' + new URLSearchParams({ folder }), { signal: abort.signal }).then(async response => {
      const data = await response.json(); if (!response.ok || data.error) throw Error(data.error || 'Projects could not be loaded.');
      if (!abort.signal.aborted) setProject(data);
    }).catch(error => { if (!abort.signal.aborted) setError(error.message); }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [folder, refreshKey, revision]);
  const navigate = (next: string) => { setSelected(null); setExpanded(false); setOpenRequest(null); setMessage(null); setFolder(next); onClearSearch(); };
  const open = (item: Item, expand = false) => {
    setSelected(item); setExpanded(expand); setPreviewFolder(item.path.split('/').slice(0, -1).join('/')); setOpenRequest(item.path);
  };
  const mutate = async (input: object) => {
    setBusy(true); setDialogError(null); setError(null);
    try {
      const response = await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ folder, revision: project?.revision ?? null, ...input }) });
      const data = await response.json(); if (!response.ok || data.error) throw Error(data.error || 'Project links could not be saved.');
      setDialog(null); setRevision(n => n + 1); onChanged();
      return data;
    } catch (error) { const text = error instanceof Error ? error.message : 'The change could not be saved.'; setDialogError(text); if (!dialog) setError(text); return null; }
    finally { setBusy(false); }
  };
  const matches = (item: Item) => !query.trim() || (item.title + ' ' + item.path).toLowerCase().includes(query.trim().toLowerCase());
  const folders = project?.folders.filter(matches) || [];
  const documents = project?.documents.filter(matches) || [];
  const links = project?.links.filter(matches) || [];
  const empty = !folders.length && !documents.length && !links.length;
  const showFile = (item: Item, linked: boolean) => <div key={item.path} className="flex items-start border-b border-border">
    <button data-project-reference={linked ? item.path : undefined} data-project-document={!linked ? item.path : undefined} disabled={linked && item.status !== 'available'}
      onClick={() => open(item)} onDoubleClick={event => { event.currentTarget.focus({ preventScroll: true }); open(item, true); }}
      className={`flex min-w-0 flex-1 items-start gap-3 px-5 py-4 text-left hover:bg-hover disabled:opacity-60 ${selected?.path === item.path ? 'bg-active' : ''}`}>
      {linked ? <Link2 className="mt-1 h-5 w-5 shrink-0 text-primary" /> : <FileText className="mt-1 h-5 w-5 shrink-0 text-primary" />}
      <span className="min-w-0"><span className="block break-words font-medium">{item.title.replace(/\.md$/i, '')}</span><span className="mt-1 block break-all text-xs text-on-surface-variant">{item.path}</span>
        {item.status === 'missing' && <span className="mt-1 block text-sm">Original unavailable or moved. Refresh after restoring it.</span>}
        {item.status === 'unverified' && <span className="mt-1 block text-sm">Original could not be verified. Open Files to inspect it.</span>}
      </span>
    </button>
    {linked && <button data-project-remove={item.path} aria-label={`Remove ${item.title} from project`} title="Remove link from project; keep original" disabled={busy} onClick={async () => {
      if (await mutate({ action: 'remove', target: item.path })) setMessage('Link removed. The original file is unchanged.');
    }} className="m-3 rounded-lg p-2 hover:bg-hover disabled:opacity-50"><Unlink className="h-4 w-4" /></button>}
  </div>;
  return <div data-projects-view className="flex h-full min-w-0">
    <div className={`${selected ? 'hidden md:flex' : 'flex'} min-w-0 flex-1 flex-col`}>
      <div className="border-b border-border bg-surface-variant/50 px-5 py-2"><FolderNavigation path={folder} rootPath={ROOT} rootLabel="Projects" kind="projects" onNavigate={navigate} disabled={busy} /></div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0"><h2 className="break-words text-lg font-semibold">{isRoot ? 'Projects' : folder.split('/').pop()}</h2><p className="text-sm text-on-surface-variant">{isRoot ? 'Organize existing memories and files by topic.' : 'Project files and links to originals elsewhere in your Vault.'}</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <button aria-label="Refresh projects" onClick={() => { setRevision(n => n + 1); setMessage(null); }} className="rounded-lg p-2 hover:bg-hover"><RefreshCw className="h-4 w-4" /></button>
          {!isRoot && <button onClick={() => onOpenFolder(folder)} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-hover">Open in Files</button>}
          <button disabled={busy || !isRoot && !project} onClick={() => { setDialogError(null); setName(''); setDialog(isRoot ? 'new' : 'add'); }} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-on-primary disabled:opacity-50"><Plus className="h-4 w-4" />{isRoot ? 'New project' : 'Add existing'}</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {loading ? <p role="status" className="p-8 text-center text-sm"><LoaderCircle className="mx-auto mb-3 h-6 w-6 animate-spin" />Loading projects…</p> : <>
          {error && <p role="alert" className="m-4 rounded-lg border border-border p-3 text-sm">{error}</p>}
          {message && <p role="status" className="px-5 py-3 text-sm">{message}</p>}
          {project?.warning && <p role="status" className="px-5 py-3 text-sm">{project.warning}</p>}
          {!error && empty && <div className="p-8 text-center"><Folder className="mx-auto mb-3 h-8 w-8 text-primary" /><p>{query.trim() ? 'No project items match this search.' : isRoot ? 'Create a project to group your saved memories and files.' : 'Add links to existing memories or files.'}</p></div>}
          {folders.map(item => <button key={item.path} data-project-folder={item.path} disabled={busy} onClick={() => navigate(item.path)} className="flex w-full items-center gap-3 border-b border-border px-5 py-4 text-left hover:bg-hover"><Folder className="h-5 w-5 shrink-0 text-primary" /><span className="break-words font-medium">{item.title}</span></button>)}
          {!!documents.length && <section aria-label="Project files"><h3 className="border-b border-border px-5 py-3 text-sm font-medium text-on-surface-variant">Project files</h3>{documents.map(item => showFile(item, false))}</section>}
          {!!links.length && <section aria-label="Linked memories and files"><h3 className="border-b border-border px-5 py-3 text-sm font-medium text-on-surface-variant">Linked memories and files</h3>{links.map(item => showFile(item, true))}</section>}
        </>}
      </div>
    </div>
    {selected && <div className="h-full min-h-0 w-full min-w-0 md:w-[48%] md:border-l border-border"><FileBrowser key={folder} detailOnly path={previewFolder} onPathChange={setPreviewFolder} openFile={openRequest} onOpenedFile={() => setOpenRequest(null)} expanded={expanded} onExpandedChange={setExpanded} onClosePreview={() => { setSelected(null); setExpanded(false); }} onNewNote={onNewNote} onImportOpenAI={onImportOpenAI} refreshKey={refreshKey} onChanged={onChanged} /></div>}
    {dialog === 'new' && <Dialog label="New project" onClose={() => { if (!busy) setDialog(null); }}><form onSubmit={async event => { event.preventDefault(); const result = await mutate({ action: 'create', title: name }); if (result) navigate(result.folder); }}>
      <label className="block text-sm">Project name<input autoFocus required maxLength={200} aria-label="Project name" value={name} onChange={event => setName(event.target.value)} className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2" /></label>
      <p className="mt-3 text-sm text-on-surface-variant">Create a readable project folder. Add links to existing memories without copying them.</p>
      {dialogError && <p role="alert" className="mt-3 text-sm text-red-600">{dialogError}</p>}
      <button type="submit" disabled={busy} className="mt-5 rounded-lg bg-primary px-4 py-2 text-on-primary disabled:opacity-50">{busy ? 'Creating…' : 'Create project'}</button>
    </form></Dialog>}
    {dialog === 'add' && <ExistingPicker busy={busy} error={dialogError} onClose={() => { if (!busy) setDialog(null); }} onPick={async item => { if (await mutate({ action: 'add', target: item.path, title: String(item.title).slice(0, 200) })) setMessage('Link added. The original stays in place.'); }} />}
  </div>;
}
