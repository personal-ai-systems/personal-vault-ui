import { document, failure, vault } from '@/lib/vault-client';
import { loadConversationNavigation, readDailyConversation } from '@/lib/conversation-navigation.mjs';
export async function GET(request: Request, { params }: { params: Promise<{ path: string }> }) {
  try {
    const relative = (await params).path;
    if (new URL(request.url).searchParams.get('presentation') === 'conversations' && /^raw\/\d{4}\/\d{2}\/\d{2}\//.test(relative)) {
      const index = await loadConversationNavigation((path: string) => vault('read', { path }));
      if (index) return Response.json(await readDailyConversation(index, relative, (path: string) => vault('read', { path })));
    }
    return Response.json(await document(relative));
  } catch (error) { return failure(error); }
}
