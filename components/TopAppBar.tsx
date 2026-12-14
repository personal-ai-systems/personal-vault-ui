'use client';
import { Search, Settings, Plus, Upload, FolderOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { VaultView } from '@/lib/view-types';
import type { Theme } from '@/lib/vault-info-client';

const themes = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;
const themeKey = 'personal-vault.theme';

function setBrowserTheme(value: Theme) {
  if (value === 'system') delete document.documentElement.dataset.pasTheme;
  else document.documentElement.dataset.pasTheme = value;
}

interface TopAppBarProps {
  currentView: VaultView;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onNewNote?: () => void;
  onImportOpenAI?: () => Promise<boolean>;
  importBusy?: boolean;
  importMessage?: string | null;
  onOpenFolder?: () => void;
  onChooseFolder?: () => void;
  desktopMessage?: string | null;
}

export default function TopAppBar({ currentView, searchQuery, onSearchQueryChange, onNewNote, onImportOpenAI, importBusy = false, importMessage, onOpenFolder, onChooseFolder, desktopMessage }: TopAppBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('system');
  const [themeError, setThemeError] = useState('');
  const [savingTheme, setSavingTheme] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);
  const section = { recent: 'Recent', notes: 'Memory', projects: 'Projects', files: 'Files', browse: 'Files', deleted: 'Recently Deleted' }[currentView];
  const searchLabel = currentView === 'recent' ? 'Search recent memories' : currentView === 'notes' ? 'Search all memories' : `Search in ${section}`;

  useEffect(() => {
    if (window.personalVault?.getTheme) {
      window.personalVault.getTheme().then(setTheme).catch(() => setThemeError('Could not load appearance.'));
      return;
    }
    try {
      const saved = localStorage.getItem(themeKey);
      if (saved === 'light' || saved === 'dark') {
        setBrowserTheme(saved);
        setTheme(saved);
      }
    } catch { /* Storage may be disabled. System colors still work. */ }
  }, []);

  async function chooseTheme(next: Theme) {
    if (savingTheme) return;
    setThemeError('');
    setSavingTheme(true);
    try {
      if (window.personalVault?.setTheme) {
        setTheme(await window.personalVault.setTheme(next));
      } else {
        setBrowserTheme(next);
        setTheme(next);
        localStorage.setItem(themeKey, next);
      }
    } catch {
      setThemeError('Could not save appearance. Try again.');
    } finally {
      setSavingTheme(false);
    }
  }

  useEffect(() => {
    if (!settingsOpen) return;
    const close = (event: MouseEvent) => { if (!settingsRef.current?.contains(event.target as Node)) setSettingsOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setSettingsOpen(false);
      settingsRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape); };
  }, [settingsOpen]);

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-border">
      <div className="flex items-center justify-between px-4 py-3">
        {/* Left section */}
        <div className="flex items-center space-x-4">
          {/* App logo/name */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-on-primary font-bold text-sm">PV</span>
            </div>
            <div>
              <h1 className="text-lg font-medium text-on-surface">Personal Vault</h1>
              <p className="hidden lg:block text-xs text-on-surface-variant">Your memory, in your own files</p>
            </div>
          </div>

          {/* Search bar */}
          <div className="hidden md:flex items-center bg-surface-variant rounded-lg px-3 py-2 w-56 lg:w-72 xl:w-80">
            <Search className="w-4 h-4 text-on-surface-variant mr-2 flex-shrink-0" />
            <input
              type="text"
              data-vault-search
              placeholder={searchLabel}
              aria-label={searchLabel}
              title={currentView === 'files' || currentView === 'browse' ? 'Search all files in your Vault' : searchLabel}
              className="bg-transparent border-none outline-none w-full text-sm text-on-surface placeholder-on-surface-variant"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={() => onSearchQueryChange('')}
                className="ml-2 p-0.5 rounded hover:bg-hover"
                title="Clear search"
              >
                <span className="text-xs text-on-surface-variant">✕</span>
              </button>
            )}
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center space-x-2">
          {/* Save something to the user's own memory. */}
          {onNewNote && (
            <button
              onClick={onNewNote}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-dark"
              title="Add to memory"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add to memory</span>
            </button>
          )}

          {/* Settings also keeps import available after the first-run screen. */}
          <div className="relative" ref={settingsRef}>
            <button
              onClick={() => setSettingsOpen(!settingsOpen)}
              className="p-2 rounded-lg hover:bg-surface-variant"
              title="Settings"
              aria-haspopup="menu"
              aria-expanded={settingsOpen}
            >
              <Settings className="w-4 h-4 text-on-surface-variant" />
            </button>
            {settingsOpen && (
              <div role="menu" className="absolute right-0 top-11 z-30 w-72 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-lg border border-border bg-surface shadow-lg p-3 text-sm">
                <p className="font-medium text-on-surface">Settings</p>
                <div role="group" aria-label="Appearance" className="my-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-on-surface-variant">Appearance</span>
                  <div className="grid flex-[1_1_10.5rem] grid-cols-3 rounded-lg bg-surface-variant p-0.5">
                    {themes.map(({ value, label }, index) => (
                      <button
                        key={value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={theme === value}
                        aria-disabled={savingTheme}
                        onClick={() => void chooseTheme(value)}
                        onKeyDown={event => {
                          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                          event.preventDefault();
                          const offset = event.key === 'ArrowRight' ? 1 : -1;
                          const next = (index + offset + themes.length) % themes.length;
                          event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
                        }}
                        className="min-h-8 rounded-md text-xs text-on-surface-variant hover:bg-hover focus-visible:z-10 aria-checked:bg-surface aria-checked:font-semibold aria-checked:text-primary aria-checked:shadow-sm pointer-coarse:h-12"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {themeError && <p role="alert" className="w-full text-xs text-error">{themeError}</p>}
                </div>
                {onImportOpenAI && (
                  <button
                    role="menuitem"
                    onClick={() => void onImportOpenAI()}
                    disabled={importBusy}
                    className="mt-2 w-full flex items-center gap-2 rounded-md border border-border px-3 py-2 text-left hover:bg-hover disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4 text-primary" />
                    <span>{importBusy ? 'Importing…' : 'Import OpenAI data…'}</span>
                  </button>
                )}
                {importMessage && <p role="status" className="mt-2 text-xs text-on-surface-variant">{importMessage}</p>}
                {onOpenFolder && <button role="menuitem" onClick={() => { setSettingsOpen(false); onOpenFolder(); }} className="mt-2 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-hover"><FolderOpen className="h-4 w-4" /> Open folder</button>}
                {onChooseFolder && <button role="menuitem" onClick={() => { setSettingsOpen(false); onChooseFolder(); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-hover">Choose another folder…</button>}
                {desktopMessage && <p role="status" className="mt-2 text-xs text-on-surface-variant">{desktopMessage}</p>}
                <p className="mt-2 text-xs text-on-surface-variant">Files stay in the folder you choose. AI connections are optional.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile search bar */}
      <div className="md:hidden px-4 pb-3">
        <div className="flex items-center bg-surface-variant rounded-lg px-3 py-2">
          <Search className="w-4 h-4 text-on-surface-variant mr-2 flex-shrink-0" />
          <input
            type="text"
            data-vault-search
            placeholder={searchLabel}
            aria-label={searchLabel}
            title={currentView === 'files' || currentView === 'browse' ? 'Search all files in your Vault' : searchLabel}
            className="bg-transparent border-none outline-none w-full text-sm text-on-surface placeholder-on-surface-variant"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => onSearchQueryChange('')}
              className="ml-2 p-0.5 rounded hover:bg-hover"
              title="Clear search"
            >
              <span className="text-xs text-on-surface-variant">✕</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
