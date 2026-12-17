// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { cmsProxy } from './integrations/cms-proxy.mjs';

// The public address (sitemap, RSS, canonical URLs, share images, the form origin check). Set
// SITE_URL once the domain is bought; until then a Vercel build uses the project's own
// *.vercel.app address.
const SITE_URL =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  'https://thegloballedger.example';
// Vercel sets VERCEL during its builds. Elsewhere the site builds as a plain Node server.
const ON_VERCEL = Boolean(process.env.VERCEL);
// The Payload CMS (cms/). Its admin panel and API appear on the site at /admin and /cms-api.
const CMS_URL = process.env.PAYLOAD_URL || 'http://localhost:3000';

// Published pieces' slugs, old slugs and dates, for redirects and the sitemap. A build without the
// CMS (e.g. `astro dev` before the CMS is up) goes on without them.
/** @returns {Promise<{ slug: string, title?: string | null, previousSlugs?: string[] | null, pubDate: string, updated?: string | null }[]>} */
async function fetchPieces(params = {}) {
  const q = new URLSearchParams({ 'where[_status][equals]': 'published', limit: '1000', depth: '0', ...params });
  const res = await fetch(`${CMS_URL.replace(/\/$/, '')}/cms-api/articles?${q}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`status ${res.status}`);
  return (await res.json()).docs ?? [];
}
let pieces = [];
/** Slugs of pieces translated into Hindi; null when unknown. */
let hindi = null;
try {
  const [all, hi] = await Promise.all([fetchPieces(), fetchPieces({ locale: 'hi', 'fallback-locale': 'none' })]);
  pieces = all;
  hindi = new Set(hi.filter((p) => p.title).map((p) => p.slug));
} catch (err) {
  console.warn(`[config] No redirects or sitemap dates: could not list pieces from the CMS (${err.message}).`);
}

// A piece whose slug changed keeps its old address: /articles/<old>/ redirects (308) to the new one,
// in both languages. The CMS records old slugs in previousSlugs.
const current = new Set(pieces.map((p) => p.slug));
/** @type {Record<string, { status: 301 | 308, destination: string }>} */
const redirects = {};
for (const p of pieces) {
  for (const old of p.previousSlugs ?? []) {
    if (!old || current.has(old)) continue;
    for (const base of ['/articles/', '/hi/articles/']) redirects[`${base}${old}/`] = { status: 308, destination: `${base}${p.slug}/` };
  }
}

// Sitemap <lastmod>: when each piece last changed.
const lastmod = new Map(pieces.map((p) => [p.slug, new Date(p.updated || p.pubDate)]));

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  redirects,
  // Pages are pre-built at build time; only login, signup, account and /api/* run on the server.
  // On Vercel they become serverless functions; scripts/postbuild.mjs then routes /admin and
  // /cms-api to the CMS project.
  adapter: ON_VERCEL ? vercel() : node({ mode: 'standalone' }),
  // English at /, Hindi at /hi/. Pages read the language with langOf(Astro) (src/lib/i18n.ts).
  i18n: {
    locales: ['en', 'hi'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  security: {
    // Rejects form posts from other sites (CSRF). The server only trusts these hosts, so the
    // origin check knows its own address.
    checkOrigin: true,
    allowedDomains: [
      { hostname: 'localhost' },
      { hostname: '127.0.0.1' },
      { hostname: new URL(SITE_URL).hostname, protocol: 'https' },
    ],
  },
  integrations: [
    sitemap({
      // Leaves out private pages, search results and newsletter pages (all noindex), and Hindi
      // pages of untranslated pieces (they show the English text and are marked noindex).
      filter: (page) => {
        if (/\/(account|login|signup|forgot|reset|admin|preview|search|newsletter)\//.test(page)) return false;
        const hiSlug = page.match(/\/hi\/articles\/([^/]+)\/$/)?.[1];
        return !(hiSlug && hindi && !hindi.has(hiSlug));
      },
      serialize(item) {
        const slug = item.url.match(/\/articles\/([^/]+)\/$/)?.[1];
        const date = slug && lastmod.get(slug);
        return date && !Number.isNaN(date.valueOf()) ? { ...item, lastmod: date.toISOString() } : item;
      },
      i18n: { defaultLocale: 'en', locales: { en: 'en-GB', hi: 'hi-IN' } },
    }),
  ],
  vite: {
    // Dev: /admin and /cms-api are forwarded to Payload. In production a reverse proxy does the
    // same (deploy/Caddyfile).
    plugins: [tailwindcss(), cmsProxy(CMS_URL)],
    // Bundled up front so the dev server never serves a stale copy when a map first loads.
    optimizeDeps: { include: ['maplibre-gl'] },
  },
});
