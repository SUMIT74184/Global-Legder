import type { APIRoute } from 'astro';
import { cms } from '../../../lib/cms';

export const prerender = false;

// Newsletter sign-up from components/Subscribe.astro. The CMS stores it as "pending" and emails a
// confirmation link (cms/src/collections/Subscribers.ts). The form's script asks for JSON and shows
// the result in place; without JS the browser is sent on to /newsletter/.
export const POST: APIRoute = async ({ request, redirect }) => {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (state: 'sent' | 'invalid' | 'error') =>
    wantsJson
      ? Response.json({ state }, { status: state === 'sent' ? 200 : state === 'invalid' ? 400 : 502 })
      : redirect(`/newsletter/?state=${state}`, 303);

  const form = await request.formData();
  // A bot filled the hidden honeypot field: answer as if it worked, store nothing.
  if (String(form.get('website') ?? '')) return reply('sent');

  const email = String(form.get('email') ?? '').trim();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply('invalid');

  try {
    const res = await cms('/cms-api/subscribers/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email, lang: form.get('lang'), source: form.get('source') }),
    });
    return reply(res.ok ? 'sent' : res.status === 400 ? 'invalid' : 'error');
  } catch {
    return reply('error');
  }
};
