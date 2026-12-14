#!/usr/bin/env node
/**
 * Ping IndexNow (Bing, Yandex, ChatGPT Search index, ...) with every URL
 * from the production sitemaps so new/updated stories get discovered in
 * minutes instead of waiting for a crawl. Google does not use IndexNow;
 * submit the sitemap in Google Search Console for Google.
 *
 * Usage:
 *   SITE_URL=https://setu.vercel.app node scripts/indexnow.mjs
 *   npm run indexnow -- --site https://setu.vercel.app
 *
 * The key file public/<key>.txt must be deployed at the site root (it is
 * committed to the repo on purpose — that is how IndexNow verifies us).
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const publicDir = join(dir, "..", "public");
const key = readdirSync(publicDir).find((f) => /^[0-9a-f]{8,128}\.txt$/i.test(f))?.replace(/\.txt$/, "");
if (!key) {
  console.error("No IndexNow key file (8-128 hex chars) found in public/");
  process.exit(1);
}

const siteArg = process.argv.includes("--site") ? process.argv[process.argv.indexOf("--site") + 1] : undefined;
const base = (siteArg || process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://setu.vercel.app").replace(/\/$/, "");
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
