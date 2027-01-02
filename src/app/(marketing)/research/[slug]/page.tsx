import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRightIcon, DownloadIcon } from "@/components/pixel-icons";
import { ArtTile } from "@/components/landing/art-tile";
import { buttonVariants } from "@/components/ui/button";
import { artSrc } from "@/lib/art";
import { brandedTitle, SITE_URL } from "@/lib/blog";
import { formatPaperDate, getPaper, PAPERS, type Paper } from "@/lib/research";
import { CopyCodeButtons } from "../../blog/[slug]/copy-code";

export function generateStaticParams() {
  return PAPERS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/research/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const paper = getPaper(slug);
  if (!paper) return {};
  return {
    title: { absolute: brandedTitle(paper.title) },
    description: paper.summary,
    alternates: { canonical: `/research/${paper.slug}` },
    openGraph: {
      type: "article",
      title: paper.title,
      description: paper.summary,
      url: `/research/${paper.slug}`,
      publishedTime: paper.date,
      siteName: "Phanera",
    },
    twitter: {
      card: "summary_large_image",
      title: paper.title,
      description: paper.summary,
    },
    other: {
      citation_title: paper.title,
      citation_author: paper.authors,
      citation_publication_date: paper.date.replaceAll("-", "/"),
      citation_doi: paper.doi,
      citation_pdf_url: `${SITE_URL}${paper.pdf}`,
    },
  };
}

function RecallChart({ chart }: { chart: NonNullable<Paper["chart"]> }) {
  const top = Math.max(...chart.bars.map((b) => b.value));
  return (
    <figure className="mt-12 rounded-2xl border border-border bg-card p-6 sm:p-8">
      <div className="grid gap-4">
        {chart.bars.map((bar) => (
          <div key={bar.label} className="grid grid-cols-[8.5rem_1fr_3rem] items-center gap-3 text-sm sm:grid-cols-[10rem_1fr_3rem]">
            <span className="text-muted-foreground">{bar.label}</span>
            <div className="h-3 rounded-full bg-muted" role="presentation">
              <div className={bar.value === top ? "h-full rounded-full bg-foreground" : "h-full rounded-full bg-foreground/35"} style={{ width: `${bar.value}%` }} />
            </div>
            <span className="text-right font-mono tabular-nums">{bar.value}%</span>
          </div>
        ))}
      </div>
      <figcaption className="mt-5 text-xs text-muted-foreground">{chart.caption}</figcaption>
    </figure>
  );
}

// The slug is read inside <Suspense> so the breadcrumb and layout stay in the shared
// prefetch and navigations from /research are instant (Next 16.3 instant navigations).
export default function PaperPage({ params }: PageProps<"/research/[slug]">) {
  return (
    <article className="py-16 sm:py-24">
      <div className="container-reading">
        <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs text-muted-foreground">
          <Link href="/research" className="hover:text-foreground">
            Research
          </Link>
        </nav>
        <Suspense fallback={<PaperSkeleton />}>
          <PaperBody params={params} />
        </Suspense>
      </div>
    </article>
  );
}

function PaperSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="h-10 w-4/5 rounded-lg bg-muted sm:h-12" />
      <div className="mt-3 h-10 w-3/5 rounded-lg bg-muted sm:h-12" />
      <div className="mt-5 h-5 w-full rounded bg-muted" />
      <div className="mt-2 h-5 w-2/3 rounded bg-muted" />
      <div className="mt-8 flex gap-2">
        <div className="h-8 w-36 rounded-lg bg-muted" />
        <div className="h-8 w-20 rounded-lg bg-muted" />
        <div className="h-8 w-32 rounded-lg bg-muted" />
      </div>
      <div className="mt-12 h-44 rounded-2xl bg-muted" />
    </div>
  );
}

async function PaperBody({ params }: { params: PageProps<"/research/[slug]">["params"] }) {
  const { slug } = await params;
  const paper = getPaper(slug);
  if (!paper) notFound();

  const url = `${SITE_URL}/research/${paper.slug}`;
  const doiUrl = `https://doi.org/${paper.doi}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ScholarlyArticle",
        headline: paper.title,
        alternativeHeadline: paper.subtitle,
        abstract: paper.abstract,
        datePublished: paper.date,
        author: paper.authors.map((name) => ({
          "@type": "Person",
          name,
          affiliation: { "@type": "Organization", name: "Phanera" },
        })),
        publisher: { "@type": "Organization", name: "Phanera", url: SITE_URL },
        identifier: {
          "@type": "PropertyValue",
          propertyID: "DOI",
          value: paper.doi,
        },
        sameAs: doiUrl,
        encoding: {
          "@type": "MediaObject",
          contentUrl: `${SITE_URL}${paper.pdf}`,
          encodingFormat: "application/pdf",
        },
        mainEntityOfPage: url,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Phanera", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "Research",
            item: `${SITE_URL}/research`,
          },
          { "@type": "ListItem", position: 3, name: paper.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <h1 className="text-3xl leading-[1.08] font-medium tracking-[-0.03em] text-balance sm:text-[2.75rem]">{paper.title}</h1>
      {paper.subtitle && <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">{paper.subtitle}</p>}
      <p className="mt-6 font-mono text-xs text-muted-foreground">
        {paper.authors.join(", ")} · <time dateTime={paper.date}>{formatPaperDate(paper.date)}</time> · {paper.status}
      </p>

      <div className="mt-8 flex flex-wrap gap-2">
        <a href={paper.pdf} download className={buttonVariants()}>
          <DownloadIcon /> Download PDF
        </a>
        <a href={doiUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
          DOI <ArrowUpRightIcon />
        </a>
        <a href={paper.code} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
          Code and data <ArrowUpRightIcon />
        </a>
      </div>

      <ArtTile size="lg" src={artSrc(paper.art)} className="mt-10 aspect-[16/9]" priority />
      {paper.chart && <RecallChart chart={paper.chart} />}

      <section className="mt-12" aria-labelledby="findings">
        <h2 id="findings" className="text-lg font-medium tracking-tight">
          Key findings
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {paper.findings.map((f) => (
            <li key={f.stat} className="rounded-2xl border border-border p-6">
              <p className="text-4xl font-medium tracking-[-0.03em]">{f.stat}</p>
              <p className="mt-1 font-medium">{f.label}</p>
              <p className="mt-3 text-sm text-pretty text-muted-foreground">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="abstract">
        <h2 id="abstract" className="text-lg font-medium tracking-tight">
          Abstract
        </h2>
        <p className="mt-3 leading-relaxed text-pretty text-muted-foreground">{paper.abstract}</p>
      </section>

      <section className="mt-12" aria-labelledby="cite">
        <h2 id="cite" className="text-lg font-medium tracking-tight">
          Cite
        </h2>
        <div id="cite-block" className="blog-prose mt-3">
          <pre>
            <code>{paper.bibtex}</code>
          </pre>
        </div>
        <CopyCodeButtons containerId="cite-block" />
      </section>
    </>
  );
}
