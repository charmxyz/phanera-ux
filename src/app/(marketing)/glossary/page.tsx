import type { Metadata } from "next";
import { Accent, CenterHero, SiteCTA } from "@/components/landing/site/site-sections";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/pixel-icons";
import { SITE_URL } from "@/lib/blog";
import { GLOSSARY } from "@/lib/glossary";

export const metadata: Metadata = {
  title: "Usability testing and AI persona glossary",
  description: "Plain-English definitions of usability testing, AI persona and user research terms, from AI accessibility to user personas.",
  alternates: { canonical: "/glossary" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "DefinedTermSet",
  name: "Phanera glossary",
  url: `${SITE_URL}/glossary`,
  hasDefinedTerm: GLOSSARY.map((t) => ({ "@type": "DefinedTerm", name: t.term, description: t.text, url: `${SITE_URL}/glossary#${t.id}` })),
};

export default function GlossaryPage() {
  return (
    <>
      <CenterHero eyebrow="Glossary" title={<>The jargon, <Accent>in plain English.</Accent></>}>The words we use for testing, personas and research.</CenterHero>
    <div className="container-marketing pt-6 pb-36 sm:pb-44">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mt-14 grid gap-12 lg:grid-cols-[240px_1fr] lg:gap-20">
        <nav aria-label="Terms" className="hidden lg:block">
          <ul className="sticky top-28 grid gap-2 text-sm text-muted-foreground">
            {GLOSSARY.map((t) => <li key={t.id}><a href={`#${t.id}`} className="hover:text-foreground">{t.term}</a></li>)}
          </ul>
        </nav>
        <dl className="border-t border-border">
          {GLOSSARY.map((t) => (
            <div key={t.id} id={t.id} className="scroll-mt-24 border-b border-border py-7 target:bg-brand-mist">
              <dt className="text-2xl tracking-[-0.02em]">{t.term}</dt>
              <dd className="mt-2 max-w-[640px] text-pretty text-muted-foreground">
                {t.text}
                {t.more && <Link href={t.more.href} className="mt-3 flex w-fit items-center gap-1.5 font-medium text-brand">{t.more.label} <ArrowRightIcon className="size-[18px]" /></Link>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
      <SiteCTA />
    </>
  );
}
