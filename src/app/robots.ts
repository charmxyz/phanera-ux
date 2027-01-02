import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/blog";

/** Signed-in, machine-only and unlisted pages. */
const disallow = ["/dashboard", "/api", "/auth", "/r/", "/promo"];

/** AI search and assistant crawlers, welcomed by name. A named group replaces the "*" group, so it repeats the same rules. */
const AI_CRAWLERS = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User",
  "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot-Extended", "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: AI_CRAWLERS, allow: "/", disallow },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
