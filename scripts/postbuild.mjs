// Runs after `astro build`:
// 1. Builds the Pagefind search index next to the built pages.
// 2. On Vercel, sends /admin, /cms-api and Next's /_next assets to the CMS project, so the admin
//    panel opens on the site's own domain (what deploy/Caddyfile does on a server). The Astro
//    adapter ignores rewrites in vercel.json, so the route is added to its output config here.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const onVercel = Boolean(process.env.VERCEL);
const site = onVercel ? '.vercel/output/static' : 'dist/client';

execFileSync('pagefind', ['--site', site], { stdio: 'inherit' });

if (onVercel) {
  const cms = (process.env.PAYLOAD_URL ?? '').replace(/\/$/, '');
  if (!/^https:\/\//.test(cms)) {
    throw new Error('Set PAYLOAD_URL to the CMS project\'s https address (e.g. https://ledger-cms.vercel.app).');
  }
  const file = '.vercel/output/config.json';
  const config = JSON.parse(fs.readFileSync(file, 'utf8'));
  // First, ahead of the trailing-slash redirects: Next serves /admin without one.
  config.routes.unshift({ src: '^/(admin|cms-api|_next)(/.*)?$', dest: `${cms}/$1$2` });
  fs.writeFileSync(file, JSON.stringify(config, null, 2));
  console.log(`/admin, /cms-api and /_next now route to ${cms}`);
}
