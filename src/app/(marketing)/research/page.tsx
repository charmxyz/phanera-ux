import type { Metadata } from "next";
import Link from "next/link";
import { ArtTile } from "@/components/landing/art-tile";
import { artSrc } from "@/lib/art";
import { formatPaperDate, PAPERS } from "@/lib/research";

export const metadata: Metadata = {
  title: "Research",
  description: "Studies on AI agents and usability testing, with open code and data.",
  alternates: { canonical: "/research" },
};

export default function ResearchIndex() {
  return (
    <div className="container-marketing py-16 sm:py-24">
      <div className="mx-auto max-w-[720px] text-center">
        <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Research</p>
        <h1 className="text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">What we test, we publish</h1>
        <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">Studies on AI agents and usability testing. Every paper comes with its code and data.</p>
      </div>
      <ul className="mx-auto mt-14 grid max-w-4xl gap-4">
        {PAPERS.map((paper) => (
          <li key={paper.slug}>
            <Link
              href={`/research/${paper.slug}`}
              className="group grid gap-6 rounded-2xl border border-border bg-card p-3 transition-colors hover:border-foreground/30 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center"
            >
              <ArtTile src={artSrc(paper.art)} className="aspect-[4/3]" priority />
              <div className="flex flex-col p-3 sm:py-6 sm:pr-6 sm:pl-0">
                <span className="font-mono text-xs text-muted-foreground">
                  {formatPaperDate(paper.date)} · {paper.status}
                </span>
                <h2 className="mt-3 text-xl leading-snug font-medium tracking-tight text-balance sm:text-2xl">{paper.title}</h2>
                <p className="mt-2 text-pretty text-muted-foreground">{paper.summary}</p>
                <span className="mt-5 text-sm font-medium">Read the paper →</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
