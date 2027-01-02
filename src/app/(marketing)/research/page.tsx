import type { Metadata } from "next";
import { Accent, CenterHero, SiteCTA } from "@/components/landing/site/site-sections";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/pixel-icons";
import { ArtTile } from "@/components/landing/art-tile";
import { artSrc } from "@/lib/art";
import { formatPaperDate, PAPERS, type Paper } from "@/lib/research";

export const metadata: Metadata = {
  title: "Research on AI personas and usability testing",
  description: "Original studies on how well AI personas and AI agents find usability problems, published with open code and data so you can check the results.",
  alternates: { canonical: "/research" },
};

function Tags({ paper }: { paper: Paper }) {
  return (
    <div className="flex flex-wrap gap-2">
      {paper.tags.map((t) => (
        <span key={t} className="rounded-full bg-white px-3 py-1 text-xs text-muted-foreground">
          {t}
        </span>
      ))}
    </div>
  );
}

/** The newest paper: big picture, title, summary and its headline numbers. */
function FeaturedPaper({ paper }: { paper: Paper }) {
  return (
    <Link
      href={`/research/${paper.slug}`}
      className="group grid overflow-hidden rounded-[40px] bg-brand-mist lg:grid-cols-2"
    >
      <ArtTile size="lg" src={artSrc(paper.art)} className="aspect-[4/3] rounded-none lg:aspect-auto lg:min-h-[520px]" priority />
      <div className="flex flex-col p-6 sm:p-10">
        <Tags paper={paper} />
        <h2 className="mt-6 text-3xl leading-[1.1] font-medium tracking-[-0.03em] text-balance sm:text-4xl">{paper.title}</h2>
        <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">{paper.summary}</p>
        <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-brand-sky/60 pt-6">
          {paper.findings.map((f) => (
            <div key={f.stat}>
              <dt className="text-2xl text-brand tracking-[-0.02em] sm:text-3xl">{f.stat}</dt>
              <dd className="mt-1 text-sm text-muted-foreground">{f.label}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex items-center justify-between gap-4 pt-10 text-sm">
          <span className="text-muted-foreground">
            <time dateTime={paper.date}>{formatPaperDate(paper.date)}</time> · {paper.status}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 font-medium">
            Read the paper <ArrowRightIcon className="size-[18px] transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function ResearchIndex() {
  const [latest, ...older] = PAPERS;
  return (
    <>
      <CenterHero eyebrow="Research" title={<>We test our own claims <Accent>in the open.</Accent></>}>Studies on AI agents and usability testing. Every paper comes with its code and data.</CenterHero>
    <div className="container-marketing pt-6 pb-36 sm:pb-44">

      <div className="mt-12">
        <FeaturedPaper paper={latest} />
      </div>

      {older.length > 0 && (
        <section className="mt-20" aria-labelledby="all-papers">
          <h2 id="all-papers" className="text-lg font-medium tracking-tight">
            All papers
          </h2>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {older.map((paper) => (
              <li key={paper.slug}>
                <Link href={`/research/${paper.slug}`} className="group grid gap-2 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:gap-8">
                  <div>
                    <Tags paper={paper} />
                    <p className="mt-3 text-xl font-medium tracking-tight text-balance group-hover:text-muted-foreground">{paper.title}</p>
                  </div>
                  <time dateTime={paper.date} className="text-sm text-muted-foreground">
                    {formatPaperDate(paper.date)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
      <SiteCTA />
    </>
  );
}
