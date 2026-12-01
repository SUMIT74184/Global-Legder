import type { APIRoute } from 'astro';
import { cms } from '../../../lib/cms';

export const prerender = false;

// The button on /newsletter/unsubscribe/ posts here. (A button rather than the link itself, so
// email scanners that open every link can't unsubscribe people by accident.)
export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const token = String(form.get('token') ?? '');
  try {
    const res = await cms('/cms-api/subscribers/unsubscribe', { method: 'POST', body: JSON.stringify({ token }) });
    return redirect(`/newsletter/?state=${res.ok ? 'unsubscribed' : 'invalid-link'}`, 303);
  } catch {
    return redirect('/newsletter/?state=error', 303);
  }
};
