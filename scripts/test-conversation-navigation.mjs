import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { loadConversationNavigation,conversationDirectory,readDailyConversation } from '../lib/conversation-navigation.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
function fixture(){
 const docs=new Map(),groups=[];
 for(const [date,id,title,content] of [['2026-09-30','a','Same','First\n'],['2026-10-01','b','Same','Second'],['2026-12-09','c','Привет','Saved multilingual text.']]){
  const source='Header\n\n'+content+'\nTrailer';const p=`raw/old-${id}.md`;docs.set(p,source);
  const key=hash(id);groups.push({id:key,title,date,path:`raw/${date.replaceAll('-','/')}/${title} (${key.slice(0,12)}).md`,titleBasis:'saved-export-title',messages:[{sourcePath:p,sourceSha256:hash(source),contentStart:8,contentEnd:8+content.length,contentSha256:hash(content),recordedAt:date+'T00:00:00Z',role:'user',eventId:key,dateBasis:'source-message-time'}]});
 }
 const index={kind:'daily-conversation-index',schemaVersion:1,timeZone:'Australia/Sydney',builtAt:'2026-12-09T00:00:00Z',groups,sources:[],gaps:[],counts:{}};
 index.contentSha256=hash(JSON.stringify([groups,index.sources,index.gaps,index.timeZone]));docs.set('indexes/conversations/index.json',JSON.stringify(index));
 const reads=[];const read=async p=>{reads.push(p);if(!docs.has(p))throw Error('ENOENT: no such file');return {content:docs.get(p)}};return {docs,index,reads,read};
}
test('year/month/day browsing exposes named chats across all months without copying originals',async()=>{
 const f=fixture(),i=await loadConversationNavigation(f.read);
 assert.deepEqual(conversationDirectory(i,'raw/2026').directories.map(x=>x.name),['12','10','09']);
 assert.deepEqual(conversationDirectory(i,'raw/2026/12').directories.map(x=>x.name),['09']);
 const day=conversationDirectory(i,'raw/2026/12/09');assert.equal(day.files[0].name,'Привет');assert.equal(day.files[0].messageCount,1);assert.equal(day.conversationView,true);
 assert.equal(conversationDirectory(i,'structured'),null);assert.equal(conversationDirectory(i,'raw/2026/12/09/other'),null);
 assert.deepEqual(f.reads,['indexes/conversations/index.json']);
});
test('opening one chat fetches only its sources, preserves exact text and disables virtual file editing',async()=>{
 const f=fixture(),i=await loadConversationNavigation(f.read);const c=await readDailyConversation(i,i.groups[0].path,f.read);
 assert.equal(c.messages[0].content,'First\n');assert.deepEqual(c.sourcePaths,['raw/old-a.md']);assert.equal(c.rawContent,undefined);assert.equal(c.conversation,true);assert.deepEqual(f.reads,['indexes/conversations/index.json','raw/old-a.md']);
});
test('source edits, missing originals, bad offsets and damaged index fail clearly rather than guessing',async()=>{
 const f=fixture(),i=await loadConversationNavigation(f.read);f.docs.set('raw/old-a.md','Changed source');await assert.rejects(()=>readDailyConversation(i,i.groups[0].path,f.read),/changed after indexing/);
 f.docs.delete('raw/old-b.md');await assert.rejects(()=>readDailyConversation(i,i.groups[1].path,f.read),/ENOENT/);
 i.groups[2].messages[0].contentEnd--;await assert.rejects(()=>readDailyConversation(i,i.groups[2].path,f.read),/integrity/);
 i.groups[0].title='Corrupted';f.docs.set('indexes/conversations/index.json',JSON.stringify(i));await assert.rejects(()=>loadConversationNavigation(f.read),/damaged/);
});
test('absent optional index falls back; access errors and escaping locators never silently fall back',async()=>{
 assert.equal(await loadConversationNavigation(async()=>{throw Error('ENOENT');}),null);
 await assert.rejects(()=>loadConversationNavigation(async()=>{throw Error('Access denied');}),/Access denied/);
 const f=fixture();f.index.groups[0].messages[0].sourcePath='raw/../secret.md';await assert.rejects(()=>readDailyConversation(f.index,f.index.groups[0].path,f.read),/Invalid source locator/);
});
