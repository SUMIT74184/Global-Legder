# The Global Ledger

![version](https://img.shields.io/badge/version-1.0.0-b5533c) ![astro](https://img.shields.io/badge/Astro-5-1d1d1d) ![payload](https://img.shields.io/badge/Payload_CMS-3.92-1d1d1d) ![postgres](https://img.shields.io/badge/Postgres-16-336791) ![node](https://img.shields.io/badge/Node-24-417e38)

A research site for in-depth articles, case studies and financial reports on geopolitics and world events, finance and markets, war and the military, sports, and tech. It is also the written companion to the YouTube channel and the researcher's public profile.

It is in **English and Hindi** (`/` and `/hi/`). It has two parts:

| Part | What | Runs at |
|---|---|---|
| **Site** (this folder) | Astro 5. Public pages are pre-built; login, signup, account and `/api/*` run on the server | `localhost:4321` |
| **CMS** (`cms/`) | Payload CMS 3 on PostgreSQL: the admin panel, accounts, and the content API | runs on `localhost:3000`, shown on the site at **`/admin`** and `/cms-api` |

The look borrows from [cityrt.com](https://cityrt.com): a hand-drawn "sketch" interface on warm paper, with springy motion. It is a **hybrid**: pages, cards, charts, stamps, notes, forms and the profile are hand-drawn, while article text stays plain serif for comfortable reading.

Plan: [The Global Ledger — Research Website Plan](https://claude.ai/artifact/UBNekieKnGfzNCf89xqVDJ)

**Contents:** [Quick start](#quick-start) · [Daily use](#daily-use) · [Version 1.0](#version-10--complete-29-oct-2026) · [Deployment](#deployment-vercel--neon--cloudflare) · [Pending work](#pending-work) · [Roadmap](#roadmap-after-launch) · [How it fits together](#how-it-fits-together) · [Project layout](#project-layout)

## Quick start

Needs **Node 24** (Payload requires 22.23+; `.nvmrc` pins 24), **pnpm**, and **Docker**.

```bash
nvm use                       # Node 24
pnpm install && pnpm --dir cms install
cp .env.example .env          # set POSTGRES_PASSWORD
cp cms/.env.example cms/.env  # same password in DATABASE_URL; PAYLOAD_SECRET from: openssl rand -hex 32

pnpm db        # start Postgres in Docker (port 5433)
pnpm cms       # Payload on :3000 (keep it running)
pnpm seed      # first time only: demo piece and profile
pnpm dev       # the site on http://localhost:4321, admin at http://localhost:4321/admin
```

**Create your admin account:** open `http://localhost:4321/admin`. On a fresh database it shows "Create first user", and that account becomes the **admin**. Do this before the site is public: until an admin exists, anyone who reaches `/admin` could take that slot.

`pnpm build` needs the CMS running, because it pulls every published piece at build time. It also builds the search index (Pagefind) and the share images. `pnpm start` runs the built server.

### Scripts

| Command | What it does |
|---|---|
| `pnpm db` | Start Postgres in Docker |
| `pnpm cms` | Run Payload in dev mode on `:3000` |
| `pnpm seed` | Add the demo piece and profile |
| `pnpm dev` | Run the site in dev mode on `:4321` (proxies `/admin` and `/cms-api`) |
| `pnpm build` | Build the site and the Pagefind search index (CMS must be running). On Vercel it also forwards `/admin` to the CMS (`scripts/postbuild.mjs`) |
| `pnpm start` | Run the built site (`dist/server/entry.mjs`) |
| `pnpm --dir cms build` / `start` | Build / run the CMS for production |
| `pnpm --dir cms run build:vercel` | Run database migrations, then build (Vercel's build command for the CMS) |
| `pnpm --dir cms payload migrate:create <name>` | **After every collection or field change**: write a new migration and commit it |
| `pnpm --dir cms generate:types` / `generate:importmap` | Run after changing collections, fields or admin components |

### Environment variables

| File | Variable | Used for |
|---|---|---|
| `.env` | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | The Postgres container |
| `.env` | `PAYLOAD_URL` | Where the site reaches Payload (server side; `http://localhost:3000`, on Vercel the CMS project's `https://` address) |
| `.env` | `SITE_URL` | The public address. Empty in dev; on Vercel defaults to the project's `*.vercel.app` address |
| `.env` | `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` | Optional: the `content` codes Google Search Console and Bing Webmaster Tools give for the "HTML tag" ownership check |
| `cms/.env` | `DATABASE_URL` | Payload's Postgres connection |
| `cms/.env` | `PAYLOAD_SECRET` | Signs login tokens (`openssl rand -hex 32`, different per environment) |
| `cms/.env` | `PAYLOAD_PUBLIC_URL` | The **site's** public address (`http://localhost:4321` in dev, `https://your-domain` in production) |
| `cms/.env` | `DEPLOY_HOOK_URL` | Optional: the site's Vercel deploy hook, called when published content or the profile changes |
| `cms/.env` | `NEON_STORAGE_BUCKET`, `NEON_STORAGE_PUBLIC_URL`, `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | Uploads on Neon Object Storage. Empty `NEON_STORAGE_BUCKET` = uploads stay in `cms/media/` |
| `cms/.env` | `RESEND_API_KEY`, `EMAIL_FROM` | Password-reset emails through Resend. Without a key, Payload logs that an email was sent (address and subject only) |

## Daily use

- **Write**: Admin → Pieces → Create new. Set Type and Topic in the sidebar, write in the editor, and add blocks with `+`:
  - **Line chart** and **Bar chart**: upload a CSV to Media first.
  - **Map**: places (name, latitude, longitude, note) and routes ("lat, lng" per line).
  - **Timeline**, **Image gallery**, **Sticky note**, **YouTube video**.

  Inside a sentence, type `/` or use the toolbar to add a **Footnote** (an inline block). The site numbers footnotes and lists them under the text. Longer sources go on the **References** tab. Drafts autosave; press **Publish** when ready.
- **Preview**: the eye icon at the top of a piece opens a live preview next to the editor (phone or laptop width). It reloads each time the draft saves. The arrow icon opens the preview in a new tab. Only signed-in editors and admins can see previews.
- **Hindi**: switch **Locale** (top right of the editor) to हिन्दी and fill in the title, description, body and update notes. Everything else (type, topic, dates, images, sources) is shared. Until a piece has a Hindi title, `/hi/` shows the English text with a note, and search engines are told not to index that copy. The profile works the same way (Globals → Researcher profile).
- **Profile**: Admin → Globals → Researcher profile.
- **Editors**: create a user in Admin → Users and set Role to Editor. Editors can write and publish but can't delete pieces or change roles.
- **Readers** sign up on the site (`/signup/`). They can save pieces, choose newsletter topics, change their name and password, and delete their account at `/account/`. They can't open the admin panel.
- In dev, edits show on the site on the next page load. In production, public pages are pre-built: publishing, unpublishing or deleting a piece, or saving the profile, triggers a rebuild through `DEPLOY_HOOK_URL` (about a minute).
- **Writing with Claude or Codex (MCP)**: Claude Code, Claude Desktop, claude.ai or OpenAI Codex can research and draft pieces through `/cms-api/mcp` (`cms/src/mcp.ts`). It writes drafts only; you publish. The rules it follows (your sources first, otherwise only open public sources, every claim footnoted, only licensed images) are sent to Claude by the server itself.
  1. Choose the byline: create a user (e.g. "Ledger Research Desk", Role **Author**) for drafts under that name, or use your own account for drafts under your name.
  2. Admin → MCP → **API Keys** → Create: pick that user, tick **Enable API key**, copy the key and save. Only admins see this page. Untick a tool there to switch it off.
  3. Connect Claude Code (once, from any folder):
     `claude mcp add --transport http --scope user ledger https://<site>/cms-api/mcp --header "Authorization: Bearer <key>"`
     In claude.ai: Settings → Connectors → Add custom connector, same URL, the key under Request headers.
     Codex: add this to `~/.codex/config.toml` (keep that file private: `chmod 600`), then check it with `codex mcp list`. Codex asks before each tool call; the rules come from the same server, so it follows them too.
     ```toml
     [mcp_servers.ledger]
     url = "https://<site>/cms-api/mcp"
     http_headers = { "Authorization" = "Bearer <key>" }
     ```
     Or keep the key out of the file: `export LEDGER_MCP_KEY=<key>` in your shell profile and `codex mcp add ledger --url https://<site>/cms-api/mcp --bearer-token-env-var LEDGER_MCP_KEY`.
  4. Ask, e.g. "Draft a case study on X using these figures: …", or run the `/mcp__ledger__write_piece` prompt. Tools: `list_pieces`, `get_piece`, `create_draft`, `update_draft`, `upload_image`, `upload_csv`. Claude adds charts, timelines, maps and sticky notes itself: it uploads a chart's data with `upload_csv`, then writes the block in the Markdown body as a fenced block (```` ```barChart ````, `lineChart`, `timeline`, `map` or `note`) holding the block's fields as JSON (`cms/src/mcpBlocks.ts`). They come out as the same blocks the editor makes. Drafts by an author account go through the review like any author's; drafts by your own account wait for you to publish.
- **Changing collections or fields**: in dev Payload updates the local database by itself, but production only changes through migrations. Run `pnpm --dir cms payload migrate:create <name>` and commit the file; Vercel applies it on the next CMS deploy.

## Version 1.0 — complete (29 Oct 2026)

Version 1 covers the full writing-to-reading loop: write in the admin, preview, publish in two languages, and let readers find, save and follow pieces.

| Area | What exists |
|---|---|
| Admin panel | At `/admin` on the site, styled like it (palette, fonts, logo). Payload 3.92 + Postgres 16 (Docker). Pieces with drafts, autosave and 50 versions each; Media (images + CSV); Users; Researcher profile global |
| Rich text | Lexical editor with headings, lists, links, quotes and images. Blocks: line chart, bar chart, map, timeline, image gallery, sticky note, YouTube. Inline: footnote. The site renders them with its own components (`RichNode.astro`) |
| Live preview | Draft preview next to the editor, in both languages (`/preview/articles/<id>/`, `/hi/preview/…`), reloads on autosave |
| Hindi | Every public page at `/hi/…` with Hindi menus and labels (`src/lib/i18n.ts`). Pieces and the profile have Hindi fields with English fallback. Devanagari fonts (Noto Serif/Sans Devanagari, Kalam for the hand-drawn face), `hreflang` links, and a language switch in the header |
| Search | Pagefind index built after `astro build`, one per language, at `/search/` and `/hi/search/` |
| Maps | MapLibre with OpenFreeMap tiles (no key) recoloured to the site palette and theme; routes draw themselves, then the places drop in; loads only when a map nears the screen |
| SEO | Share image per piece (and per Hindi piece) at `/og/…png`; JSON-LD for the site (with search), each piece (Article/Report with citations) and the profile (Person); sitemap with language alternates; RSS |
| Analytics | None for now (Umami removed on 4 Nov 2026 until traffic justifies it) |
| Roles | Admin (everything), Editor (write + publish), Reader (own account). Enforced in `cms/src/access.ts` |
| Accounts | Signup, login, logout, saved pieces (Save button on every piece), newsletter topics, name and password change, account deletion |
| Sessions | Payload JWT in an HTTP-only, SameSite=Lax cookie (Secure in production) that only the site's server reads; a non-secret `gl_session` flag lets static pages show "Account" |
| Content model | Type (Research, Case study, Financial report) and Topic (Geopolitics, Finance & markets, War & military, Sports, Tech news), with a page, filter chip and home card each |
| Pages | Home, Research, Case studies, Financial reports, Everything, 5 topics, piece page, researcher profile, search (all in English and Hindi), login, signup, account, 404, RSS, sitemap |
| Piece page | Type stamp, topic, tags, author, dates, reading time, Save, Ken Burns hero, sticky table of contents, rich body, references, updates, related pieces |
| Design + motion | Sketch frames that boil on hover, self-drawing lines and charts, stamps, sticky notes, Ken Burns, page transitions, scroll reveals, dark mode, reduced-motion support |

**Checked:**
- `pnpm build` passes.
- An end-to-end script against the running site and CMS passed all 19 checks:
  - Signup always creates a reader, even when the form sends `role=admin`.
  - A reader can't promote itself, list other users, create pieces, or open the admin panel.
  - Cross-site form posts are rejected (403), and outside redirect targets are ignored.
  - Save, topics, wrong-password, logout, login and delete all behave as expected.
- Login and piece pages were screenshotted at desktop width.
- The demo piece (English and Hindi) was rendered in headless Chrome with every new block: charts, the map (tiles, routes, pins), timeline, gallery, footnote and notes list. English and Hindi search each return results.
- Draft preview returns 404 without an admin login, and renders English and Hindi drafts (even an empty one) for an editor.
- The share images render in both scripts.
- The admin editor shows the locale switch, preview buttons and the new blocks.

**Not checked yet:**
- Password reset email (no email service yet).
- The live-preview pane opened inside the admin by hand (the preview page and its reload script were tested separately).
- A real phone.
- Lighthouse scores.
- Anything on Vercel (not deployed yet). The Vercel build output was checked locally: search index location and the `/admin` route.

## Deployment (Vercel + Neon + Resend)

The site is ready to deploy on free tiers: **Vercel Hobby** (site and CMS), **Neon** (Postgres and uploads) and **Resend** (email). Moving to Vercel Pro ($20/month) is needed only once the site makes money: ads, sponsorships, affiliate links or paid reports.

```
                     https://your-domain  (Vercel project 1: the Astro site, repo root)
                        │
     /admin  /cms-api  /_next ──── forwarded ───> Vercel project 2: Payload CMS (cms/)
                        │                              │            │
     everything else: pre-built pages + functions      │            └─> Neon Object Storage (uploads)
     (login, signup, account, /api/*, previews)        └─> Neon Postgres
                        │
     images load straight from Neon Object Storage, not through Vercel
```

### What is already done in the code

- **Database migrations** in `cms/src/migrations/`. The CMS build on Vercel runs them first (`pnpm run build:vercel` = `payload migrate && next build`, set in `cms/vercel.json`). Tested against an empty database: all 31 tables are created.
- **Adapter switch**: `astro.config.mjs` uses `@astrojs/vercel` when it builds on Vercel and `@astrojs/node` everywhere else, so `pnpm build` / `pnpm start` still work locally.
- **`/admin` on the site's domain**: the Astro Vercel adapter ignores rewrites in `vercel.json`, so `scripts/postbuild.mjs` adds a route to the build output that forwards `/admin`, `/cms-api` and `/_next` to the CMS project (`PAYLOAD_URL`). It also builds the Pagefind search index in the right folder. The CMS accepts admin requests from the site's domain (`serverActions.allowedOrigins` in `cms/next.config.ts`).
- **Domain from env**: `SITE_URL`. Until it is set, Vercel builds use the project's `*.vercel.app` address, so you can deploy before buying a domain.
- **Uploads on Neon Object Storage** (`@payloadcms/storage-s3` in `cms/src/payload.config.ts`), switched on by `NEON_STORAGE_BUCKET`. Files load straight from the bucket's public address. Uploads go from the browser to Neon directly, so files over Vercel's 4.5 MB request limit still work. Without `NEON_STORAGE_BUCKET` (dev), uploads stay in `cms/media/`.
- **Email through Resend** (`@payloadcms/email-resend`), switched on by `RESEND_API_KEY`.
- **Forgot password**: `/forgot/` and `/reset/` pages; the email links to the site, so readers can reset too. Links last one hour and work once.
- **Rebuild on publish**: publishing, unpublishing or deleting a piece, or saving the profile, calls `DEPLOY_HOOK_URL`.
- **Abuse protection**: accounts lock for 10 minutes after 5 wrong passwords; a hidden honeypot field stops simple signup bots; cross-site form posts are rejected.
- **Privacy policy** (`/privacy/`) and **terms** (`/terms/`, including a "not financial advice" section), linked from the footer and the signup form.

### Your steps (in this order)

You'll need accounts on GitHub (done), **Vercel**, **Neon** and **Resend**. Keep a note of each value as you go.

#### 1. Secrets
Generate a new CMS secret (don't reuse the dev one):
```bash
openssl rand -hex 32        # → PAYLOAD_SECRET
```

#### 2. Neon (database)
1. neon.tech → New project, region **AWS Asia Pacific (Singapore)** or the one nearest your readers. Use the same region for both Vercel projects (Settings → Functions → Region).
2. Copy the **pooled** connection string (Connection details → "Pooled connection"; the host contains `-pooler`). That is `DATABASE_URL`.

#### 3. Neon Object Storage (uploads)
1. In your Neon project, create a **public-read** bucket named `ledger-media`.
2. Neon provides `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `AWS_REGION`. Copy them into the CMS environment. Set `NEON_STORAGE_BUCKET=ledger-media` and set `NEON_STORAGE_PUBLIC_URL` to the bucket's public URL.
3. Configure the bucket's CORS policy to allow `PUT` and `GET` requests from `https://<site-project>.vercel.app`, then add `https://your-domain` after connecting your domain. Allow the headers required by S3 signed uploads.

#### 4. Vercel project 2: the CMS (deploy this first)
1. Vercel → Add New → Project → import `Global-Legder`. **Root Directory: `cms`**. Framework: Next.js. The build command comes from `cms/vercel.json`.
2. Settings → General → **Node.js version: 24.x**.
3. Environment variables (Production):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | Neon pooled string |
   | `PAYLOAD_SECRET` | from step 1 |
   | `PAYLOAD_PUBLIC_URL` | the **site's** address: `https://<site-project>.vercel.app` for now, later `https://your-domain` |
   | `NEON_STORAGE_BUCKET`, `NEON_STORAGE_PUBLIC_URL`, `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | from step 3 |
   | `RESEND_API_KEY`, `EMAIL_FROM` | from step 7 (can be added later) |
   | `DEPLOY_HOOK_URL` | from step 6 (added later) |

   You don't know the site's address yet: pick the site project's name now (step 5), and its address will be `https://<that-name>.vercel.app`.
4. Deploy. The build log should show `Migrated: 20261031_101459_initial`. Note the CMS address, e.g. `https://ledger-cms.vercel.app`.

#### 5. Vercel project 1: the site
1. Add New → Project → import the same repository. **Root Directory: the repo root**. Framework: Astro.
2. Node.js version **24.x**.
3. Environment variables:

   | Name | Value |
   |---|---|
   | `PAYLOAD_URL` | the CMS address from step 4 (`https://…`, no trailing slash) |
   | `SITE_URL` | leave empty until the domain is live, then `https://your-domain` |
4. Deploy. The build log should end with `/admin, /cms-api and /_next now route to https://…`.

#### 6. Right after the first deploy
1. Open `https://<site>/admin` **immediately** and create your account. The first account becomes the admin.
2. Site project → Settings → Git → **Deploy Hooks** → create one (branch `main`). Put its URL in the CMS project as `DEPLOY_HOOK_URL` and redeploy the CMS.
3. Fill in the researcher profile and write or publish a piece. The site rebuilds by itself in about a minute.
4. The demo piece only exists if you run `pnpm seed` against Neon. If you do, unpublish it before launch.

#### 7. Resend (email)
1. resend.com → add and verify your domain (DNS records; easy if the domain is on Cloudflare).
2. Create an API key → `RESEND_API_KEY`. Set `EMAIL_FROM` to e.g. `no-reply@your-domain`. Add both to the CMS project and redeploy.
3. Before a domain is verified, Resend only delivers to your own address, so test "Forgot password" with it.

#### 8. Domain (when you buy one)
1. You can buy the domain through any registrar. Cloudflare is a convenient choice for DNS and Resend verification.
2. Site project → Settings → Domains → add `your-domain` (and `www`), and add the DNS records Vercel shows. In Cloudflare, set those records to **DNS only** (grey cloud).
3. Update `SITE_URL` (site), `PAYLOAD_PUBLIC_URL` (CMS), and the Neon Object Storage CORS list. Redeploy both projects.

#### 9. Firewall
**Rate limiting**: site project → Firewall → add a rule: path starts with `/api/auth/` → rate limit (e.g. 10 requests a minute per IP) → deny. Add the same rule for `/api/newsletter/`, `/cms-api/users/login`, `/cms-api/users/forgot-password` and `/cms-api/subscribers/`.

#### 10. Edit your details
In `src/lib/site.ts`: `author` (your name), `youtube`, `github` and `contactEmail` (shown on the privacy and terms pages for data requests). Then read `/privacy/` and `/terms/` and adjust anything that doesn't fit. They are a starting point, not legal advice.

### Backups

- Neon keeps a short restore history on the free plan (point-in-time restore). For longer protection, export now and then: `pg_dump "<neon direct connection string>" > backups/neon-$(date +%F).sql` (use the non-pooled string for `pg_dump`).
- Neon Object Storage files are safe from Vercel redeploys. Copy them occasionally if you want a second copy.

### Running a server instead

`deploy/Caddyfile` and `pnpm build` / `pnpm start` (Node adapter) still work for a single Linux server, if you ever move off Vercel.

## Pending work

### Done for deployment (31 Oct 2026)
Migrations · Vercel adapter and `/admin` forwarding · Neon-ready database · Neon Object Storage uploads · Resend email · forgot/reset password · rebuild on publish and profile save · honeypot · privacy and terms pages · `/admin` link on the account page fixed (it pointed at the CMS's own address).

### Your side (see the steps above)
- [ ] Create Neon, Resend and Vercel accounts and fill in the environment variables
- [ ] Deploy the CMS, then the site; create the admin account straight away
- [ ] Create the Vercel deploy hook → `DEPLOY_HOOK_URL`
- [ ] Buy the domain; update `SITE_URL`, `PAYLOAD_PUBLIC_URL`, and Neon Object Storage CORS
- [ ] Firewall rate-limit rules on Vercel
- [ ] `src/lib/site.ts`: author, YouTube, GitHub, contact email
- [ ] Researcher profile in the admin; review `/privacy/` and `/terms/`

### Not done yet (deliberately)
- **Email verification at signup**: needs a `/verify/` page and a signup flow that waits for it, and existing accounts would have to be marked verified first. The honeypot and Vercel's firewall cover spam signups for now.
- **Hindi login, signup, account, forgot/reset, privacy and terms pages**: these are English only.

### Next: testing and polish
- [ ] Test on a real phone (Android and iPhone) and run Lighthouse
- [ ] Test the whole flow on the live site: admin login through `/admin`, an upload larger than 4.5 MB, publish → automatic rebuild, signup, Save, forgot password with a real email, newsletter subscribe → confirmation email → confirm → unsubscribe, account deletion
- [ ] Have someone check the Hindi in `src/lib/i18n.ts`
- [ ] Submit `sitemap-index.xml` to Google Search Console
- [ ] Confirm brand: palette, logo, favicon

### Engineering hygiene
- [ ] Save the end-to-end checks in the repo (Playwright) and run them in GitHub Actions
- [ ] `LICENSE` (the repository is public)
- [ ] Dependabot for Payload and Next.js security updates
- [ ] Delete `cms/Dockerfile` (unmodified template; not used on Vercel)

## Roadmap (after launch)

**Readers**
- [ ] Newsletter sending (Resend broadcasts) to **Active** subscribers, with each subscriber's unsubscribe link `/newsletter/unsubscribe/?token=<their token>`. Sign-up is already done: the Subscribe box in the footer and at the end of each piece, double opt-in by email, list under **Subscribers** in the admin (admins only). Locally, without `RESEND_API_KEY`, the confirmation link is printed in the CMS terminal
- [ ] Comments for signed-in readers, with moderation in the admin
- [ ] Paid reports later (membership + Razorpay)
- [ ] A Hindi RSS feed (`/hi/rss.xml`)

**Writing**
- [ ] Map block: pick places by clicking a map instead of typing coordinates
- [ ] Scheduled publishing (publish at a set date and time)
- [ ] Charts from Google Sheets or a data URL instead of only uploaded CSVs
- [ ] Link each piece to its YouTube video, and back

## How it fits together

```
Browser ──> Astro site (localhost:4321)
              ├─ pre-built pages  ← built from the Payload API (pieces, profile)
              ├─ /login /signup /account   (server-rendered)
              ├─ /api/auth/*  /api/account/*  ──> Payload API (localhost:3000) ──> Postgres (Docker, 5433)
              ├─ /admin  /cms-api/*  /_next/*  ──> forwarded to Payload (same origin)
              ├─ /preview/articles/<id>/   (server-rendered, admin login cookie)
              └─ /hi/…  the same pages in Hindi
```

- **One address.** The admin panel lives at `/admin` on the site. In dev, `integrations/cms-proxy.mjs` forwards `/admin`, `/cms-api` and Next's `/_next` assets to Payload; on Vercel a route added by `scripts/postbuild.mjs` does it (on a server, `deploy/Caddyfile`). Payload's API is at `/cms-api` because `/api` belongs to the site's own endpoints. `PAYLOAD_PUBLIC_URL` in `cms/.env` must be the site's address (`http://localhost:4321` in dev), or admin logins fail.
- **Admin look.** The panel is Payload's own React app, so it can't reuse the site's Astro components. `cms/src/app/(payload)/custom.scss` gives it the site's paper-and-ink palette (light and dark), Inter and Pangolin fonts, clay buttons and springy cards; `cms/src/components/admin/` has the wordmark logo. The boiling sketch borders stay on the public site: on forms and tables they would make the editor harder to use.
- The browser never calls the CMS directly. Site endpoints forward requests with the user's token, so the CMS needs no CORS setup.
- Content comes only through `src/lib/articles.ts` and `src/lib/profile.ts`, which take a language. Hindi pages ask the CMS for Hindi with English fallback, and check separately which pieces have a Hindi title.
- **Languages.** Astro's i18n routing gives each page its language (`langOf(Astro)`). Pages are written once in `src/views/`; `src/pages/` and `src/pages/hi/` are one-line wrappers. Interface text lives in `src/lib/i18n.ts`.
- **Changing localized fields.** In dev, Payload changes the database to match the config. Making an existing field translatable moves its data, and Payload asks before dropping columns. Back up first (`backups/` has the dump taken before the Hindi change).
- Access rules live in the CMS, so they hold even when someone calls the API directly.
- `security.checkOrigin` stops other sites from posting forms. `security.allowedDomains` in `astro.config.mjs` must list your real domain.

## How the cityrt.com effects were reproduced

cityrt.com uses no animation library (no GSAP, Three.js or Lenis). Its look comes from CSS keyframes plus a small JS renderer that draws outlines from seeded noise. This site does the same:

| cityrt technique | Here |
|---|---|
| Procedural hand-drawn borders (seeded value noise) | `src/scripts/sketch.ts` |
| "Line boil": 3 drawings cycled with `visibility` keyframes | `.sk-f0/1/2` + `@keyframes sk-boil` in `global.css` |
| Springy overshoot easing `cubic-bezier(.3,1.55,.5,1)` | `--spring` token |
| Slightly rotated paper cards | `--tilt` on `.card`, `.note`, `.stamp` |
| Stamp and unfold pop-ins | `data-reveal="stamp"`, `data-reveal="unfold"` |
| Ken Burns on images (`mn-kb*`) | `.kb`, `@keyframes kb0–kb2` |
| Line drawing via `stroke-dashoffset` | `data-draw` + `pathLength="1"` |
| Paper / kraft / manilla / clay palette, Pangolin + Inter | tokens at the top of `global.css` |

## Using the effects

```html
<a class="card" data-sketch="fill">…</a>                    <!-- hand-drawn card, boils on hover -->
<button class="btn btn-primary" data-sketch="fill">…</button>
<div data-sketch data-sketch-r="999" data-sketch-amp="2">…</div>  <!-- pill/circle, wobblier -->
<ul data-reveal="stagger"><li style="--i:0">…</li></ul>      <!-- staggered reveal -->
<svg data-reveal><path d="…" pathLength="1" data-draw /></svg>  <!-- self-drawing line -->
```

Keep `data-reveal` off elements that have their own hover movement (such as `.card`). Put it on a wrapper instead, as the card grids do.

## Project layout

```
cms/                    Payload CMS (see cms/README.md)
deploy/Caddyfile        production reverse proxy (site + /admin on one domain)
integrations/           cms-proxy.mjs: /admin and /cms-api in dev
scripts/postbuild.mjs   after astro build: Pagefind index; on Vercel, forwards /admin to the CMS
docker-compose.yml      Postgres for local development
backups/                database dumps (git-ignored)
src/
  components/   Header, Footer, ArticleCard, ArticleGrid, RichText/RichNode, LineChart, BarChart,
                MapBlock, Timeline, Gallery, Footnotes, Note, Stamp, YouTube, SaveButton, AuthShell,
                SourceList, Updates, Toc, HeroRoute
  views/        Home, Listing, Article, Profile, Search: each page, written once for both languages
  layouts/BaseLayout.astro   head/SEO (hreflang, JSON-LD, share image), theme, scripts
  lib/          cms.ts (API client), articles.ts, profile.ts, preview.ts, auth.ts (sessions),
                i18n.ts (languages, interface text), lexical.ts, og.ts (share images),
                site.ts (types, topics), chart.ts, transitions.ts
  pages/        English routes; hi/ Hindi routes; preview/ drafts; og/ share images;
                login, signup, forgot, reset, account, privacy, terms, api/auth/*, api/account/*,
                404, rss.xml
  scripts/      sketch.ts, reveal.ts, ui.ts, map.ts (MapLibre), preview.ts (reload on save)
  styles/global.css   tokens, effects, forms, blocks, Hindi type
```
