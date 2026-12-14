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
client and loads sample content, three people and a few comments. The site
redirects `/` to the reader's saved edition, falling back to their browser
language.

### Demo accounts

| Role   | Email                | Password          |
| ------ | -------------------- | ----------------- |
| Admin  | `admin@setu.news`    | `REDACTED`  |
| Editor | `editor@setu.news`   | `REDACTED`   |
| Reader | `maya@example.com`   | `REDACTED` |
| Reader | `jonas@example.com`  | `REDACTED` |

**Change or delete these accounts before going live.** The login page shows them
for convenience in this demo build.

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

**Automatic news engine.** `/api/engine/run` fetches every enabled RSS/Atom feed,
de-duplicates items, scores them for Nepal, Germany, the diaspora and the beats
(technology, science, sport, accidents, conflict, economy, culture), stores a
short attributed excerpt plus the original link, then drafts English stories
(`origin: "WIRE"`) for the desk. It also assembles one daily brief from the
strongest items. Drafts are never published unless an editor publishes them, or a
source explicitly enables auto-publish. Set `CRON_SECRET` and schedule the route;
without a secret only signed-in editors/admins may call it.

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

**Calendar and prices.** Holiday data combines German nationwide holidays
(computed from Easter), a published Nepali national list and fixed international
observances. Lunar dates are desk-confirmed against the Panchang and can be
corrected in `/admin/calendar`. Community dates are reader submissions moderated
by the desk. Price readings are normal rows in `PricePoint`; three consecutive
percentage points of movement trigger a draft story rather than an automatic
publish.

## Scheduled jobs

The engine and social queue expose idempotent HTTP endpoints:

```bash
# every hour: fetch feeds, draft strong items, build the daily brief
curl -X POST "https://<your-domain>/api/engine/run" \
  -H "Authorization: Bearer $CRON_SECRET"

# every 15 minutes: publish queued Facebook/Instagram posts
curl -X POST "https://<your-domain>/api/social/run" \
  -H "Authorization: Bearer $CRON_SECRET"
```

On Vercel, add `vercel.json`:

```json
{
  "crons": [
    { "path": "/api/engine/run?social=0", "schedule": "0 * * * *" },
    { "path": "/api/social/run", "schedule": "*/15 * * * *" }
  ]
}
```

Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically when the
variable is set. The same routes can be called by GitHub Actions, cron-job.org or
any scheduler. They return JSON with counts and errors, and the newsroom pages show
the latest queue and wire state.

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

**Warning:** `db:seed` deletes all rows before inserting the demo content.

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
| `CRON_SECRET`           | Bearer secret for `/api/engine/run` and `/api/social/run`       |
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
2. `npm run db:push:prod` applies the schema; `npm run db:seed` loads demo content.
3. On Vercel, set both variables in **Settings → Environment Variables**
   (Production). Never commit real connection strings — `.env` is gitignored.

---

## Deploying

### Vercel (live setup)

This repo (`beebus-builds/setu`) deploys to Vercel from `main`:

1. Import the GitHub repo into Vercel (project `setu`).
2. Environment variables (Production): `DATABASE_URL` (Neon pooled),
   `DIRECT_URL` (Neon direct), `NEXT_PUBLIC_SITE_URL` (your Vercel URL or
   custom domain), `SESSION_COOKIE_SECURE=true`.
3. Build command: `npm run build` (`prisma generate && next build`).
   Schema is pushed from a dev machine with `npm run db:push:prod`, not at
   build time. Change the demo passwords immediately after first deploy.
4. After deploying, ping IndexNow so Bing/ChatGPT Search re-crawl instantly:
   `npm run indexnow -- --site https://<your-domain>`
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

- [ ] Replace the demo accounts and remove the credentials box from
      `src/app/[locale]/login/page.tsx`.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real origin and `SESSION_COOKIE_SECURE=true`.
- [ ] Set `CRON_SECRET` and schedule `/api/engine/run` and `/api/social/run`.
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
  seed.ts              Demo content, feeds, price history and calendar dates
src/
  app/
    [locale]/          Public site, calendar, prices + /admin
    api/upload/        Editor-only image upload
    api/engine/run     Cron entry point for the wire engine
    api/social/run     Cron entry point for the social queue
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
