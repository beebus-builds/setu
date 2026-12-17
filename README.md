# Setu · सेतु

A trilingual newsroom platform for Nepal, Germany and the Nepali world.
Every story is edited once and published in **English, Nepali and German**; readers
pick a language once and the entire site follows — front page, article, search and
comments.

Built with Next.js 15 (App Router), TypeScript, Tailwind CSS 4 and Prisma on
**Neon Postgres** (pooled `DATABASE_URL` for the app, direct `DIRECT_URL` for
schema pushes). Live on Vercel.

---

## Quick start

```bash
npm install
npm run setup      # prisma generate + db push + seed
npm run dev        # http://localhost:3000
```

`npm run setup` pushes the schema to the database in `.env`, generates the Prisma
client and loads sample content, three people and a few comments. The bare
domain always opens in English first (`/` redirects to `/en`); the Nepali
and German editions are reached through their slug URLs (`/ne/…`, `/de/…`).

### Newsroom accounts (created by the seed)

| Role   | Email             |
| ------ | ----------------- |
| Admin  | `admin@setu.news` |
| Editor | `editor@setu.news` |

Passwords are **never committed to this repository**. Set `SEED_ADMIN_PASSWORD`
and `SEED_EDITOR_PASSWORD` in your local `.env` before seeding; if unset, the
seed generates a random password and prints it once — store it in your password
manager immediately and change it after first sign-in. Demo reader accounts
(`maya@example.com`, `jonas@example.com`) are only created with
`SEED_DEMO=true` and use `SEED_READER_PASSWORD` the same way.

> The seeded articles are **fictional sample content**, written to demonstrate the
> workflow. They carry `demo: true` and are labelled "Sample story" in the UI.

---

## What is included

### Public site

- `/en`, `/ne`, `/de` — front page with a lead story, latest list, topic cards and
  an edition switcher.
- `/news` — paginated news index with topic filters.
- `/news/[slug]` — article page: Markdown body, byline, reading time, view count,
  social sharing, copy link, bookmarking, tags, related stories, comments.
- `/topics`, `/topics/[slug]` — section pages.
- `/search?q=` — searches across editions and authors.
- `/about` — masthead, editorial standards, contact.
- `/calendar` — a three-region month view for Nepal, Germany and the world:
  public holidays, festivals, observances and moderated community dates, Bikram
  Sambat today, live Kathmandu/Berlin clocks, Open-Meteo weather and a one-click
  `.ics` download (`/api/calendar`).
- `/prices` — Price Watch: fuel, the euro–rupee rate and remittance costs with a
  short reading history, region grouping and change indicators.
- `/login`, `/register`, `/account` — accounts, saved stories, language preference,
  password change.
- **PWA** — installable on Android/iOS/desktop from the manifest + service worker,
  with an offline page and cached story reads.
- **Reader tools** — read-aloud through the Web Speech API and a side-by-side
  bilingual reading mode on every article with more than one edition.

### Newsroom (editors and admins)

- `/admin` — overview: counts, total views, recently edited, moderation queue.
- `/admin/articles` — filterable article table with delete.
- `/admin/articles/new` and `/[id]` — the editor:
  - one slug, three language tabs (English master, Nepali, German);
  - Markdown bodies with headings, quotes, lists and links;
  - cover image upload with magic-byte validation, plus photo credit;
  - topic, tags, featured flag, status, future publish date;
  - per-edition SEO title and description overrides.
- `/admin/comments` — approve / reject / return to queue.
- `/admin/topics` — create and edit sections in all three languages.
- `/admin/calendar` — review community submissions, add holidays/festivals and
  remove managed dates.
- `/admin/prices` — add readings; any move of 3% or more versus the previous
  reading also creates an English draft story.
- `/admin/wire` — the automatic news engine: add RSS/Atom feeds, tune draft and
  auto-publish per source, run the engine, draft or ignore individual items.
- `/admin/social` — the Facebook/Instagram queue with connection status, retry,
  skip and "queue & post" for already-published stories.
- `/admin/users` — admin-only role management with safety rails.

### Platform behaviour

**Translation fallback.** If a story has no Nepali edition yet, Nepali readers see
the English edition with a clear notice. The canonical URL points at the English
edition so search engines do not index duplicate content.

**Comments.** Reader comments are stored as `PENDING` and only appear after a
person on the desk approves them. Replies are one level deep. Readers can delete
their own comments.

**Roles.** `READER` can comment and bookmark. `EDITOR` can write, publish, moderate
and manage topics. `ADMIN` additionally manages people. Editors can only delete
their own articles; admins can delete any.

**SEO / AEO / GEO.** Per-locale metadata + keywords, `hreflang` (+ `x-default`)
for every edition, canonical URLs, `NewsArticle`/`FAQPage`/`CollectionPage`/
`BreadcrumbList`/`NewsMediaOrganization`+`WebSite` JSON-LD (incl. speakable and
sitelinks `SearchAction`), `/sitemap.xml`, `/news-sitemap.xml` (Google News,
48h), per-locale RSS (`/{locale}/feed.xml`), `/llms.txt` for AI crawlers,
explicit GPTBot/ClaudeBot/PerplexityBot/Google-Extended rules in
`/robots.txt`, a PWA manifest, generated 1200×630 OG images, security/cache
headers, and an IndexNow key + `npm run indexnow` for instant Bing/AI-search
recrawl. Note honestly: indexing/ranking still takes Google days — no one can
guarantee instant #1 placement; fast discovery comes from the sitemaps,
Search Console submission and IndexNow above.

**Sessions.** Opaque 256-bit tokens in `HttpOnly`, `SameSite=Lax` cookies. Only a
SHA-256 hash of the token is stored, sessions expire after 30 days, and passwords
are bcrypt-hashed with cost 12. Changing a password invalidates all sessions.

**Manual newsroom.** Setu no longer runs an automatic wire-news engine. Every
story is written and published by the owner in `/admin/articles`, in English,
Nepali and German. The old wire code and tables remain only for historical
drafts; `vercel.json` no longer schedules them, and the Wire page is hidden from
the admin navigation.

**Social publishing.** Publishing a story queues a Facebook Page post and an
Instagram post. When `FACEBOOK_PAGE_ID`, `FACEBOOK_PAGE_ACCESS_TOKEN` and
optionally `INSTAGRAM_BUSINESS_ACCOUNT_ID` are configured, the queue posts through
the Meta Graph API; otherwise the row is marked `SKIPPED` with the exact missing
configuration. Instagram requires a cover image. Editors can retry, skip or queue
an older story from `/admin/social`.

**Progressive web app.** The manifest and hand-generated PNG icons make Setu
installable. A small service worker caches the shell, static assets and pages you
have visited, and serves `/offline.html` when the network is gone. The worker is
registered in production only, so local hot reload never serves stale assets.

**Calendar and prices.** German nationwide holidays are computed for any year and
international observances are generated from fixed dates, so the calendar never
runs out. Nepal's fixed national days repeat automatically; lunar festival dates
follow the published 2026–2027 list and are desk-confirmed against the Panchang,
then added or corrected in `/admin/calendar`. Community dates are reader
submissions moderated by the desk. A Bikram Sambat ↔ Gregorian converter and a
year-at-a-glance view sit beside the month grid.

Prices stay live without a paid cron: the public page and JSON ticker call
`ensureLivePrices()`, cached for five minutes, which pulls ECB/Frankfurter FX and
Yahoo Finance markets, commodities, crypto and indices. The daily
`/api/prices/run` cron keeps a long history in the database even when nobody is
reading.

## Scheduled jobs

Only prices need a schedule now that the newsroom is manual:

```bash
# daily: sync FX, commodities, crypto and index history from public feeds
curl -X POST "https://<your-domain>/api/prices/run" \
  -H "Authorization: Bearer $CRON_SECRET"
```

`vercel.json` schedules that one job (Hobby-safe):

```json
{
  "crons": [{ "path": "/api/prices/run", "schedule": "0 8 * * *" }]
}
```

The public price page also refreshes itself every minute and calls the cached
feed sync, so readings stay current even if a cron is delayed. Optional
`/api/social/run` still flushes the Facebook/Instagram queue when Meta
credentials are configured; add it manually on a Pro plan if you want frequent
posting. Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically
when the variable is set.

**Daily newsroom automation + approval push (agent-scheduled, not Vercel
cron).** Two OpenCode automations run in the newsroom workspace (Asia/Kathmandu):
an hourly collector that searches for developing world/Nepal stories and stores
them as `NewsCandidate` rows, and a 21:45 run that compiles the day's top 10
into DRAFT articles (EN/NE/DE, `origin: AI`) and sends the admin a Web Push
notification. The notification's **Approve & publish** action calls
`POST /api/push/approve`, publishing that date's batch; **Review drafts** opens
the admin desk. To receive it, the admin opens the installed PWA → Admin →
"Enable notifications on this device". Requires the VAPID env vars below on
both local and Vercel (generate with `node -e "console.log(require('web-push').generateVAPIDKeys())"`).

**Watchdogs (same OpenCode automations, Asia/Kathmandu).** Web Push delivery
itself is best-effort (no delivery receipt), so the 21:45 chain has two safety
nets, both driven by the audit log below. At **22:30** a shell watchdog runs
`scripts/newsroom-watchdog.ts`: if today's AI drafts exist but no approval push
has been accepted by a device yet, it resends with the same
`setu-daily-<date>` tag. At **23:00** an agent watchdog runs
`scripts/newsroom-status.ts`; if drafts exist but the push failed it re-runs the
watchdog script, and if the 21:45 compile produced no drafts it runs a deduped
fallback compile (existing slugs are skipped) and then the watchdog script.
Every `sendPushToAdmins` call retries transient failures once and records a
`NewsroomRun` row (kind `PUSH`, sent/failed/pruned/subscriptions), and each
watchdog run records kind `WATCHDOG` with its verdict — so
`npx tsx scripts/newsroom-status.ts [--date=YYYY-MM-DD]` shows the whole
chain's evidence in the database. Neither watchdog can guarantee the phone
displays the notification (offline phone, Do Not Disturb, revoked permission
and OS battery rules are outside the server's control); they guarantee the
failure is visible and retried instead of silent.

**If the configured model disappears.** The agent automations (hourly collect,
21:45 compile, 23:00 watchdog) are bound to a fresh `general` subagent with
**no pinned model and no long-lived session**: each run uses whatever model
OpenCode has as default at that moment. If Muse Ember (or any default model)
is removed, set any other available chat model as the OpenCode default — the
automations follow automatically, with no repointing or redeploy (the
`opencode` provider alone currently lists 11 free models). Meanwhile a
model-free shell backbone keeps the chain alive with no LLM at all: RSS
collection at :30 (`scripts/newsroom-collect-rss.ts`, the deterministic wire
engine over the enabled `Source` feeds — collection only, auto-publish stays
off), the 22:30 push watchdog (`scripts/newsroom-watchdog.ts`), and the 23:20
template fallback (`scripts/newsroom-compile-fallback.ts`), which builds
clearly-marked EN-only template drafts from the top candidates and sends the
same approval push; the desk then expands and translates them in `/admin`
(the site's translation fallback shows EN meanwhile). Verify any night with
`npx tsx scripts/newsroom-status.ts`. Only if OpenCode itself goes away does
scheduling stop — the site, Neon data, the Vercel prices cron and manual
publishing are unaffected.

---

| Command             | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Development server                             |
| `npm run build`     | Prisma generate + production build             |
| `npm start`         | Start the production build                     |
| `npm run typecheck` | TypeScript, no emit                            |
| `npm run setup`     | Generate client, push schema, seed             |
| `npm run db:push`   | Apply schema changes in development            |
| `npm run db:seed`   | Re-seed (wipes existing content)               |
| `npm run db:studio` | Prisma Studio                                  |
| `npm run icons`     | Regenerate the PNG PWA icon set                 |

**Warning:** `db:seed` deletes all rows before inserting bootstrap data. Sample
articles, comments and price readings are removed unless you run
`SEED_DEMO=true npm run db:seed`.

---

## Environment variables

Copy `.env.example` to `.env` and adjust:

| Variable                | Purpose                                                        |
| ----------------------- | -------------------------------------------------------------- |
| `DATABASE_URL`          | Neon pooled `postgresql://…-pooler…` URL (app runtime)            |
| `DIRECT_URL`            | Neon direct `postgresql://…` URL (migrations / `db push`)         |
| `NEXT_PUBLIC_SITE_URL`  | Public origin used for canonicals, sitemap and share links      |
| `SESSION_COOKIE_SECURE` | Set `true` behind HTTPS so session cookies are `Secure`         |
| `UPLOAD_DIR`            | Directory for uploaded covers (default `./public/uploads`)      |
| `CRON_SECRET`           | Bearer secret for `/api/prices/run`, `/api/social/run`, `/api/push/notify` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key (same in local + Vercel)            |
| `VAPID_PRIVATE_KEY`     | Web Push private key — secret, never commit                  |
| `VAPID_SUBJECT`         | Web Push contact, e.g. `mailto:editorial@setu.news`         |
| `FACEBOOK_PAGE_ID`      | Facebook Page id for automatic posting                          |
| `FACEBOOK_PAGE_ACCESS_TOKEN` | Long-lived Page access token with posting permission       |
| `INSTAGRAM_BUSINESS_ACCOUNT_ID` | Instagram Business account id linked to the Page        |
| `META_GRAPH_VERSION`    | Optional Graph API version override (default `v21.0`)           |
| `GOOGLE_SITE_VERIFICATION` | Optional Search Console verification token                   |
| `BING_SITE_VERIFICATION` | Optional Bing Webmaster verification token                     |

---

## Database (Neon Postgres)

The data model avoids database-specific features (roles/statuses are strings, no
native enums). Production uses Neon Postgres:

1. Create a Neon project (or use the existing `setu` project) and copy two
   connection strings: the **pooled** one (`-pooler` host) for `DATABASE_URL`
   and the **direct** one for `DIRECT_URL` (used by `prisma db push`).
2. `npm run db:push:prod` applies the schema; `npm run db:seed` loads topics,
   accounts, feeds and official calendar bootstrap data.
3. On Vercel, set both variables in **Settings → Environment Variables**
   (Production). Never commit real connection strings — `.env` is gitignored.

---

## Deploying

### Vercel (live setup)

This repo (`beebus-builds/setu`) deploys to Vercel from `main`:

1. Import the GitHub repo into Vercel and name the project **`setu`**. The
   exact `https://setu.vercel.app` is already owned by another Vercel project,
   so production uses the short verified domain
   `https://setu-news.vercel.app` (added to the project; the older
   `setu-beta-five.vercel.app` still resolves but is no longer canonical).
2. Environment variables (Production): `DATABASE_URL` (Neon pooled),
   `DIRECT_URL` (Neon direct), `SESSION_COOKIE_SECURE=true`, and
   `NEXT_PUBLIC_SITE_URL=https://setu-news.vercel.app`.
3. Build command: `npm run build` (`prisma generate && next build`).
   Schema is pushed from a dev machine with `npm run db:push:prod`, not at
   build time. Change the seeded passwords immediately after first deploy.
4. After deploying, ping IndexNow so Bing/ChatGPT Search re-crawl instantly:
   `npm run indexnow -- --site https://setu-news.vercel.app`
5. In Google Search Console add the domain property, verify with
   `GOOGLE_SITE_VERIFICATION`, and submit `sitemap.xml`.

**Uploads:** Vercel's filesystem is ephemeral. Before launch, point
`src/app/api/upload/route.ts` at object storage (S3, R2, Vercel Blob) and return
the public URL. The editor only expects `{ url }` from the endpoint.

### Docker

```bash
docker build -t setu .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host-pooler/setu?sslmode=require" \
  -e DIRECT_URL="postgresql://user:pass@host/setu?sslmode=require" \
  -e NEXT_PUBLIC_SITE_URL="https://example.org" \
  -e SESSION_COOKIE_SECURE="true" \
  -e CRON_SECRET="a-long-random-string" \
  setu
```

The image serves the production build. Keep uploads on a volume or in object
storage, and run `prisma db push`/migrations as a release step.

---

## Production checklist

- [ ] Change the seeded account passwords (or replace the accounts) before launch.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real origin (or leave it blank on Vercel)
      and `SESSION_COOKIE_SECURE=true`.
- [ ] Set `CRON_SECRET`; `vercel.json` already schedules `/api/prices/run` daily.
- [ ] Connect the Facebook Page and Instagram Business account, then verify one
      real post and one dry run in `/admin/social`.
- [ ] Review every seeded feed's terms and replace demo sources with your own.
- [ ] Replace the sample price readings with sourced figures and review the
      calendar list against the official Panchang each year.
- [ ] Move to Postgres and take regular backups.
- [ ] Move uploads to object storage + CDN.
- [ ] Add rate limiting in front of `/api/upload`, login and comment actions
      (e.g. at the edge or with a Redis-backed limiter).
- [ ] Add an email sender if you want password resets and comment notifications.
- [ ] Replace the in-process view counter with an event pipeline if traffic grows.
- [ ] Review the moderation policy with the desk and publish it on `/about`.
- [ ] Confirm trademarks, imprint and privacy pages for your jurisdiction (Germany
      requires an Impressum and a Datenschutzerklärung).

---

## Project structure

```
prisma/
  schema.prisma        Data model (User, Session, Article, CalendarEvent, PricePoint, Source, WireItem, SocialPost)
  seed.ts              Bootstrap topics/accounts/feeds; demo content opt-in
src/
  app/
    [locale]/          Public site, calendar, prices + /admin
    api/upload/        Editor-only image upload
    api/engine/run     Cron entry point for the wire engine
    api/social/run     Cron entry point for the social queue
    api/prices/run     Cron entry point for the FX/market price sync
    api/calendar       ICS download
    manifest.ts        PWA manifest
    sitemap.ts         Trilingual sitemap with hreflang alternates
    robots.ts
  actions/             Server actions: auth, articles, comments, topics, users,
                       calendar, prices, wire, social
  components/          Header, cards, comments, reader tools, PWA prompt, admin UI
  i18n/dictionaries.ts UI copy in English, Nepali and German
  lib/                 db, auth, article queries, calendar, prices, wire, social,
                       weather, Markdown, validation, formatting
  middleware.ts        Locale negotiation and redirects
public/
  sw.js                Service worker (registered in production)
  offline.html         Offline fallback
  icons/               Generated PNG icon set (npm run icons)
```

## Notes and limitations

- Search is a case-insensitive in-memory scan over recent articles. It is fine for
  a small newsroom; for scale, use PostgreSQL full-text search or a search service.
- There is no email verification, password reset or CAPTCHA yet — add them before
  opening registration to the public internet.
- Cover images are plain `<img>` elements so any host or local upload works without
  remote-pattern configuration.
- The UI dictionaries live in `src/i18n/dictionaries.ts`; newsroom screens are in
  English on purpose, as internal tooling.

Built for readers in Kathmandu, Berlin and everywhere in between.
