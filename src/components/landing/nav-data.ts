import type { SculptureName } from "@/components/voxel/sculptures";
import { CONTACT_EMAIL, GITHUB_URL } from "@/lib/contact";
import { SOLUTIONS, solutionsOf } from "@/lib/solutions";

export type NavIcon = "personas" | "tests" | "findings" | "journeys" | "replays" | "ai" | "retest" | "report" | "api" | "jira" | "server" | "github" | "book" | "template" | "file";

export type NavItem = { href: string; label: string; blurb?: string; icon?: NavIcon; external?: boolean; art?: SculptureName };
export type NavColumn = {
  title: string;
  /** "lg": big type with a blurb (Cohere's platform column). "md": label + blurb. "sm": plain links. */
  size: "lg" | "md" | "sm";
  items: NavItem[];
  more?: NavItem;
  /** Wide columns lay their items out in two columns. */
  wide?: boolean;
  /** Grid tracks (of 12) on large screens; defaults by size. */
  span?: 2 | 3 | 4 | 5;
};
export type NavFeature = { href: string; art: SculptureName; eyebrow: string; title: string };
/** `features` shows several picture cards side by side (Blog shows two posts). */
export type NavMenu = { label: string; columns: NavColumn[]; feature?: NavFeature; features?: NavFeature[] };

export const PRODUCT_MENU: NavMenu = {
  label: "Product",
  columns: [
    {
      title: "Platform",
      size: "lg",
      items: [
        { href: "/product#personas", label: "AI personas", blurb: "Synthetic users with real goals" },
        { href: "/product#how-it-works", label: "Usability tests", blurb: "Real tasks in a real browser" },
        { href: "/product#findings", label: "Findings", blurb: "Prioritised issues with fixes" },
      ],
    },
    {
      title: "Features",
      size: "sm",
      items: [
        { href: "/product#journeys", label: "User journeys", icon: "journeys" },
        { href: "/product#replays", label: "Session replays", icon: "replays" },
        { href: "/product#custom-instructions", label: "Custom instructions", icon: "template" },
        { href: "/product#ai-accessibility", label: "AI accessibility", icon: "ai" },
        { href: "/product#integrations", label: "Integrations", icon: "jira" },
        { href: "/docs/api#retests", label: "Re-tests", icon: "retest" },
      ],
    },
    {
      title: "Product",
      size: "sm",
      items: [
        { href: "/product", label: "Product overview" },
        { href: "/pricing", label: "Pricing" },
        { href: "/self-host", label: "Self-hosting" },
        { href: GITHUB_URL, label: "Open source", external: true },
      ],
    },
  ],
  feature: { href: "/product#how-it-works", art: "honeycomb", eyebrow: "See it work", title: "Watch four AI personas test a store" },
};

export const SOLUTIONS_MENU: NavMenu = {
  label: "Solutions",
  columns: [
    {
      title: "By use case",
      size: "md",
      wide: true,
      items: solutionsOf("use-case").map((s) => ({ href: `/solutions/${s.slug}`, label: s.nav.label, blurb: s.nav.blurb, art: s.art })),
    },
    {
      title: "By industry",
      size: "sm",
      items: solutionsOf("industry").map((s) => ({ href: `/solutions/${s.slug}`, label: s.nav.label, blurb: s.nav.blurb, art: s.art })),
      more: { href: "/solutions", label: "All solutions" },
    },
  ],
};

export const RESOURCES_MENU: NavMenu = {
  label: "Resources",
  columns: [
    {
      title: "Integrations",
      size: "lg",
      span: 3,
      items: [
        { href: "/jira", label: "Jira", blurb: "File findings as work items" },
        { href: "/docs/api", label: "REST API", blurb: "Run tests from CI and scripts" },
      ],
      more: { href: "/integrations", label: "All integrations" },
    },
    {
      title: "Developers",
      size: "sm",
      items: [
        { href: "/docs/api", label: "API reference", icon: "api" },
        { href: "/self-host", label: "Self-hosting", icon: "server" },
        { href: GITHUB_URL, label: "GitHub", icon: "github", external: true },
      ],
    },
    {
      title: "Learn",
      size: "sm",
      span: 3,
      items: [
        { href: "/blog/ai-usability-testing", label: "AI usability testing", icon: "book" },
        { href: "/blog/persona-based-testing", label: "Persona-based testing", icon: "book" },
        { href: "/templates/user-persona-template.md", label: "Persona template", icon: "template", external: true },
      ],
    },
  ],
  feature: { href: "/docs/api", art: "geodesic", eyebrow: "REST API", title: "Run usability tests from your CI" },
};

/** Footer columns, mirroring the header. */
export const FOOTER_COLUMNS: { title: string; items: NavItem[] }[] = [
  {
    title: "Product",
    items: [
      { href: "/product", label: "Overview" },
      { href: "/product#personas", label: "AI personas" },
      { href: "/product#findings", label: "Findings" },
      { href: "/pricing", label: "Pricing" },
      { href: "/self-host", label: "Self-hosting" },
    ],
  },
  {
    title: "Solutions",
    items: SOLUTIONS.map((s) => ({ href: `/solutions/${s.slug}`, label: s.nav.label })),
  },
  {
    title: "Resources",
    items: [
      { href: "/integrations", label: "Integrations" },
      { href: "/jira", label: "Jira" },
      { href: "/docs/api", label: "API" },
      { href: "/blog", label: "Blog" },
      { href: "/research", label: "Research" },
      { href: GITHUB_URL, label: "GitHub", external: true },
    ],
  },
  {
    title: "Company",
    items: [
      { href: "/company", label: "About" },
      { href: `mailto:${CONTACT_EMAIL}`, label: "Contact", external: true },
      { href: "/login", label: "Log in" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];
