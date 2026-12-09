// Presentation only. Original transcripts remain readable/editable in Files.
// Unknown or malformed material stays visible; filenames alone prove nothing.
const capturePath = /(?:^|\/)\d{4}-\d{2}-\d{2}-codex-[a-f0-9]{16}\.md$/;
export const isConversationCandidate = path => capturePath.test(path) || /^raw\/\d{4}\/\d{2}\/\d{2}\/[^/]+\.md$/.test(path);
// Disposable per-reader cache; source files remain authoritative. A file edit
// invalidates its entry, and another Vault reader never inherits this cache.
const presentationCaches = new WeakMap();

function servicePrompt(text) {
  const body = text.trimStart();
  return body.startsWith('This is an app-generated request for a suggested next user message. The user did not write this message.')
    || /^## Memory Writing Agent: Phase [12]\b/.test(body)
    || /^<(?:heartbeat|codex_delegation|hook_prompt)(?:\s|>)/.test(body);
}

export function conversationPresentation(source) {
  const text = String(source ?? '');
  const header = text.match(/^<!-- personal-vault-codex-session:[a-f0-9]{64} -->\r?\n# ([^\n]+)\r?\n/);
  if (!header) return null;
  const blocks = text.split(/\n<!-- personal-vault-codex-event:[a-f0-9]{64} -->\r?\n/).slice(1);
  if (!blocks.length) return null;
  const messages = [];
  for (const block of blocks) {
    const match = block.match(/^## (user|assistant) — ([^\n]+)\r?\n\r?\n(?:Provenance: ([^\n]+)|<!-- provenance: ([^\n]+) -->)\r?\n\r?\n([\s\S]*)$/);
    if (!match) return null;
    let provenance;
    try { provenance = JSON.parse(match[3] || match[4]); } catch { return null; }
    if (typeof provenance.turnId !== 'string' || !/^[a-f0-9]{64}$/.test(provenance.contentSha256 || '')) return null;
    messages.push({ role: match[1], date: match[2], turnId: provenance.turnId, text: match[5].replace(/\n$/, '') });
  }
  const excluded = new Set(messages.filter(m => m.role === 'user' && servicePrompt(m.text)).map(m => m.turnId));
  const kept = messages.filter(m => !excluded.has(m.turnId) && !(m.role === 'assistant' && /^<heartbeat(?:\s|>)/.test(m.text.trimStart())));
  const firstUser = kept.find(m => m.role === 'user');
  return {
    serviceOnly: kept.length === 0 && excluded.size > 0,
    title: header[1] !== 'Codex conversation' ? header[1] : firstUser?.text.replace(/\s+/g, ' ').trim().slice(0, 100) || 'Conversation',
    preview: kept.at(-1)?.text.replace(/\s+/g, ' ').trim().slice(0, 200) || '',
    content: kept.map(m => `## ${m.role === 'user' ? 'You' : 'Assistant'} · ${m.date}\n\n${m.text}`).join('\n\n'),
  };
}

export async function filterServiceConversations(scan, readFile) {
  if (!readFile) return scan;
  let cache = presentationCaches.get(readFile);
  if (!cache) { cache = new Map(); presentationCaches.set(readFile, cache); }
  const candidates = scan.items.filter(item => isConversationCandidate(item.path));
  const hidden = new Set();
  let cursor = 0;
  const warnings = [...(scan.warnings || [])];
  let unreadable = 0;
  async function worker() {
    while (cursor < candidates.length) {
      const item = candidates[cursor++];
      try {
        const signature = JSON.stringify([item.modifiedAt, item.sizeBytes ?? item.size]);
        const cached = cache.get(item.path);
        let view = cached?.signature === signature ? cached.view : undefined;
        if (view === undefined) {
          const doc = await readFile(item.path);
          const parsed = conversationPresentation(doc.rawContent ?? doc.content);
          view = parsed ? { serviceOnly: parsed.serviceOnly, title: parsed.title, preview: parsed.preview } : null;
          cache.delete(item.path);
          cache.set(item.path, { signature, view });
          if (cache.size > 512) cache.delete(cache.keys().next().value);
        }
        if (view?.serviceOnly) hidden.add(item.path);
        else if (view) { item.title = view.title; item.conversationPreview = view.preview; }
      } catch { unreadable++; } // An unreadable file is retained, never hidden.
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, candidates.length) }, worker));
  if (unreadable) warnings.push(`${unreadable} conversation file(s) could not be classified and remain visible.`);
  return { ...scan, items: scan.items.filter(item => !hidden.has(item.path)), warnings, listingWarning: warnings.join(' ') || null };
}
