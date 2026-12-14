import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/format";

/**
 * Explicit AI-crawler rules (GEO): Setu wants to be cited by ChatGPT,
 * Claude, Perplexity, Gemini/Google AI and Bing Copilot, so those agents
 * get the same access as Googlebot. Private/account paths stay blocked
 * under every locale prefix (e.g. /en/admin — the locale is segment 1).
 * Search results stay crawlable (they are noindex,follow) so the WebSite
 * SearchAction sitelinks-searchbox target can be crawled.
 */
const AI_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Meta-ExternalAgent",
  "cohere-ai",
  "CCBot",
  "Amazonbot",
];

const PRIVATE_PATHS = [
  "/*/admin",
  "/*/admin/",
  "/*/account",
  "/*/login",
  "/*/register",
  "/api/",
];

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      ...AI_AGENTS.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: PRIVATE_PATHS,
      })),
    ],
    sitemap: [`${base}/sitemap.xml`, `${base}/news-sitemap.xml`],
    host: base,
  };
}
