import type { APIRoute } from 'astro';
import { getSession } from '../../../lib/auth';

export const prerender = false;

// Only exposes the current role needed to decide whether to show the Admin navigation link.
// Access to the CMS remains protected by Payload's server-side access rules.
export const GET: APIRoute = async ({ cookies }) => {
  const session = await getSession(cookies);
  return new Response(JSON.stringify({ role: session?.user.role ?? null }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  });
};
