import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FinalCTA } from "@/components/landing/sections";
import {
  SolutionCapabilities, SolutionCode, SolutionDemo, SolutionFAQ, SolutionHero, SolutionOutcomes, SolutionRelated, SolutionShift, SolutionSteps, SolutionTasks,
} from "@/components/landing/solution-sections";
import { SITE_URL } from "@/lib/blog";
import { SOLUTIONS, getSolution } from "@/lib/solutions";

export function generateStaticParams() {
  return SOLUTIONS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) return {};
  return {
    title: { absolute: `${s.meta.title} | Phanera` },
    description: s.meta.description,
    keywords: s.meta.keywords,
    alternates: { canonical: `/solutions/${s.slug}` },
    openGraph: { title: s.meta.title, description: s.meta.description, url: `/solutions/${s.slug}`, siteName: "Phanera" },
    twitter: { card: "summary_large_image", title: s.meta.title, description: s.meta.description },
  };
}

export default async function SolutionPage({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const s = getSolution(slug);
  if (!s) notFound();

  const url = `${SITE_URL}/solutions/${s.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: s.meta.title,
        description: s.meta.description,
        url,
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Phanera", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Solutions", item: `${SITE_URL}/solutions` },
          { "@type": "ListItem", position: 3, name: s.nav.label, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: s.faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SolutionHero s={s} />
      <SolutionOutcomes s={s} />
      <SolutionShift s={s} />
      <SolutionDemo s={s} />
      <SolutionSteps s={s} />
      <SolutionCapabilities s={s} />
      <SolutionCode s={s} />
      <SolutionTasks s={s} />
      <SolutionRelated s={s} />
      <SolutionFAQ s={s} />
      <FinalCTA />
    </>
  );
}
