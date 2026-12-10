import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { conversationPresentation, conversationDocument } from '../lib/conversation-view.mjs';
import { recentFiles } from '../lib/recent-files.mjs';
import { scanContentFiles } from '../lib/content-view.mjs';
import { searchSectionFiles } from '../lib/search-scope.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const transcript = (id, messages) => `<!-- personal-vault-codex-session:${hash(id)} -->\n# Codex conversation\n\nSession: ${JSON.stringify(id)}\n` + messages.map(([role, turnId, content]) => `\n<!-- personal-vault-codex-event:${hash(JSON.stringify([id, turnId, role, content]))} -->\n## ${role} — 2026-12-10T00:00:00Z\n\nProvenance: ${JSON.stringify({ turnId, contentSha256: hash(content) })}\n\n${content}\n`).join('');
const reference = '## Referenced ChatGPT conversation:\nQZREFERENCEONLYZQ';
const maintenance = 'Consolidate the supplied rollout summaries into `memory_summary.md`\nQZMAINTENANCEZQ';
const reply = '<send_user_message_question_reply>\n[{"questionItemId":"fixture","question":"How long?","answer":"QZHUMANANSWERZQ Six months — полгода"}]\n</send_user_message_question_reply>';
const sourcePath = n => `raw/2026-12-10-codex-${n.toString(16).padStart(16,'0')}.md`;
function fixture(entries) {
  const sources = new Map(entries), modified = new Map(), reads = [];
  const list = async folder => ({ items: folder ? [] : [...sources].map(([path, source]) => ({ path, kind: 'file', sizeBytes: Buffer.byteLength(source), modifiedAt: modified.get(path) || '2026-12-10T00:00:00Z' })) });
  const read = async path => { reads.push(path); return { rawContent: sources.get(path), content: sources.get(path), frontmatter: {}, stats: { size: sources.get(path).length, mtime: 1 } }; };
  return { sources, modified, reads, list, read };
}

test('new service envelopes stay out of Recent, Memory and ordinary search; Files retains originals', async () => {
  const entries = Array.from({length:55},(_,i)=>[sourcePath(i),transcript(`service-${i}`,[['user','auto',i%2 ? reference : maintenance],['assistant','auto','QZAUTOREPLYZQ']])]);
  entries.push([sourcePath(99),transcript('owner',[['user','real','QZREALQUESTIONZQ'],['assistant','real','QZREALANSWERZQ']])]);
  const f=fixture(entries), before=[...f.sources];
  assert.deepEqual((await recentFiles(f.list,50,{ordinary:true,readFile:f.read})).items.map(i=>i.path),[sourcePath(99)]);
  assert.deepEqual((await scanContentFiles(f.list,f.read)).items.map(i=>i.path),[sourcePath(99)]);
  for(const scope of ['recent','memory'])for(const query of ['QZMAINTENANCEZQ','QZREFERENCEONLYZQ','QZAUTOREPLYZQ'])assert.equal((await searchSectionFiles(f.list,f.read,query,{scope})).total,0);
  assert.equal((await searchSectionFiles(f.list,f.read,'QZMAINTENANCEZQ',{scope:'all'})).total,28);
  assert.deepEqual([...f.sources],before);
});

test('real answer envelopes and same-turn dialogue survive a context wrapper in either order', () => {
  for(const messages of [
    [['user','same',reference],['user','same',reply],['user','same','A genuine six-month request.'],['assistant','same','## Referenced ChatGPT conversation:\nQZGENUINEANSWERZQ']],
    [['user','same',reply],['user','same',reference],['assistant','same','QZGENUINEANSWERZQ']],
  ]) {
    const view=conversationPresentation(transcript('mixed',messages));
    assert.equal(view.serviceOnly,false);assert.match(view.content,/QZHUMANANSWERZQ/);assert.match(view.content,/QZGENUINEANSWERZQ/);assert.doesNotMatch(view.content,/QZREFERENCEONLYZQ|Provenance:/);
    assert.doesNotMatch(view.title,/Referenced ChatGPT/);
  }
});

test('cross-file classification hides paired service answers inside a mixed source', async () => {
  const f=fixture([
    [sourcePath(1),transcript('split',[['user','auto',maintenance]])],
    [sourcePath(2),transcript('split',[['user','real',reply],['assistant','real','QZOWNERREPLYZQ'],['assistant','auto','QZPAIREDSERVICEZQ']])],
  ]);
  for(const scope of ['recent','memory']) {
    assert.equal((await searchSectionFiles(f.list,f.read,'QZPAIREDSERVICEZQ',{scope})).total,0);
    assert.equal((await searchSectionFiles(f.list,f.read,'QZHUMANANSWERZQ',{scope})).total,1);
  }
  assert.equal((await recentFiles(f.list,50,{ordinary:true,readFile:f.read})).items[0].conversationPreview,'QZOWNERREPLYZQ');
});

test('a related-file edit reclassifies cached replies without changing their source', async () => {
  const f=fixture([[sourcePath(1),transcript('changing',[['user','turn','QZGENUINEINPUTZQ']])],[sourcePath(2),transcript('changing',[['assistant','turn','QZPAIREDANSWERZQ']])]]);
  assert.equal((await recentFiles(f.list,50,{ordinary:true,readFile:f.read})).total,2);
  const unchanged=f.sources.get(sourcePath(2));
  f.sources.set(sourcePath(1),transcript('changing',[['user','turn',maintenance]]));f.modified.set(sourcePath(1),'2026-12-10T00:01:00Z');
  assert.equal((await recentFiles(f.list,50,{ordinary:true,readFile:f.read})).total,0);
  assert.equal(f.sources.get(sourcePath(2)),unchanged);
});

test('opening a preview rechecks known sibling evidence and preserves raw source bytes', async () => {
  const source=transcript('preview',[['user','real',reply],['assistant','auto','QZPREVIEWSERVICEZQ']]);
  const f=fixture([[sourcePath(1),transcript('preview',[['user','auto',maintenance]])],[sourcePath(2),source]]);
  await scanContentFiles(f.list,f.read);
  const first=await conversationDocument(sourcePath(2),f.read);
  assert.equal(first.document.rawContent,source);assert.match(first.view.content,/QZHUMANANSWERZQ/);assert.doesNotMatch(first.view.content,/QZPREVIEWSERVICEZQ/);
  f.sources.set(sourcePath(1),transcript('preview',[['user','auto','A genuine revised input.']]));
  assert.match((await conversationDocument(sourcePath(2),f.read)).view.content,/QZPREVIEWSERVICEZQ/,'changed sibling evidence must be read before a preview');
  assert.equal(f.sources.get(sourcePath(2)),source);
});

test('corrupt and unknown sources remain visible; size and topic words do not decide', async () => {
  const broken=transcript('bad',[['user','turn',maintenance]]).replace('QZMAINTENANCEZQ','QZEDITEDCONTENTZQ');
  assert.equal(conversationPresentation(broken),null);
  const ordinary='# Owner note\nConsolidate the supplied rollout summaries into `memory_summary.md` — explain this wording.';
  const f=fixture([[sourcePath(1),broken],[sourcePath(2),ordinary],[sourcePath(3),transcript('short',[['user','real','How do I connect Wi-Fi?']])]]);
  assert.equal((await recentFiles(f.list,50,{ordinary:true,readFile:f.read})).total,3);
});

test('preview-cache eviction does not lose known split-file service provenance', async () => {
  const entries=[[sourcePath(0),transcript('eviction',[['user','auto',maintenance]])]];
  for(let i=1;i<=512;i++)entries.push([sourcePath(i),transcript(`other-${i}`,[['user','real',`Owner note ${i}.`]])]);
  entries.push([sourcePath(999),transcript('eviction',[['user','real',reply],['assistant','auto','QZEVICTEDSERVICEZQ']])]);
  const f=fixture(entries);await scanContentFiles(f.list,f.read);
  const {view}=await conversationDocument(sourcePath(999),f.read);
  assert.match(view.content,/QZHUMANANSWERZQ/);assert.doesNotMatch(view.content,/QZEVICTEDSERVICEZQ/);
});
