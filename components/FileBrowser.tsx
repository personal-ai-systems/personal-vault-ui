'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, FileText, Folder, FolderOpen, File, FileCode, FileImage, FileArchive, FileVideo, FileAudio, LoaderCircle, Plus, ExternalLink, Upload, Maximize2, Minimize2 } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import NoteActions from './NoteActions';
import AttachmentFolders from './AttachmentFolders';
import { useVaultActions, useVaultInfo } from '@/lib/vault-info-client';

interface FileItem {
  name: string;
  path: string;
  relativePath: string;
  size: number;
  mtime: number;
  conversation?: boolean;
  messageCount?: number;
}

interface DirectoryItem {
  name: string;
  path: string;
  relativePath: string;
}

interface FileBrowserProps {
  /** Folder to display, relative to the Vault root ('' is the root). */
  path: string;
  onPathChange: (path: string) => void;
  onNewNote: () => void;
  onImportOpenAI: () => Promise<boolean>;
  importBusy?: boolean;
  importMessage?: string | null;
  /** Bumped by the page after any write so the listing re-reads the disk. */
  refreshKey?: number;
  onChanged?: () => void;
  /** A note the sidebar opened, relative to the Vault root. */
  openFile?: string | null;
  /** Called once the note above has been opened. */
  onOpenedFile?: () => void;
  presentation?: string;
  onPresentationChange?: (value: string) => void;
  onOpenOriginal?: (path: string) => void;
  detailOnly?: boolean;
  onClosePreview?: () => void;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

export default function FileBrowser({ path, onPathChange, onNewNote, onImportOpenAI, importBusy = false, importMessage, refreshKey = 0, onChanged, openFile, onOpenedFile, presentation = 'original', onPresentationChange, onOpenOriginal, detailOnly = false, onClosePreview, expanded, onExpandedChange }: FileBrowserProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [directories, setDirectories] = useState<DirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conversationView, setConversationView] = useState(false);
  const [conversationGaps, setConversationGaps] = useState(0);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [fileContent, setFileContent] = useState<any>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const [noteMessage, setNoteMessage] = useState<string | null>(null);
  const [localExpanded, setLocalExpanded] = useState(false);
  const panelExpanded = expanded ?? localExpanded;
  const panelRef = useRef<HTMLDivElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const setPanelExpanded = useCallback((next: boolean, opener?: HTMLElement) => {
    if (next) returnFocus.current = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setLocalExpanded(next);
    onExpandedChange?.(next);
  }, [onExpandedChange]);

  useEffect(() => {
    if (!panelExpanded || !selectedFile) return;
    const previous = returnFocus.current ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const panel = panelRef.current;
    panel?.focus({ preventScroll: true });
    const keyboard = (event: KeyboardEvent) => {
      // A later application dialog owns its own keyboard interaction.
      if (Array.from(document.querySelectorAll('[role="dialog"]')).at(-1) !== panel) return;
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopPropagation(); setPanelExpanded(false);
      } else if (event.key === 'Tab' && panel) {
        const controls = Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex="0"]'))
          .filter(element => element.getClientRects().length > 0);
        const first = controls[0], last = controls.at(-1);
        if (!first) { event.preventDefault(); panel.focus(); }
        else if (event.shiftKey && (document.activeElement === first || !controls.includes(document.activeElement as HTMLElement))) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !controls.includes(document.activeElement as HTMLElement))) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('keydown', keyboard);
      returnFocus.current = null;
      if (previous?.isConnected && previous.getClientRects().length) previous.focus({ preventScroll: true });
      else expandButton.current?.focus({ preventScroll: true });
    };
  }, [panelExpanded, selectedFile?.relativePath, setPanelExpanded]);

  const directoryRequest = useRef<AbortController | null>(null);
  const contentRequest = useRef<AbortController | null>(null);
  const { info } = useVaultInfo();
  const { run: runDesktopAction, message: desktopMessage } = useVaultActions();

  const fetchDirectory = async (target: string = '') => {
    directoryRequest.current?.abort();
    const controller = new AbortController();
    directoryRequest.current = controller;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (target) params.set('path', target);
      params.set('presentation', presentation);

      const response = await fetch(`/api/files?${params}`, { signal: controller.signal });
      const data = await response.json();
      if (controller.signal.aborted) return;

      if (!response.ok || data.error) {
        setError(data.error || 'Could not open this folder.');
      } else {
        setConversationView(Boolean(data.conversationView));
        setConversationGaps(data.gapCount || 0);
        setFiles(data.files || []);
        setDirectories(data.directories || []);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError('Failed to fetch directory contents');
      console.error(err);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const fetchFileContent = async (filePath: string) => {
    contentRequest.current?.abort();
    const controller = new AbortController();
    contentRequest.current = controller;
    setContentLoading(true);
    setContentError(null);
    try {
      if (!/\.(md|txt|json|jsonl|csv|ya?ml)$/i.test(filePath)) {
        setFileContent({ assetURL: '/api/assets/' + filePath.split('/').map(encodeURIComponent).join('/'), image: /\.(png|jpe?g|gif|webp)$/i.test(filePath) });
        return;
      }
      const encodedPath = encodeURIComponent(filePath);
      const presentationQuery = filePath.startsWith('raw/') ? `?presentation=${presentation}` : '';
      const response = await fetch(`/api/files/${encodedPath}${presentationQuery}`, { signal: controller.signal });
      const data = await response.json();
      if (controller.signal.aborted) return;

      if (!response.ok || data.error) {
        setContentError(data.error || 'This file could not be opened.');
      } else {
        setFileContent(data);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setContentError('Failed to fetch file content');
      console.error(err);
    } finally {
      if (!controller.signal.aborted) setContentLoading(false);
    }
  };

  useEffect(() => {
    void fetchDirectory(path);
    return () => directoryRequest.current?.abort();
  }, [path, refreshKey, presentation]);

  useEffect(() => () => {
    directoryRequest.current?.abort();
    contentRequest.current?.abort();
  }, []);

  // The sidebar can ask for a specific note; open it once the file is known.
  useEffect(() => {
    if (!openFile) return;
    const match = files.find((file) => file.relativePath === openFile);
    if (match) handleFileClick(match);
    else handleFileClick({ name: openFile.split('/').pop() || openFile, path: openFile, relativePath: openFile, size: 0, mtime: Date.now() });
    onOpenedFile?.();
  }, [openFile, files]);

  const openDirectory = (dir: DirectoryItem) => {
    contentRequest.current?.abort();
    onPathChange(dir.relativePath);
    setSelectedFile(null);
    setFileContent(null);
  };

  const handleFileClick = (file: FileItem, expand?: boolean, opener?: HTMLElement) => {
    if (expand !== undefined) setPanelExpanded(expand, opener);
    if (expand && selectedFile?.relativePath === file.relativePath) return;
    setNoteMessage(null);
    setSelectedFile(file);
    setFileContent(null);
    void fetchFileContent(file.relativePath);
  };

  const handleBreadcrumbClick = (index: number) => {
    handleClosePanel();
    if (index < 0) { onPathChange(''); return; }
    const parts = path.split('/').filter(p => p);
    onPathChange(parts.slice(0, index + 1).join('/'));
  };

  const handleClosePanel = () => {
    setPanelExpanded(false);
    contentRequest.current?.abort();
    setSelectedFile(null);
    setFileContent(null);
    setContentError(null);
    onClosePreview?.();
  };

  const handleNoteChanged = (message: string, nextPath?: string) => {
    setNoteMessage(message);
    onChanged?.();
    if (nextPath && nextPath !== selectedFile?.relativePath) {
      // Archive/restore moved the file: follow it instead of showing a stale path.
      const parts = nextPath.split('/');
      const folder = parts.slice(0, -1).join('/');
      const name = parts[parts.length - 1];
      onPathChange(folder);
      setSelectedFile({ name, path: nextPath, relativePath: nextPath, size: 0, mtime: Date.now() });
      void fetchFileContent(nextPath);
    } else if (selectedFile) {
      void fetchFileContent(selectedFile.relativePath);
    }
    void fetchDirectory(path);
  };

  const deleteSelectedFile = async () => {
    if (!selectedFile || !confirm('Move this file to Recently Deleted? You can restore it later.')) return;
    try {
      const response = await fetch('/api/vault', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'trash', args: { path: selectedFile.relativePath } }) });
      const data = await response.json(); if (!response.ok || data.error) throw Error(data.error || 'This file could not be deleted.');
      handleClosePanel(); onChanged?.(); void fetchDirectory(path);
    } catch (error) { setContentError(error instanceof Error ? error.message : 'This file could not be deleted.'); }
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'md':
      case 'markdown':
      case 'txt':
        return <FileText className="w-4 h-4 text-blue-500" />;
      case 'js':
      case 'ts':
      case 'jsx':
      case 'tsx':
      case 'py':
      case 'java':
      case 'cpp':
      case 'c':
      case 'go':
      case 'rs':
      case 'php':
      case 'rb':
        return <FileCode className="w-4 h-4 text-yellow-500" />;
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif':
      case 'svg':
      case 'webp':
        return <FileImage className="w-4 h-4 text-green-500" />;
      case 'pdf':
        return <File className="w-4 h-4 text-red-500" />;
      case 'zip':
      case 'tar':
      case 'gz':
      case 'rar':
      case '7z':
        return <FileArchive className="w-4 h-4 text-orange-500" />;
      case 'mp4':
      case 'mov':
      case 'avi':
      case 'mkv':
      case 'webm':
        return <FileVideo className="w-4 h-4 text-purple-500" />;
      case 'mp3':
      case 'wav':
      case 'flac':
      case 'aac':
        return <FileAudio className="w-4 h-4 text-pink-500" />;
      default:
        return <File className="w-4 h-4 text-gray-500" />;
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-AU', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const vaultName = info?.name || 'Vault';
  const breadcrumbs = path ? [vaultName, ...path.split('/').filter(p => p)] : [vaultName];
  const isEmpty = !loading && !error && directories.length === 0 && files.length === 0 && path === '';

  return (
    <div className="flex h-full min-h-0 min-w-0">
      {!detailOnly && <div className="flex-1 min-w-0 flex flex-col">
        {/* Breadcrumbs */}
        <div className="px-4 py-2 border-b border-border bg-surface-variant/50">
          <div className="flex items-center flex-wrap gap-y-1 text-sm">
            {breadcrumbs.map((crumb, index) => (
              <div key={index} className="flex items-center">
                {index > 0 && <ChevronRight className="w-3 h-3 mx-1 text-on-surface-variant" />}
                <button
                  onClick={() => handleBreadcrumbClick(index - 1)}
                  className={`px-2 py-1 rounded hover:bg-hover transition-colors ${
                    index === breadcrumbs.length - 1
                      ? 'font-medium text-on-surface'
                      : 'text-on-surface-variant'
                  }`}
                >
                  {crumb}
                </button>
              </div>
            ))}
            {onPresentationChange && /^raw(?:\/|$)/.test(path) && <div className="ml-auto flex gap-1" aria-label="Raw navigation">
              <button aria-pressed={presentation === 'conversations'} onClick={() => onPresentationChange('conversations')} className={`rounded px-2 py-1 text-xs ${presentation === 'conversations' ? 'bg-active text-primary' : 'hover:bg-hover'}`}>Daily conversations</button>
              <button aria-pressed={presentation === 'original'} onClick={() => onPresentationChange('original')} className={`rounded px-2 py-1 text-xs ${presentation === 'original' ? 'bg-active text-primary' : 'hover:bg-hover'}`}>Original files</button>
            </div>}
          </div>
          {conversationView && <p className="mt-1 text-xs text-on-surface-variant">Conversations by message date. Original files are unchanged.{conversationGaps > 0 ? ' Some older records need source review; open Original files for all saved material.' : ''}</p>}
        </div>

        <AttachmentFolders refreshKey={refreshKey} onOpenFolder={folder => {
          handleClosePanel();
          onPathChange(folder);
        }} />

        {/* File list */}
        <div className="overflow-auto flex-1 min-h-0">
          {loading ? (
            <div className="p-8 text-center">
              <LoaderCircle className="w-8 h-8 text-primary mx-auto animate-spin" />
              <p className="mt-2 text-sm text-on-surface-variant">Loading directory...</p>
            </div>
          ) : error ? (
            <div className="p-8 text-center">
              <p className="text-red-500">{error}</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {/* Directories first */}
              {directories.map((dir) => (
                <div
                  key={dir.relativePath}
                  data-vault-folder={dir.relativePath}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openDirectory(dir); } }}
                  className="px-4 py-3 hover:bg-hover cursor-pointer transition-colors flex items-center"
                  onClick={() => openDirectory(dir)}
                >
                  <Folder className="w-5 h-5 text-blue-500 mr-3" />
                  <div className="flex-1">
                    <div className="font-medium text-on-surface">{dir.name}</div>
                    <div className="text-xs text-on-surface-variant mt-0.5">
                      Folder
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-on-surface-variant" />
                </div>
              ))}

              {/* Files */}
              {files.map((file) => (
                <div
                  key={file.relativePath}
                  data-vault-file={file.relativePath}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleFileClick(file, event.key === 'Enter', event.currentTarget); } }}
                  className={`px-4 py-3 hover:bg-hover cursor-pointer transition-colors flex items-center ${
                    selectedFile?.relativePath === file.relativePath ? 'bg-active' : ''
                  }`}
                  onClick={() => handleFileClick(file, false)}
                  onDoubleClick={event => handleFileClick(file, true, event.currentTarget)}
                >
                  <div className="mr-3">
                    {getFileIcon(file.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-on-surface truncate">{file.name}</div>
                    <div className="text-xs text-on-surface-variant mt-0.5 flex items-center space-x-3">
                      <span>{formatDate(file.mtime)}</span>
                      <span>•</span>
                      <span>{file.conversation ? `${file.messageCount} messages` : formatSize(file.size)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {directories.length === 0 && files.length === 0 && !isEmpty && (
                <div className="p-8 text-center">
                  <FolderOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-on-surface-variant">This folder is empty</p>
                  <button
                    onClick={onNewNote}
                    className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-dark"
                  >
                    <Plus className="w-4 h-4" /> Add to memory here
                  </button>
                </div>
              )}
            </div>
          )}

          {/* First-run empty state: bring existing memory first, then start fresh. */}
          {isEmpty && (
            <div className="p-8 text-center max-w-md mx-auto">
              <EmptyVaultIllustration />
              <h2 className="mt-4 text-lg font-medium text-on-surface">Your Vault is ready</h2>
              <p className="mt-1 text-sm text-on-surface-variant">Bring your existing AI conversations with you, or save something you want to remember. Everything stays in readable files.</p>
              <div className="mt-5 grid gap-2 text-left">
                <button
                  onClick={() => void onImportOpenAI()}
                  disabled={importBusy}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg bg-primary text-on-primary text-sm font-medium hover:bg-primary-dark disabled:opacity-50"
                >
                  {importBusy ? <LoaderCircle className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                  <span><span className="block">1. Import OpenAI data</span><span className="block text-xs font-normal opacity-80">Choose the ZIP from ChatGPT and turn conversations into .md files</span></span>
                </button>
                <button
                  onClick={onNewNote}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border text-sm font-medium hover:bg-hover"
                >
                  <Plus className="w-5 h-5 text-primary" /> <span>2. Add your first memory</span>
                </button>
                <button
                  onClick={() => void runDesktopAction('reveal')}
                  disabled={!info?.root}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border text-sm font-medium hover:bg-hover disabled:opacity-50"
                >
                  <ExternalLink className="w-5 h-5 text-primary" /> <span>3. Add files in Finder…</span>
                </button>
              </div>
              <p className="mt-3 text-xs text-on-surface-variant">Saved in <span className="font-mono">{info?.root || 'your folder'}</span>. The import copies conversations into your Vault; it does not change the OpenAI export.</p>
              {importMessage && <p role="status" className="mt-2 text-xs text-primary">{importMessage}</p>}
              {desktopMessage && <p role="status" className="mt-2 text-xs text-on-surface-variant">{desktopMessage}</p>}
            </div>
          )}
        </div>
      </div>}

      {/* Detail panel: the selected note, with its own contextual actions. */}
      {selectedFile && <>
        {panelExpanded && <div key="preview-backdrop" className="fixed inset-0 z-40 bg-black/50" onClick={() => setPanelExpanded(false)} aria-hidden="true" />}
        <div key="preview-panel" ref={panelRef} data-file-preview={selectedFile.relativePath} data-expanded={panelExpanded ? 'true' : 'false'}
          role={panelExpanded ? 'dialog' : undefined} aria-modal={panelExpanded || undefined}
          aria-label={panelExpanded ? `Read ${selectedFile.name}` : undefined} tabIndex={panelExpanded ? -1 : undefined}
          className={`${panelExpanded ? 'fixed inset-3 sm:inset-6 z-50 rounded-xl border shadow-2xl' : detailOnly ? 'w-full min-w-0' : 'w-[26rem] max-w-[45%] border-l'} min-h-0 border-border bg-surface flex flex-col flex-shrink-0`}>
          <div className="shrink-0 p-3 border-b border-border flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-on-surface truncate">{detailOnly && typeof fileContent?.frontmatter?.title === 'string' && fileContent.frontmatter.title.trim() ? fileContent.frontmatter.title : selectedFile.name}</h2>
              <details className="mt-1 text-xs text-on-surface-variant"><summary className="cursor-pointer">File details</summary><p className="mt-1 break-all font-mono">{selectedFile.relativePath}</p></details>
              {noteMessage && <p role="status" className="text-[11px] text-primary mt-0.5">{noteMessage}</p>}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button ref={expandButton} onClick={event => setPanelExpanded(!panelExpanded, event.currentTarget)}
                aria-label={panelExpanded ? 'Collapse preview' : 'Expand preview'} title={panelExpanded ? 'Collapse preview' : 'Expand preview'}
                className="rounded p-2 text-on-surface-variant hover:bg-hover hover:text-on-surface">
                {panelExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
              <button onClick={handleClosePanel} className="text-xs text-on-surface-variant hover:text-on-surface px-2 py-1 rounded hover:bg-hover" title="Close memory">
                Close
              </button>
            </div>
          </div>

          <div data-reader-scroll tabIndex={0} aria-label="Memory content" className="min-h-0 flex-1 overflow-auto overscroll-contain p-4 sm:p-6">
            <div className={panelExpanded ? 'mx-auto w-full max-w-5xl' : undefined}>
            {contentLoading ? (
              <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                <LoaderCircle className="w-4 h-4 animate-spin" /> Loading memory…
              </div>
            ) : contentError ? (
              <p role="alert" className="text-sm text-red-500">{contentError}</p>
            ) : fileContent ? (
              fileContent.assetURL ? (
                fileContent.image ? <img src={fileContent.assetURL} alt={selectedFile.name} className="max-w-full h-auto" /> :
                <div className="text-sm"><p>This file stays in your folder. Open it with your usual app.</p><button onClick={() => void runDesktopAction('reveal', selectedFile.relativePath)} className="mt-2 text-primary underline">Open folder</button></div>
              ) : fileContent.metadataError ? (
                <>
                  <p role="status" className="mb-4 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                    {fileContent.metadataError}
                  </p>
                  <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-on-surface">
                    {fileContent.rawContent ?? fileContent.content}
                  </pre>
                </>
              ) : fileContent.conversation ? <div data-daily-conversation={fileContent.date}>
                <h1 className="mb-2 text-2xl font-semibold">{fileContent.title}</h1>
                <p className="mb-4 text-xs text-on-surface-variant">{fileContent.date} · {fileContent.timeZone}</p>
                {fileContent.provisionalTitle && <p role="status" className="mb-3 text-xs text-on-surface-variant">Original chat title is unavailable; this title is provisional.</p>}
                {fileContent.unknownAssistantChannels > 0 && <p role="status" className="mb-3 text-xs text-on-surface-variant">This older export did not preserve assistant channels. Saved answers are shown without certifying them as final-only.</p>}
                {fileContent.messages.map((message: any) => <section key={message.eventId} className="mb-5 border-t border-border pt-4">
                  <h2 className="mb-2 text-sm font-semibold">{message.role === 'user' ? 'You' : 'Assistant'} · {new Intl.DateTimeFormat('en-GB', { timeZone: fileContent.timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(message.recordedAt))}</h2>
                  <MarkdownRenderer content={message.content} sourcePath={message.sourcePath} />
                </section>)}
              </div> : <MarkdownRenderer content={(detailOnly ? fileContent.displayContent : undefined) ?? fileContent.content ?? ''} sourcePath={selectedFile.relativePath} />
            ) : null}
            </div>
          </div>

          {fileContent?.conversation && !contentLoading && !contentError && <details className="border-t border-border p-3 text-xs text-on-surface-variant"><summary className="cursor-pointer">Original sources</summary><p className="mt-2">This daily view is read-only. Edit, archive or restore the original file.</p>{fileContent.sourcePaths.map((source: string) => <button key={source} onClick={() => onOpenOriginal?.(source)} className="mt-2 block break-all text-left text-primary underline">{source}</button>)}</details>}
          {contentError && <button onClick={() => void fetchFileContent(selectedFile.relativePath)} className="border-t border-border p-3 text-xs text-primary">Refresh conversation</button>}
          {fileContent && typeof fileContent.rawContent === 'string' && !contentLoading && !contentError && (
            <NoteActions
              path={selectedFile.relativePath}
              rawContent={fileContent?.rawContent || ''}
              onChanged={handleNoteChanged}
              onDeleted={() => { handleClosePanel(); onChanged?.(); void fetchDirectory(path); }}
              simple={detailOnly && !fileContent.metadataError}
            />
          )}
          {fileContent?.assetURL && !contentLoading && <section className="flex flex-wrap gap-2 border-t border-border p-3"><button onClick={() => void runDesktopAction('reveal', selectedFile.relativePath)} className="rounded-lg border border-border px-3 py-2 text-xs">Open folder</button><button onClick={() => void deleteSelectedFile()} className="ml-auto rounded-lg px-3 py-2 text-xs text-red-600">Delete</button></section>}
        </div>
      </>}
    </div>
  );
}

function EmptyVaultIllustration() {
  return (
    <div className="mx-auto w-14 h-14 rounded-lg bg-surface-variant flex items-center justify-center">
      <FileText className="w-7 h-7 text-primary" />
    </div>
  );
}
