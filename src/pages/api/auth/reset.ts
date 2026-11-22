import type { APIRoute } from 'astro';
import { setSession, type User } from '../../../lib/auth';
import { cms } from '../../../lib/cms';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const form = await request.formData();
  const token = String(form.get('token') ?? '');
  const password = String(form.get('password') ?? '');
  const back = (error: string) => redirect(`/reset/?error=${error}&token=${encodeURIComponent(token)}`, 303);

  if (password.length < 8) return back('short');
  if (password !== String(form.get('confirm') ?? '')) return back('mismatch');

  // Payload checks the token, sets the password and signs the user in.
  const res = await cms<{ token?: string; exp?: number; user?: User }>('/cms-api/users/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, password }),
  });
  if (!res.ok) return redirect('/reset/?error=expired', 303);
  if (!res.data.token) return redirect('/login/', 303);

  setSession(cookies, res.data.token, res.data.exp);
  return redirect('/account/?msg=password', 303);
};
