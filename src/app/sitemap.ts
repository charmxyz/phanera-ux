import type { MetadataRoute } from "next";
import { getAllPosts, SITE_URL } from "@/lib/blog";
import { PAPERS } from "@/lib/research";
import { SOLUTIONS } from "@/lib/solutions";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/product`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/solutions`, changeFrequency: "monthly", priority: 0.7 },
    ...SOLUTIONS.map((s) => ({ url: `${SITE_URL}/solutions/${s.slug}`, changeFrequency: "monthly" as const, priority: s.kind === "use-case" ? 0.8 : 0.7 })),
    { url: `${SITE_URL}/resources`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE_URL}/glossary`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/faqs`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/company`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/research`, changeFrequency: "monthly", priority: 0.6 },
    ...PAPERS.map((p) => ({ url: `${SITE_URL}/research/${p.slug}`, lastModified: p.date, changeFrequency: "yearly" as const, priority: 0.6 })),
    { url: `${SITE_URL}/self-host`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/integrations`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/jira`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/docs/api`, changeFrequency: "monthly", priority: 0.6 },
    ...posts.map((p) => ({
      url: `${SITE_URL}/blog/${p.slug}`,
      lastModified: p.updated,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
