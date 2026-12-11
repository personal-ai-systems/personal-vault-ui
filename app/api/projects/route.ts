import { vault, failure } from '@/lib/vault-client';
import { changeProject, projectsView } from '@/lib/projects.mjs';

export async function GET(request: Request) {
  try { return Response.json(await projectsView(vault, new URL(request.url).searchParams.get('folder') || undefined)); }
  catch (error) { return failure(error); }
}
export async function POST(request: Request) {
  try { return Response.json(await changeProject(vault, await request.json())); }
  catch (error) { return failure(error); }
}
