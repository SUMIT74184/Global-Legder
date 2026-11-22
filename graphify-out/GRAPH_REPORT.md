# Graph Report - .  (2026-11-04)

## Corpus Check
- 68 files · ~53,181 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 342 nodes · 624 edges · 23 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 126 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Article Data & Preview|Article Data & Preview]]
- [[_COMMUNITY_Auth Session & CMS Client|Auth Session & CMS Client]]
- [[_COMMUNITY_Site Shell & Article UI|Site Shell & Article UI]]
- [[_COMMUNITY_Payload Admin App|Payload Admin App]]
- [[_COMMUNITY_CMS Proxy & Deployment|CMS Proxy & Deployment]]
- [[_COMMUNITY_Taxonomy & Hindi Routing|Taxonomy & Hindi Routing]]
- [[_COMMUNITY_Rich Text & Blocks|Rich Text & Blocks]]
- [[_COMMUNITY_CSV Charts|CSV Charts]]
- [[_COMMUNITY_Sketch Drawing Effects|Sketch Drawing Effects]]
- [[_COMMUNITY_CMS Seed Script|CMS Seed Script]]
- [[_COMMUNITY_Interactive Maps|Interactive Maps]]
- [[_COMMUNITY_Client UI Scripts|Client UI Scripts]]
- [[_COMMUNITY_Access Control Rules|Access Control Rules]]
- [[_COMMUNITY_Brand Imagery|Brand Imagery]]
- [[_COMMUNITY_Rebuild Hooks|Rebuild Hooks]]
- [[_COMMUNITY_OG Images & SEO|OG Images & SEO]]
- [[_COMMUNITY_CSV Field Utils|CSV Field Utils]]
- [[_COMMUNITY_Live Preview Reload|Live Preview Reload]]
- [[_COMMUNITY_Analytics Decision|Analytics Decision]]
- [[_COMMUNITY_MapLibre Tiles|MapLibre Tiles]]
- [[_COMMUNITY_Shared Views Pattern|Shared Views Pattern]]
- [[_COMMUNITY_Post-launch Roadmap|Post-launch Roadmap]]
- [[_COMMUNITY_Profile Photo|Profile Photo]]

## God Nodes (most connected - your core abstractions)
1. `Article.astro (view)` - 26 edges
2. `langOf()` - 22 edges
3. `t()` - 22 edges
4. `src/components/RichNode.astro` - 22 edges
5. `src/layouts/BaseLayout.astro` - 21 edges
6. `Listing.astro (view)` - 21 edges
7. `Profile.astro (view)` - 16 edges
8. `Home.astro (view)` - 15 edges
9. `GET()` - 13 edges
10. `getPublished()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Article.astro (view)` --references--> `related()`  [EXTRACTED]
  src/views/Article.astro → /media/sumit/529E89B79E8993DF/Projects22/Fin-geo-orbi/src/lib/articles.ts
- `Home.astro (view)` --references--> `getPublished()`  [EXTRACTED]
  src/views/Home.astro → /media/sumit/529E89B79E8993DF/Projects22/Fin-geo-orbi/src/lib/articles.ts
- `Listing.astro (view)` --references--> `getPublished()`  [EXTRACTED]
  src/views/Listing.astro → /media/sumit/529E89B79E8993DF/Projects22/Fin-geo-orbi/src/lib/articles.ts
- `Profile.astro (view)` --references--> `getPublished()`  [EXTRACTED]
  src/views/Profile.astro → /media/sumit/529E89B79E8993DF/Projects22/Fin-geo-orbi/src/lib/articles.ts
- `Listing.astro (view)` --references--> `langOf()`  [EXTRACTED]
  src/views/Listing.astro → /media/sumit/529E89B79E8993DF/Projects22/Fin-geo-orbi/src/lib/i18n.ts

## Hyperedges (group relationships)
- **Production deploy stack (Vercel + Neon + R2 + Resend)** — readme_vercel_hosting, readme_neon_postgres, readme_cloudflare_r2, readme_resend_email, payload_config, postbuild [EXTRACTED 1.00]
- **Same-origin /admin routing across environments** — readme_admin_same_origin, media_sumit_529e89b79e8993df_projects22_fin_geo_orbi_integrations_cms_proxy_mjs, postbuild, caddyfile, next_config [EXTRACTED 1.00]
- **Publish to rebuild flow** — readme_deploy_hook_rebuild, rebuild, readme_vercel_hosting, readme_pagefind_search [INFERRED 0.80]
- **Shared brand visual identity (favicon, OG card, hero placeholders)** — favicon_logo_mark, og_default_social_card, hero_placeholder_route_map_graphic, cms_hero_placeholder_route_map_graphic, brand_palette_terracotta_cream [INFERRED 0.85]
- **Payload Lexical body -> RichText -> RichNode -> block components** — richtext, richnode, linechart, barchart, mapblock, timeline, gallery, note, youtube, media_sumit_529e89b79e8993df_projects22_fin_geo_orbi_src_lib_lexical_ts [EXTRACTED 1.00]
- **Build-time CSV charts with ChartProblem fallback** — linechart, barchart, chartproblem, media_sumit_529e89b79e8993df_projects22_fin_geo_orbi_src_lib_chart_ts [EXTRACTED 1.00]
- **Article page apparatus: Toc, Footnotes, SourceList, Updates** — toc, footnotes, sourcelist, updates [INFERRED 0.80]
- **Auth pages and endpoints flow** — page_login, page_signup, page_forgot, page_reset, login, signup, forgot, reset, auth_getsession [INFERRED 0.85]
- **EN listing pages sharing Listing view** — page_articles_index, page_case_studies, page_reports, page_research, page_topics_topic, view_listing [EXTRACTED 1.00]
- **Article render + CMS draft preview flow** — page_articles_slug, page_preview_articles_id, view_article, preview_getdraft, articles_getpublished [INFERRED 0.85]
- **Hindi locale page set (/hi/*)** — page_hi_articles_index, page_hi_articles_slug, page_hi_case_studies, page_hi_index, page_hi_preview_articles_id, page_hi_profile, page_hi_reports, page_hi_research, page_hi_search, page_hi_topics_topic [EXTRACTED 1.00]
- **Hindi pages sharing Listing view** — page_hi_articles_index, page_hi_case_studies, page_hi_reports, page_hi_research, page_hi_topics_topic, view_listing [EXTRACTED 1.00]
- **Hindi article rendering (published + preview)** — page_hi_articles_slug, page_hi_preview_articles_id, view_article, articles_getpublished, preview_getdraft [EXTRACTED 1.00]

## Communities

### Community 0 - "Article Data & Preview"
Cohesion: 0.07
Nodes (32): Article (type), fetchDocs(), getPublished(), hindiIds(), media(), related(), toArticle(), Draft preview: SSR (prerender=false), cookie-auth getDraft, Cache-Control no-store (+24 more)

### Community 1 - "Auth Session & CMS Client"
Cohesion: 0.08
Nodes (21): clearSession(), getSession(), login(), safeNext(), savedIds(), setSession(), imageUrl(), cms() (+13 more)

### Community 2 - "Site Shell & Article UI"
Cohesion: 0.17
Nodes (20): Article data object (lib/articles), ClientRouter (astro:transitions), src/layouts/BaseLayout.astro, Bilingual EN/HI rendering via i18n, formatDate(), langOf(), localPath(), switchPath() (+12 more)

### Community 3 - "Payload Admin App"
Cohesion: 0.07
Nodes (19): cms/src/access.ts, After field changes: generate types, importmap, migrate:create, cms/src/payload.config.ts, Abuse protection: account lockout, honeypot, checkOrigin, Rationale: access rules live in CMS so they hold on direct API calls, Backups: Neon PITR, pg_dump, rclone R2, Planned deploy: CMS on Node host (Railway/Render/VPS), Cloudflare R2 uploads (+11 more)

### Community 4 - "CMS Proxy & Deployment"
Cohesion: 0.08
Nodes (21): Next.js agent rule: read bundled docs, version has breaking changes, deploy/Caddyfile, cms/CLAUDE.md imports AGENTS.md, CMS overview: Payload 3 (Next.js) serving /admin and /cms-api, cms/src/collections/Media.ts, cms/next.config.ts, scripts/postbuild.mjs, /admin, /cms-api, /_next forwarded to CMS on one address (+13 more)

### Community 5 - "Taxonomy & Hindi Routing"
Cohesion: 0.19
Nodes (16): Taxonomy must stay in sync with src/lib/site.ts, Hindi locale routing: thin /hi/* wrappers delegating to shared views (locale inferred from URL; 'hi' passed explicitly to data loaders), Listing view parameterized by type/topic prop (case-study, report, research, topic), articles/index.astro, /hi/articles (Hindi article listing), /hi/case-studies (Hindi case-study listing), /hi/reports (Hindi report listing), /hi/research (Hindi research listing) (+8 more)

### Community 6 - "Rich Text & Blocks"
Cohesion: 0.13
Nodes (14): cms/src/blocks.ts, escape(), formatText(), safeHref(), Payload block: barChart, Payload block: chart (line), Payload inline block: footnote, Payload block: gallery (+6 more)

### Community 7 - "CSV Charts"
Cohesion: 0.36
Nodes (8): Build-time SVG chart rendering from CSV, findColumn(), hashId(), loadCsv(), niceTicks(), parseCsv(), toNumber(), formatNumber()

### Community 8 - "Sketch Drawing Effects"
Cohesion: 0.33
Nodes (8): draw(), f(), hash(), noise(), outline(), rand(), smoothPath(), wobble()

### Community 9 - "CMS Seed Script"
Cohesion: 0.44
Nodes (8): block(), h2(), inline(), para(), root(), seed(), text(), uploadFrom()

### Community 10 - "Interactive Maps"
Cohesion: 0.28
Nodes (3): css(), mix(), paint()

### Community 11 - "Client UI Scripts"
Cohesion: 0.42
Nodes (7): initAuthLink(), initSaveButtons(), initThemeToggle(), initToc(), initUi(), initYouTube(), signedIn()

### Community 12 - "Access Control Rules"
Cohesion: 0.52
Nodes (6): adminOrSelf(), isAdmin(), isAdminField(), isStaff(), publishedOrStaff(), roleOf()

### Community 13 - "Brand Imagery"
Cohesion: 0.33
Nodes (7): Brand palette: terracotta #d97757, cream #f3ede0, dark #2a2320, Hero placeholder: contour map with dashed travel route (CMS media), Favicon: terracotta rounded square with white 'L' mark (ledger brand), Hero placeholder: contour map with dashed travel route (public), Zanskar river valley, Ladakh photo (800x534 resized variant), Zanskar river valley, Ladakh photo (1600x1067 original, likely article hero), Default Open Graph image (contour map + route graphic)

### Community 14 - "Rebuild Hooks"
Cohesion: 0.4
Nodes (3): rebuildAfterDelete(), triggerRebuild(), rebuildSite()

### Community 15 - "OG Images & SEO"
Cohesion: 0.53
Nodes (5): font(), h(), loadFonts(), ogPng(), SEO: OG share images, JSON-LD, sitemap, RSS, hreflang

### Community 16 - "CSV Field Utils"
Cohesion: 0.67
Nodes (2): csvColumn(), headersOf()

### Community 17 - "Live Preview Reload"
Cohesion: 0.67
Nodes (2): check(), reload()

### Community 19 - "Analytics Decision"
Cohesion: 0.67
Nodes (3): Umami self-hosted analytics (Docker, PUBLIC_UMAMI_*), Analytics removed (Umami dropped 4 Nov 2026), Rationale: analytics deferred until traffic justifies it

### Community 25 - "MapLibre Tiles"
Cohesion: 1.0
Nodes (2): src/scripts/map.ts, MapLibre maps with OpenFreeMap tiles

### Community 37 - "Shared Views Pattern"
Cohesion: 1.0
Nodes (1): Pages written once in src/views with per-language wrappers

### Community 38 - "Post-launch Roadmap"
Cohesion: 1.0
Nodes (1): Post-launch roadmap (newsletter, comments, paid reports, scheduled publishing)

### Community 39 - "Profile Photo"
Cohesion: 1.0
Nodes (1): Site owner's profile photo

## Ambiguous Edges - Review These
- `articles.ts` → `Payload CMS 3 on PostgreSQL`  [AMBIGUOUS]
  README.md · relation: references

## Knowledge Gaps
- **37 isolated node(s):** `PostgreSQL 16 (Docker, port 5433)`, `Rationale: article text stays plain serif for reading comfort`, `Rationale: move to Vercel Pro only once monetized`, `Rationale: browser uploads straight to R2 to bypass Vercel 4.5 MB limit`, `Forgot/reset password flow (/forgot, /reset)` (+32 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `CSV Field Utils`** (4 nodes): `csvColumn()`, `headersOf()`, `norm()`, `csv.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Live Preview Reload`** (4 nodes): `preview.ts`, `check()`, `reload()`, `reloadSoon()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `MapLibre Tiles`** (2 nodes): `src/scripts/map.ts`, `MapLibre maps with OpenFreeMap tiles`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Shared Views Pattern`** (1 nodes): `Pages written once in src/views with per-language wrappers`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Post-launch Roadmap`** (1 nodes): `Post-launch roadmap (newsletter, comments, paid reports, scheduled publishing)`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Profile Photo`** (1 nodes): `Site owner's profile photo`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `articles.ts` and `Payload CMS 3 on PostgreSQL`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
- **Why does `CMS overview: Payload 3 (Next.js) serving /admin and /cms-api` connect `CMS Proxy & Deployment` to `Payload Admin App`?**
  _High betweenness centrality (0.191) - this node is a cross-community bridge._
- **Why does `Payload CMS 3 on PostgreSQL` connect `CMS Proxy & Deployment` to `Article Data & Preview`?**
  _High betweenness centrality (0.187) - this node is a cross-community bridge._
- **Why does `cms/src/access.ts` connect `Payload Admin App` to `CMS Proxy & Deployment`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **What connects `PostgreSQL 16 (Docker, port 5433)`, `Rationale: article text stays plain serif for reading comfort`, `Rationale: move to Vercel Pro only once monetized` to the rest of the system?**
  _37 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Article Data & Preview` be split into smaller, more focused modules?**
  _Cohesion score 0.07 - nodes in this community are weakly interconnected._
- **Should `Auth Session & CMS Client` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._