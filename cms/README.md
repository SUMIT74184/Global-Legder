# The Global Ledger — CMS

Payload CMS 3 (Next.js) with PostgreSQL. It hosts the admin panel at `/admin` and the content and
auth API at `/cms-api`, used by the Astro site in the folder above. Both are opened through the
site's address (`localhost:4321/admin`), which forwards them here. See the main README for setup.

| Path | What |
|---|---|
| `src/collections/Articles.ts` | Pieces: research, case studies, financial reports (drafts, autosave, versions) |
| `src/collections/Media.ts` | Images and chart CSVs |
| `src/collections/Users.ts` | Admins, editors and readers; signup, login, saved pieces, newsletter topics |
| `src/collections/Subscribers.ts` | Newsletter sign-ups (double opt-in): subscribe, confirm and unsubscribe endpoints; admins only |
| `src/globals/Profile.ts` | The researcher profile shown at `/profile/` (English and Hindi text) |
| `src/blocks.ts` | Rich-text blocks: line chart, bar chart, map, timeline, gallery, sticky note, YouTube; inline footnote |
| `src/app/(payload)/custom.scss` | Admin theme: the site's palette, fonts and clay buttons |
| `src/components/admin/` | Admin logo and nav icon |
| `src/access.ts` | Who can do what |
| `src/taxonomy.ts` | Types and topics (keep in sync with `../src/lib/site.ts`) |
| `src/seed.ts` | Demo piece and profile (`pnpm seed`) |
| `src/migrations/` | Database migrations, applied on Vercel by `pnpm run build:vercel` |
| `src/rebuild.ts` | Calls `DEPLOY_HOOK_URL` so the site rebuilds after publishing |
| `vercel.json` | Vercel build command (migrate, then build) |

After changing collections or fields: `pnpm generate:types`, `pnpm generate:importmap`, and
`pnpm payload migrate:create <name>` (commit the new migration; production only changes through
migrations).
