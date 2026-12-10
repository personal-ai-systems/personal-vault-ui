import { NextRequest } from 'next/server';
import { vaultName, vaultRoot, desktopRequest } from '@/lib/desktop';

// Only reached through the token-checked proxy, so the absolute folder path is
// never exposed to an unauthenticated caller.
export async function GET() {
  const root = vaultRoot();
  return Response.json({ root: root ?? null, name: root ? vaultName() : null, desktop: Boolean(process.send), mcpEndpoint: process.env.PERSONAL_VAULT_MCP_URL || null, appVersion: process.env.PERSONAL_VAULT_APP_VERSION || null });
}

export async function POST(request: NextRequest) {
  const { action, path } = await request.json().catch(() => ({ action: null }));
  if (action === 'reveal') {
    if (path !== undefined && typeof path !== 'string') return Response.json({ error: 'Choose a relative Vault path.' }, { status: 400 });
    // The desktop process validates containment and every path component before
    // revealing a selected item. An omitted path retains the root-folder action.
    const ok = desktopRequest({ type: 'vault:reveal', path: path ?? '' });
    return Response.json({ ok, reason: ok ? null : 'Desktop actions are only available in the Personal Vault app.' });
  }
  if (action === 'choose') {
    const ok = desktopRequest({ type: 'vault:choose' });
    return Response.json({ ok, reason: ok ? null : 'Desktop actions are only available in the Personal Vault app.' });
  }
  return Response.json({ error: 'Unsupported action' }, { status: 400 });
}
