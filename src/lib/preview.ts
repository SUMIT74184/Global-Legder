// Draft previews for the admin's live-preview pane. The admin panel shares the site's address, so
// its login cookie (payload-token) reaches these pages; the CMS only returns drafts to editors.
import type { AstroCookies } from 'astro';
import { cms } from './cms';
import { toArticle, type Article, type ArticleDoc } from './articles';
import type { Lang } from './i18n';

export async function getDraft(id: string | undefined, lang: Lang, cookies: AstroCookies): Promise<Article | null> {
  const token = cookies.get('payload-token')?.value;
  if (!token || !/^\d+$/.test(id ?? '')) return null;
  const q = `draft=true&depth=2&locale=${lang}`;
  const [doc, hi] = await Promise.all([
    cms<ArticleDoc>(`/cms-api/articles/${id}?${q}`, { token }),
    cms<ArticleDoc>(`/cms-api/articles/${id}?draft=true&depth=0&locale=hi&fallback-locale=none`, { token }),
  ]);
  if (!doc.ok || !doc.data?.id) return null;
  const hasHindi = !!hi.data?.title;
  // Unsaved pieces may lack required fields; fill them so the page still renders.
  const d: ArticleDoc = {
    ...doc.data,
    slug: doc.data.slug || 'draft',
    title: doc.data.title || '(untitled)',
    description: doc.data.description || '',
    type: doc.data.type || 'research',
    topic: doc.data.topic || 'geopolitics',
    pubDate: doc.data.pubDate || new Date().toISOString(),
  };
  return toArticle(d, lang === 'hi' && hasHindi ? 'hi' : 'en', hasHindi ? ['en', 'hi'] : ['en']);
}

// Shown when the draft can't be read: usually because the admin was opened on the CMS's own address
// (e.g. https://<cms>.vercel.app/admin). The preview pane then loads this page from another site, so
// the browser leaves the login cookie out, while the same link in its own tab works. A plain page,
// readable in the pane, instead of one line of text that looks blank.
export function previewUnavailable(site: URL | undefined, path: string) {
  const admin = new URL('/admin', site ?? 'http://localhost:4321').href;
  const page = new URL(path, site ?? 'http://localhost:4321').href;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Preview unavailable</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#faf9f5;color:#2a2320;font:16px/1.55 system-ui,sans-serif}main{max-width:32rem;padding:2rem}h1{font-size:1.25rem;margin:0 0 .75rem}a{color:#b35a3c;font-weight:600}li{margin:.35rem 0}</style></head>
<body><main><h1>The preview can't see your sign-in here</h1>
<p>Live preview shows drafts only when the admin panel is opened on the site's own address:</p>
<ul><li><a href="${admin}" target="_blank" rel="noopener">Open the admin at ${admin}</a>, sign in, and open this piece again.</li>
<li>Or <a href="${page}" target="_blank" rel="noopener">open this preview in its own tab</a>.</li></ul></main></body></html>`;
  return new Response(html, { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
