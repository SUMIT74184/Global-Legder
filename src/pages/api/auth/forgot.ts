import type { APIRoute } from 'astro';
import { cms } from '../../../lib/cms';

export const prerender = false;

// Always answers "sent" for a valid-looking email, so the form can't be used to find out who
// has an account. The CMS emails the link (cms/src/collections/Users.ts).
export const POST: APIRoute = async ({ request, redirect }) => {
  const form = await request.formData();
  const email = String(form.get('email') ?? '').trim();
  if (!email) return redirect('/forgot/?state=missing', 303);

  const res = await cms('/cms-api/users/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
  return redirect(`/forgot/?state=${res.ok || res.status < 500 ? 'sent' : 'error'}`, 303);
};
