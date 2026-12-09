// Optional, read-only navigation over shared source-linked daily locators.
// All reads use the existing generic Vault adapter; no direct filesystem API.
import { createHash } from 'node:crypto';
const INDEX = 'indexes/conversations/index.json';
const hash = x => createHash('sha256').update(x).digest('hex');
const safePath = p => typeof p === 'string' && p.startsWith('raw/') && !p.includes('\\') && !p.includes('\0') && !p.split('/').some(s=>s === '..' || s.startsWith('.') || s.endsWith('.assets'));
export async function loadConversationNavigation(read) {
  let doc;
  try { doc = await read(INDEX); }
  catch(e) {
    // The generic MCP adapter does not preserve errno. Only a known missing
    // file is an absent optional index; a denied/corrupt index stays an error.
    if (/ENOENT|no such file/i.test(e.message)) return null;
    throw e;
  }
  const index = JSON.parse(doc.content);
  if (index.kind !== 'daily-conversation-index' || index.schemaVersion !== 1 || !Array.isArray(index.groups) || !Array.isArray(index.sources)
    || hash(JSON.stringify([index.groups,index.sources,index.gaps,index.timeZone])) !== index.contentSha256) throw Error('Daily conversation navigation is damaged. Open Original files to inspect sources.');
  for (const g of index.groups) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g.date) || !/^[a-f0-9]{64}$/.test(g.id) || !safePath(g.path) || !g.path.startsWith(`raw/${g.date.replaceAll('-','/')}/`) || !Array.isArray(g.messages)) throw Error('Invalid daily conversation entry.');
  }
  return index;
}
export function conversationDirectory(index, folder) {
  if (!index || !/^raw(?:\/\d{4}(?:\/\d{2}(?:\/\d{2})?)?)?$/.test(folder)) return null;
  const directories = new Map(), files = [];
  for (const g of index.groups) {
    if (!g.path.startsWith(folder+'/')) continue;
    const remaining = g.path.slice(folder.length+1).split('/');
    if (remaining.length > 1) {
      const p = folder+'/'+remaining[0]; directories.set(p,{name:remaining[0],path:p,relativePath:p});
    } else files.push({name:g.title,path:g.path,relativePath:g.path,size:0,mtime:Date.parse(g.messages.at(-1)?.recordedAt||g.date),conversation:true,messageCount:g.messages.length});
  }
  return {directories:[...directories.values()].sort((a,b)=>b.name.localeCompare(a.name)),files:files.sort((a,b)=>b.mtime-a.mtime||a.name.localeCompare(b.name)),currentPath:folder,conversationView:true,indexBuiltAt:index.builtAt,counts:index.counts,gapCount:index.gaps.length,timeZone:index.timeZone};
}
export async function readDailyConversation(index, relative, read) {
  const g = index?.groups.find(x=>x.path===relative);
  if (!g) throw Error('This daily conversation is not in the current navigation. Refresh, or open Original files.');
  const sources=new Map(), messages=[];
  for (const m of g.messages) {
    if (!safePath(m.sourcePath) || !/^[a-f0-9]{64}$/.test(m.sourceSha256) || !Number.isSafeInteger(m.contentStart) || !Number.isSafeInteger(m.contentEnd) || m.contentStart<0 || m.contentEnd<m.contentStart) throw Error('Invalid source locator.');
    if (!sources.has(m.sourcePath)) {
      const doc=await read(m.sourcePath);
      if (hash(doc.content)!==m.sourceSha256) throw Error('The original conversation changed after indexing. Refresh in a moment, or open Original files.');
      sources.set(m.sourcePath,doc.content);
    }
    const content=sources.get(m.sourcePath).slice(m.contentStart,m.contentEnd);
    if (hash(content)!==m.contentSha256) throw Error('Message integrity check failed. Open the original source.');
    messages.push({role:m.role,recordedAt:m.recordedAt,content,sourcePath:m.sourcePath,eventId:m.eventId,dateBasis:m.dateBasis,channelBasis:m.channelBasis});
  }
  return {path:relative,conversation:true,title:g.title,date:g.date,timeZone:index.timeZone,messages,sourcePaths:[...sources.keys()],unknownAssistantChannels:messages.filter(m=>m.channelBasis==='not-preserved-by-exporter').length,provisionalTitle:['unavailable','first-message-preview'].includes(g.titleBasis)};
}
