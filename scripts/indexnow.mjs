#!/usr/bin/env node
/**
 * Ping IndexNow (Bing, Yandex, ChatGPT Search index, ...) with every URL
 * from the production sitemaps so new/updated stories get discovered in
 * minutes instead of waiting for a crawl. Google does not use IndexNow;
 * submit the sitemap in Google Search Console for Google.
 *
 * Usage:
 *   SITE_URL=https://setu-news.vercel.app node scripts/indexnow.mjs
 *   npm run indexnow -- --site https://setu-news.vercel.app
 *
 * The key comes from the INDEXNOW_KEY env var (never committed). IndexNow
 * verifies ownership by fetching https://<host>/<key>.txt — host that file
 * at the site root (any static host) before pinging, or skip IndexNow.
 */
const key = process.env.INDEXNOW_KEY?.trim();
if (!key || !/^[0-9a-f]{8,128}$/i.test(key)) {
  console.error("INDEXNOW_KEY env var required (8-128 hex chars). Generate one, host <key>.txt at the site root, then re-run.");
  process.exit(1);
}

const siteArg = process.argv.includes("--site") ? process.argv[process.argv.indexOf("--site") + 1] : undefined;
const base = (siteArg || process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://setu-news.vercel.app").replace(/\/$/, "");
const host = new URL(base).host;

async function urlsFromSitemap(path) {
  const res = await fetch(`${base}${path}`);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
}

const [main, news] = await Promise.all([urlsFromSitemap("/sitemap.xml"), urlsFromSitemap("/news-sitemap.xml").catch(() => [])]);
const urlList = [...new Set([...main, ...news])];
console.log(`Submitting ${urlList.length} URLs for ${host} (key ${key.slice(0, 8)}…)`);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `${base}/${key}.txt`, urlList }),
});
console.log(`IndexNow responded ${res.status} ${res.statusText}`);
if (!res.ok && res.status !== 202 && res.status !== 200) {
  console.error(await res.text());
  process.exit(1);
}
console.log("Done. Search engines will re-crawl these URLs from sitemap.xml.");
