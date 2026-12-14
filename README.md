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

`npm run setup` creates `prisma/dev.db` and loads sample content, three people and
a few comments. The site redirects `/` to the reader's saved edition, falling back
to their browser language.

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
- `/login`, `/register`, `/account` — accounts, saved stories, language preference,
  password change.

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

---

## Scripts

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
  -e DATABASE_URL="file:./prod.db" \
  -e NEXT_PUBLIC_SITE_URL="https://example.org" \
  -e SESSION_COOKIE_SECURE="true" \
  setu
```

The image serves the production build. For real deployments use Postgres, keep
uploads on a volume or in object storage, and run schema migrations as a release
step. The SQLite file inside a container is not durable.

---

## Production checklist

- [ ] Replace the demo accounts and remove the credentials box from
      `src/app/[locale]/login/page.tsx`.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real origin and `SESSION_COOKIE_SECURE=true`.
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
  schema.prisma        Data model (User, Session, Article, translations, …)
  seed.ts              Demo content in three languages
src/
  app/
    [locale]/          Public site + /admin
    api/upload/        Editor-only image upload
    sitemap.ts         Trilingual sitemap with hreflang alternates
    robots.ts
  actions/             Server actions: auth, articles, comments, topics, users
  components/          Header, cards, comments, editor UI, admin chrome
  i18n/dictionaries.ts UI copy in English, Nepali and German
  lib/                 db, auth, article queries, Markdown, validation, formatting
  middleware.ts        Locale negotiation and redirects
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
