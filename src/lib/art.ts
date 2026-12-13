import type { SculptureName } from "@/components/voxel/sculptures";

/**
 * Pre-rendered voxel sculptures in public/art, made by scripts/render-art.mjs from
 * the same generators as the live scenes. Each sculpture has two views.
 */
export const ART_VIEWS = [0, 1] as const;
/** Extra turn for each view, radians. */
export const ART_YAW = [0, -0.75];

export const artSrc = (name: SculptureName, view: 0 | 1 = 0) => `/art/${name}-${view}.webp`;

/** Hand-picked art for posts; anything else gets a stable pick from its slug. */
const BLOG_ART: Record<string, SculptureName> = {
  "what-is-a-user-persona": "butterfly",
  "how-to-create-a-user-persona": "bonsai",
  "ai-persona-generator": "dandelion",
  "what-is-an-ai-persona": "orbit",
  "synthetic-users": "crystal",
  "checkout-usability-testing": "shell",
  "phanera-api": "knot",
  "how-to-test-a-website-on-mobile": "ripple",
  "website-credibility-checklist": "cairn",
};
const ALL: SculptureName[] = ["knot", "shell", "butterfly", "bonsai", "orbit", "cairn", "crystal", "ripple", "dandelion"];

export function blogArt(slug: string) {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  const name = BLOG_ART[slug] ?? ALL[h % ALL.length];
  const view = (BLOG_ART[slug] ? 0 : (h >>> 4) % 2) as 0 | 1;
  return artSrc(name, view);
}
