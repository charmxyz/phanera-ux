import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // `next dev`/`next build` remind us when the installed Next.js has a
    // published security advisory; `next upgrade --agent` uses this policy.
    agentUpgrade: "security",
  },
  // Blog posts are Markdown read from disk; ship them with the blog routes, and with
  // every marketing route, whose header lists the newest posts.
  outputFileTracingIncludes: {
    "/**": ["./content/blog/**/*", "./assets/og/*", "./public/brand/phanera-ant-white.svg"],
    "/blog": ["./content/blog/**/*"],
    "/blog/*": ["./content/blog/**/*"],
    "/sitemap.xml": ["./content/blog/**/*"],
    "/llms.txt": ["./content/blog/**/*"],
  },
  // The board had its own page for its first day.
  redirects: async () => [{ source: "/dashboard/board", destination: "/dashboard", permanent: false }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
