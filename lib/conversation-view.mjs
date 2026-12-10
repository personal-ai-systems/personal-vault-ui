// Server-side presentation over Core's parser/classifier. Files retains exact
// originals; unknown, corrupt and unreadable sources are never hidden.
import { parseTranscript, classifyConversationSources, TRANSCRIPT_PARSER_VERSION, SERVICE_CLASSIFICATION_VERSION } from 'personal-vault/conversations';

const capturePath = /(?:^|\/)\d{4}-\d{2}-\d{2}-codex-[a-f0-9]{16}\.md$/;
export const isConversationCandidate = path => capturePath.test(path) || /^raw\/\d{4}\/\d{2}\/\d{2}\/[^/]+\.md$/.test(path);
const presentationCaches = new WeakMap();
const relatedPaths = new WeakMap();
const sourcesKey = Symbol('conversation sources');
const compact = text => text.replace(/\s+/g, ' ').trim();

function parsedConversation(source) {
  const text = String(source ?? ''), parsed = parseTranscript(text);
  if (!parsed?.sessionId || parsed.errors.length || !parsed.messages.length || parsed.messages.some(message => !message.validHash)) return null;
  return { ...parsed, headerTitle: /^<!--[^\n]+-->\r?\n# ([^\n]+)/.exec(text)?.[1] };
}

function sourceOf(parsed, sourcePath) {
  return { path: sourcePath, kind: parsed.format, conversationId: parsed.sessionId, messages: parsed.messages };
}

function present(parsed, relatedSources = [], sourcePath) {
  classifyConversationSources([sourceOf(parsed, sourcePath), ...relatedSources.filter(source => source.path !== sourcePath)]);
  return viewOf(parsed);
}

function viewOf(parsed) {
  const kept = parsed.messages.filter(message => !message.service);
  const firstUser = kept.find(message => message.role === 'user');
  return {
    serviceOnly: kept.length === 0 && parsed.messages.some(message => message.service),
    title: parsed.title || (parsed.headerTitle !== 'Codex conversation' ? parsed.headerTitle : null) || (firstUser ? compact(firstUser.content).slice(0, 100) : 'Conversation'),
    preview: kept.length ? compact(kept.at(-1).content).slice(0, 200) : '',
    content: kept.map(message => `## ${message.role === 'user' ? 'You' : 'Assistant'} · ${message.recordedAt || 'Time unavailable'}\n\n${message.content}`).join('\n\n'),
  };
}

export function conversationPresentation(source, { relatedSources = [], sourcePath } = {}) {
  const parsed = parsedConversation(source);
  return parsed ? present(parsed, relatedSources, sourcePath) : null;
}

export const conversationSources = scan => scan[sourcesKey] || [];

export async function filterServiceConversations(scan, readFile) {
  if (!readFile) return scan;
  let cache = presentationCaches.get(readFile);
  if (!cache) { cache = new Map(); presentationCaches.set(readFile, cache); }
  const candidates = scan.items.filter(item => isConversationCandidate(item.path));
  const parsedSources = new Map(), warnings = [...(scan.warnings || [])];
  let cursor = 0, unreadable = 0;
  async function worker() {
    while (cursor < candidates.length) {
      const item = candidates[cursor++];
      try {
        const signature = JSON.stringify([TRANSCRIPT_PARSER_VERSION, SERVICE_CLASSIFICATION_VERSION, item.modifiedAt, item.sizeBytes ?? item.size]);
        const cached = cache.get(item.path);
        let parsed = cached?.signature === signature ? cached.parsed : undefined;
        if (parsed === undefined) {
          const doc = await readFile(item.path);
          const full = parsedConversation(doc.rawContent ?? doc.content);
          // Keep bounded message previews/identities, not full transcripts.
          parsed = full ? { ...full, messages: full.messages.map(message => ({ ...message, content: compact(message.content).slice(0, 200) })) } : null;
          cache.delete(item.path); cache.set(item.path, { signature, parsed });
          if (cache.size > 512) cache.delete(cache.keys().next().value);
        }
        if (parsed) parsedSources.set(item.path, { ...parsed, messages: parsed.messages.map(message => ({ ...message })) });
      } catch { unreadable++; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, candidates.length) }, worker));
  const sources = [...parsedSources].map(([path, parsed]) => sourceOf(parsed, path));
  classifyConversationSources(sources);
  // Retain only paths for the latest collection beyond the bounded preview
  // cache, so evicting a preview cannot lose known cross-file relationships.
  const groups = new Map();
  for (const source of sources) {
    if (!groups.has(source.conversationId)) groups.set(source.conversationId, []);
    groups.get(source.conversationId).push(source.path);
  }
  relatedPaths.set(readFile, groups);
  const hidden = new Set();
  for (const item of candidates) {
    const parsed = parsedSources.get(item.path);
    if (!parsed) continue;
    const view = viewOf(parsed);
    if (view.serviceOnly) hidden.add(item.path);
    else { item.title = view.title; item.conversationPreview = view.preview; }
  }
  if (unreadable) warnings.push(`${unreadable} conversation file(s) could not be classified and remain visible.`);
  return { ...scan, items: scan.items.filter(item => !hidden.has(item.path)), warnings, listingWarning: warnings.join(' ') || null, [sourcesKey]: sources };
}

/** Recheck known sibling sources before previewing, without a broader scan. */
export async function conversationDocument(sourcePath, readFile) {
  const document = await readFile(sourcePath);
  const parsed = parsedConversation(document.rawContent ?? document.content);
  if (!parsed) return { document, view: null };
  const siblings = (relatedPaths.get(readFile)?.get(parsed.sessionId) || []).filter(path => path !== sourcePath);
  const related = [];
  for (const path of siblings) {
    try {
      const current = await readFile(path), sibling = parsedConversation(current.rawContent ?? current.content);
      if (sibling?.sessionId === parsed.sessionId) related.push(sourceOf(sibling, path));
    } catch { /* Unavailable evidence cannot suppress genuine dialogue. */ }
  }
  return { document, view: present(parsed, related, sourcePath) };
}
