import type { SculptureName } from "@/components/voxel/sculptures";

/**
 * Pre-rendered voxel sculptures in public/art, made by scripts/render-art.mjs from
 * the same generators as the live scenes.
 */
export const artSrc = (name: SculptureName) => `/art/${name}.webp`;

/**
 * One sculpture per post, none shared with another post or with the solution pages
 * and menus. Give a new post its own entry (add a sculpture and render it if
 * needed); until then it borrows one from the posts above.
 */
const BLOG_ART: Record<string, SculptureName> = {
  "ai-persona-generator": "succulent",
  "ai-personas-vs-human-testers-agent-seo": "borromean",
  "ai-usability-testing": "cinquefoil",
  "ai-user-persona-testing": "mushroom",
  "b2b-prototype-testing": "arch",
  "checkout-usability-testing": "slinky",
  "custom-instructions": "key",
  "how-to-create-a-user-persona": "fern",
  "how-to-test-a-website-on-mobile": "scallop",
  "mobile-usability-testing": "pinecone",
  "persona-based-testing": "balloon",
  "phanera-api": "helix",
  "phanera-vs-maze": "labyrinth",
  "phanera-vs-swarm": "flock",
  "phanera-vs-synthetic-users": "pawn",
  "phanera-vs-usertesting": "hourglass",
  "phanera-vs-uxia": "scales",
  "synthetic-users": "jellyfish",
  "usability-testing-metrics": "mountain",
  "usability-testing-questions": "tower",
  "usability-testing-report": "ginkgo",
  "usability-testing-scenarios": "stair",
  "usability-testing-template": "mobius",
  "user-research-methods": "coral",
  "website-credibility-checklist": "cactus",
  "website-launch-checklist": "rocket",
  "website-usability-testing": "wave",
  "what-is-a-user-persona": "conifer",
  "what-is-an-ai-persona": "acorn",
};

export function blogArtName(slug: string): SculptureName {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  const pool = Object.values(BLOG_ART);
  return BLOG_ART[slug] ?? pool[h % pool.length];
}

export const blogArt = (slug: string) => artSrc(blogArtName(slug));
