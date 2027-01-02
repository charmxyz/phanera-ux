import type { Metadata } from "next";
import { Accent, CenterHero, SiteCTA } from "@/components/landing/site/site-sections";
import Link from "next/link";
import { FAQS } from "@/components/landing/sections";
import { SOLUTIONS } from "@/lib/solutions";

export const metadata: Metadata = {
  title: "FAQs about AI usability testing",
  description: "Answers to common questions about Phanera: how AI personas work, what you can test, what it costs and how it fits with user research.",
  alternates: { canonical: "/faqs" },
};

// Solution pages share a few answers; show each question once, under the first solution that asks it.
const seen = new Set<string>(FAQS.map(([q]) => q));
const GROUPS = [
  { id: "phanera", title: "About Phanera", items: FAQS as string[][] },
  ...SOLUTIONS.map((s) => ({
    id: s.slug,
    title: s.nav.label,
    items: s.faqs.filter(([q]) => !seen.has(q) && Boolean(seen.add(q))) as string[][],
  })).filter((g) => g.items.length > 0),
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: GROUPS.flatMap((g) => g.items).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
};

export default function FaqsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <CenterHero eyebrow="FAQs" title={<>Ask away. <Accent>We&apos;ve probably heard it.</Accent></>}>Can&apos;t find your answer? <Link href="/contact" className="text-brand underline underline-offset-4">Ask us</Link>.</CenterHero>
    <div className="container-marketing pt-6 pb-36 sm:pb-44">
      <div className="mt-16 grid gap-16">
        {GROUPS.map((g) => (
          <section key={g.id} id={g.id} className="grid scroll-mt-24 gap-6 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl tracking-[-0.02em] text-brand sm:text-3xl">{g.title}</h2>
            <div className="grid gap-8 border-t border-border pt-7">
              {g.items.map(([q, a]) => (
                <div key={q}>
                  <h3 className="text-lg font-medium">{q}</h3>
                  <p className="mt-2 max-w-[640px] text-pretty text-muted-foreground">{a}</p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
      <SiteCTA />
    </>
  );
}
