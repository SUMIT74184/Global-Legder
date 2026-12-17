// /logo.png: the site mark as a 512×512 PNG, for search engines (the publisher logo in each
// piece's structured data). Drawn from public/favicon.svg at build time.
import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';

export const GET: APIRoute = () => {
  const svg = fs.readFileSync(path.join(process.cwd(), 'public', 'favicon.svg'), 'utf8');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 512 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
