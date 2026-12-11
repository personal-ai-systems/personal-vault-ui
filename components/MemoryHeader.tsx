'use client';

import { RefreshCw } from 'lucide-react';

type MemoryRange = 'recent' | 'all';

export default function MemoryHeader({ range, onRangeChange, onRefresh }: {
  range: MemoryRange;
  onRangeChange: (range: MemoryRange) => void;
  onRefresh: () => void;
}) {
  return <div className="shrink-0 border-b border-border px-5 py-4">
    <div className="flex items-center justify-between gap-3">
      <div><h2 className="text-lg font-semibold text-on-surface">Memory</h2>
        <p className="text-sm text-on-surface-variant">{range === 'recent' ? 'Your 50 most recently updated memories' : 'All your saved thoughts and conversations'}</p></div>
      <button onClick={onRefresh} aria-label="Refresh Memory" className="rounded-lg p-2 hover:bg-hover"><RefreshCw className="h-4 w-4" /></button>
    </div>
    <div role="tablist" aria-label="Memory range" className="mt-3 inline-flex gap-1 rounded-lg bg-surface-variant p-1">
      {(['recent', 'all'] as const).map(value => <button key={value} id={`memory-${value}-tab`} role="tab"
        aria-selected={range === value} aria-controls="memory-panel" tabIndex={range === value ? 0 : -1}
        onClick={() => onRangeChange(value)}
        onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === 'Home' ? 'recent' : event.key === 'End' ? 'all' : value === 'recent' ? 'all' : 'recent';
          onRangeChange(next);
          document.getElementById(`memory-${next}-tab`)?.focus();
        }}
        className={`rounded-md px-4 py-1.5 text-sm ${range === value ? 'bg-active font-medium text-primary' : 'text-on-surface-variant hover:bg-hover'}`}>
        {value === 'recent' ? 'Recent' : 'All'}
      </button>)}
    </div>
  </div>;
}
