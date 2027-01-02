import { GITHUB_URL } from "@/lib/contact";
import { solutionsOf, type Solution } from "@/lib/solutions";
import type { SceneName } from "./site/scene";

export type NavItem = { href: string; label: string; external?: boolean; /** Shown in the menu's picture while this link is hovered. */ scene?: SceneName };
export type NavColumn = { title: string; items: NavItem[] };
/** Short lists and one picture, with the section's overview page first where it has one. */
export type NavMenu = { label: string; overview?: { href: string; label: string; blurb: string }; columns: NavColumn[]; scene: SceneName };

export const PLATFORM_MENU: NavMenu = {
  label: "Platform",
  overview: { href: "/product", label: "Overview", blurb: "AI personas use your website in a real browser, then show you what to fix." },
  columns: [
    {
      title: "How it works",
      items: [
        { href: "/product#personas", label: "AI personas" },
        { href: "/product#how-it-works", label: "Usability tests" },
        { href: "/product#findings", label: "Findings" },
      ],
    },
    {
      title: "What you get",
      items: [
        { href: "/product#journeys", label: "User journeys" },
        { href: "/product#replays", label: "Session replays" },
        { href: "/product#ai-accessibility", label: "AI accessibility" },
      ],
    },
  ],
  scene: "ux-research",
};

const solution = (s: Solution): NavItem => ({ href: `/solutions/${s.slug}`, label: s.nav.label, scene: s.slug as SceneName });

export const SOLUTIONS_MENU: NavMenu = {
  label: "Solutions",
  columns: [
    { title: "Use cases", items: solutionsOf("use-case").map(solution) },
    { title: "Industries", items: solutionsOf("industry").map(solution) },
  ],
  scene: "ecommerce",
};

/** Plain links after the menus. */
export const NAV_LINKS: NavItem[] = [
  { href: "/company", label: "Why Phanera" },
  { href: "/resources", label: "Resources" },
  { href: "/pricing", label: "Pricing" },
];

/** Footer columns, mirroring the header. */
export const FOOTER_COLUMNS: { title: string; items: NavItem[] }[] = [
  {
    title: "Platform",
    items: [
      { href: "/product", label: "Overview" },
      { href: "/product#personas", label: "AI personas" },
      { href: "/product#findings", label: "Findings" },
      { href: "/integrations", label: "Integrations" },
      { href: "/jira", label: "Jira" },
      { href: "/self-host", label: "Self-hosting" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  { title: "Use cases", items: solutionsOf("use-case").map((s) => ({ href: `/solutions/${s.slug}`, label: s.nav.label })) },
  { title: "Industries", items: solutionsOf("industry").map((s) => ({ href: `/solutions/${s.slug}`, label: s.nav.label })) },
  {
    title: "Resources",
    items: [
      { href: "/resources", label: "All resources" },
      { href: "/blog", label: "Blog" },
      { href: "/research", label: "Research" },
      { href: "/glossary", label: "Glossary" },
      { href: "/faqs", label: "FAQs" },
      { href: "/docs/api", label: "API reference" },
      { href: GITHUB_URL, label: "GitHub", external: true },
    ],
  },
  {
    title: "Company",
    items: [
      { href: "/company", label: "Why Phanera" },
      { href: "/contact", label: "Contact" },
      { href: "/login", label: "Log in" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];
