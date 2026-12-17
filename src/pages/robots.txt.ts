// /robots.txt: lets search engines in, keeps them out of the admin, accounts and draft previews,
// and points them to the sitemap.
import type { APIRoute } from 'astro';

const PRIVATE = ['/admin', '/cms-api/', '/api/', '/_next/', '/account/', '/login/', '/signup/', '/forgot/', '/reset/', '/preview/', '/hi/preview/'];

export const GET: APIRoute = ({ site }) =>
  new Response(
    ['User-agent: *', 'Allow: /', ...PRIVATE.map((p) => `Disallow: ${p}`), '', `Sitemap: ${new URL('/sitemap-index.xml', site)}`, ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
