'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, ChevronRight } from 'lucide-react';
import { folderLocation } from '@/lib/folder-navigation.mjs';

interface Props {
  path: string; rootPath?: string; rootLabel: string; kind: 'projects' | 'files';
  onNavigate: (path: string) => void; disabled?: boolean; resetAtRoot?: boolean;
}
export default function FolderNavigation({ path, rootPath = '', rootLabel, kind, onNavigate, disabled = false, resetAtRoot = false }: Props) {
  const { items, parent } = folderLocation(path, rootPath, rootLabel);
  const container = useRef<HTMLDivElement>(null);
  const overflow = useRef<HTMLDetailsElement>(null);
  const [compact, setCompact] = useState(false);
  const collapsed = items.length > (compact ? 2 : 5);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const observer = new ResizeObserver(entries => setCompact(entries[0].contentRect.width < 640));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (overflow.current) overflow.current.open = false; }, [path, collapsed]);
  useEffect(() => {
    const outside = (event: Event) => { if (overflow.current && !overflow.current.contains(event.target as Node)) overflow.current.open = false; };
    const escape = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open], [role="dialog"]')) return;
      if (event.key === 'Escape' && overflow.current?.open) {
        event.preventDefault(); event.stopPropagation(); overflow.current.open = false; overflow.current.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside); document.addEventListener('focusin', outside); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); document.removeEventListener('keydown', escape); };
  }, []);
  const go = (next: string) => { if (overflow.current) overflow.current.open = false; onNavigate(next); };
  const crumb = (item: { label: string; path: string }, index: number) => {
    const current = index === items.length - 1;
    const reset = current && items.length === 1 && resetAtRoot;
    return <li key={item.path} className="flex min-w-0 shrink items-center">
      {index > 0 && <ChevronRight aria-hidden="true" className="mx-1 h-3 w-3 shrink-0 text-on-surface-variant" />}
      {current && !reset ? <span data-breadcrumb-path={item.path} aria-current="page" title={item.label} className="block min-w-0 max-w-[18rem] truncate px-2 py-1 font-medium text-on-surface">{item.label}</span>
        : <button type="button" data-breadcrumb-path={item.path} aria-current={current ? 'page' : undefined} disabled={disabled} title={item.label} onClick={() => go(item.path)} className="block min-w-0 max-w-[12rem] truncate rounded px-2 py-1 text-on-surface-variant hover:bg-hover disabled:opacity-50">{item.label}</button>}
    </li>;
  };
  return <div ref={container} data-folder-navigation={kind} data-current-folder={path} className="flex min-w-0 items-center gap-2 text-sm">
    <button type="button" aria-label="Up one level" title={parent === null ? `Already at ${rootLabel}` : 'Up one level'} disabled={disabled || parent === null}
      onClick={() => { if (parent !== null) go(parent); }} className="flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs leading-4 text-on-surface inset-ring inset-ring-border/60 hover:bg-hover disabled:opacity-40">
      <ArrowUp aria-hidden="true" className="size-3.5" /><span>Up</span>
    </button>
    <nav aria-label={kind === 'projects' ? 'Project folder location' : 'File folder location'} className="relative min-w-0 flex-1">
      <ol className="flex min-w-0 items-center">
        {crumb(items[0], 0)}
        {collapsed && <li className="flex shrink-0 items-center">
          <ChevronRight aria-hidden="true" className="mx-1 h-3 w-3 text-on-surface-variant" />
          <details ref={overflow}>
            <summary aria-label="Show parent folders" title="Show parent folders" className="cursor-pointer list-none rounded px-2 py-1 text-on-surface-variant hover:bg-hover">…</summary>
            <ul className="absolute left-0 top-full z-30 mt-1 max-h-64 w-64 max-w-full overflow-auto rounded-lg border border-border bg-surface p-1 shadow-lg">
              {items.slice(1, -1).map(item => <li key={item.path}><button type="button" disabled={disabled} data-breadcrumb-path={item.path} onClick={() => go(item.path)} className="w-full break-words rounded px-3 py-2 text-left text-on-surface hover:bg-hover disabled:opacity-50">{item.label}</button></li>)}
            </ul>
          </details>
        </li>}
        {(collapsed ? items.slice(-1) : items.slice(1)).map((item, index) => crumb(item, collapsed ? items.length - 1 : index + 1))}
      </ol>
    </nav>
  </div>;
}
