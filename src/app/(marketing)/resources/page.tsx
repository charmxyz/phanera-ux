import type { Metadata } from "next";
import { Accent, CenterHero, SiteCTA } from "@/components/landing/site/site-sections";
import { getAllPosts } from "@/lib/blog";
import { PAPERS } from "@/lib/research";
import { ResourceLibrary, type Resource } from "./resource-library";

export const metadata: Metadata = {
  title: "Usability testing guides, templates and research",
  description: "Guides, comparisons, research and templates on usability testing, user personas and AI personas.",
  alternates: { canonical: "/resources" },
};

export default function ResourcesPage() {
  const resources: Resource[] = [
    ...PAPERS.map((p) => ({ href: `/research/${p.slug}`, type: "Research" as const, title: p.title, body: p.summary })),
    { href: "/templates/user-persona-template.md", type: "Template" as const, title: "User persona template", body: "A Markdown template to copy and fill in with your own research.", external: true },
    ...getAllPosts().map((p) => ({
      href: `/blog/${p.slug}`,
      type: p.slug.startsWith("phanera-vs-") ? ("Comparison" as const) : ("Guide" as const),
      title: p.title,
      body: p.description,
    })),
  ];
  return (
    <>
      <CenterHero eyebrow="Resources" title={<>Learn how people <Accent>really use websites.</Accent></>}>Guides, research and templates from watching people, and personas, get stuck.</CenterHero>
    <div className="container-marketing pt-6 pb-36 sm:pb-44">
      <ResourceLibrary resources={resources} />
    </div>
      <SiteCTA />
    </>
  );
}
