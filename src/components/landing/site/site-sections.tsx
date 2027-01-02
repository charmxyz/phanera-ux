import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon, PlusIcon, type PixelIcon } from "@/components/pixel-icons";
import { getAllPosts } from "@/lib/blog";
import { PAPERS } from "@/lib/research";
import { cn } from "@/lib/utils";
import { ExploreForm } from "../explore-form";
import { Cover } from "./cover";
import { Reveal } from "./motion";
import { Backdrop, Dissolve, Scene, type SceneName } from "./scene";

/** Building blocks shared by the home page and every sub-page. */

export const START_HREF = "/login";
export const H2 = "text-[2rem] leading-[1.15] tracking-[-0.025em] text-balance sm:text-[2.75rem] lg:text-5xl lg:leading-[1.18]";
export const Eyebrow = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("text-[15px] font-medium text-foreground", className)}>{children}</p>;
export const Accent = ({ children }: { children: ReactNode }) => <span className="accent-text">{children}</span>;

/** "Faster QA. Fewer broken releases." with accent "Fewer broken releases." */
export function splitAccent(title: string, accent?: string): ReactNode {
  if (!accent || !title.endsWith(accent)) return title;
  return <>{title.slice(0, -accent.length)}<Accent>{accent}</Accent></>;
}

/* ---------------------------------------------------------------- Heroes */
/** Copy on the left, a pixel scene that breaks up into the page on the right, and a curved next section. */
export function SceneHero({ eyebrow, title, scene, children, cta = { href: START_HREF, label: "Start for free" } }: {
  eyebrow: ReactNode; title: ReactNode; scene: SceneName; children: ReactNode; cta?: { href: string; label: string } | null;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-cream">
      <div className="absolute inset-x-0 top-0 -z-10 h-[340px] overflow-hidden sm:h-[400px] lg:inset-y-0 lg:right-0 lg:left-auto lg:h-auto lg:w-[54%] xl:w-[62%]">
        <Scene name={scene} hero />
        <Dissolve />
      </div>
      <div className="container-marketing flex min-h-[560px] flex-col justify-center pt-[330px] pb-28 sm:pt-[390px] lg:min-h-[700px] lg:pt-16 lg:pb-36">
        <div className="max-w-[440px]">
          <Reveal><Eyebrow>{eyebrow}</Eyebrow></Reveal>
          <Reveal i={1}><h1 className="mt-5 text-[2.5rem] leading-[1.12] tracking-[-0.03em] text-balance sm:text-[3.25rem]">{title}</h1></Reveal>
          <Reveal i={2}><p className="mt-5 font-medium text-pretty sm:text-lg">{children}</p></Reveal>
          {cta && <Reveal i={3}><Link href={cta.href} className="btn-glow mt-8">{cta.label}</Link></Reveal>}
        </div>
      </div>
      <Curve className="bg-brand-cream" />
    </section>
  );
}

/** Centred copy on a soft gradient, for index and reference pages. */
export function CenterHero({ eyebrow, title, children, cta, tone = "sky", className }: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode; cta?: { href: string; label: string }; tone?: "sky" | "coral"; className?: string }) {
  return (
    <section className={cn("relative", tone === "sky" ? "bg-[linear-gradient(180deg,#f7f6f3_0%,#e9efff_70%,#fff_100%)]" : "bg-[linear-gradient(180deg,#f7f6f3_0%,#fbe4d9_100%)]", className)}>
      <div className="container-marketing py-20 text-center sm:py-28">
        {eyebrow && <Reveal><Eyebrow>{eyebrow}</Eyebrow></Reveal>}
        <Reveal i={1}><h1 className="mx-auto mt-4 max-w-[860px] text-[2.6rem] leading-[1.1] tracking-[-0.035em] text-balance sm:text-6xl">{title}</h1></Reveal>
        {children && <Reveal i={2}><p className="mx-auto mt-6 max-w-[620px] font-medium text-pretty sm:text-lg">{children}</p></Reveal>}
        {cta && <Reveal i={3}><Link href={cta.href} className="btn-glow mt-8">{cta.label}</Link></Reveal>}
      </div>
    </section>
  );
}

/** The next section's rounded shoulder, drawn at the foot of the one above it. */
export const Curve = ({ className }: { className?: string }) => <div aria-hidden className={cn("absolute inset-x-0 -bottom-px h-12 rounded-tr-[48px] sm:h-[72px] sm:rounded-tr-[110px]", className)} />;

/* ---------------------------------------------------------- Split intro */
export function SplitIntro({ eyebrow, title, children, className }: { eyebrow?: ReactNode; title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("bg-brand-cream", className)}>
      <div className="container-marketing py-16 sm:py-20">
        {eyebrow && <Reveal><Eyebrow className="mb-5">{eyebrow}</Eyebrow></Reveal>}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <Reveal><h2 className={H2}>{title}</h2></Reveal>
          <Reveal i={1} className="text-pretty sm:text-lg">{children}</Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Benefits */
export type Benefit = { icon: PixelIcon; title: string; body: string };
export function Benefits({ title = "Key benefits", items, className }: { title?: string; items: Benefit[]; className?: string }) {
  return (
    <section className={cn("bg-brand-cream", className)}>
      <div className="container-marketing py-14 sm:py-16">
        <Reveal><h2 className="text-3xl tracking-[-0.025em] sm:text-[2.5rem]">{title}</h2></Reveal>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b, i) => (
            <Reveal as="li" key={b.title} i={i % 3} className="h-full">
              <div className="group h-full rounded-[28px] border border-brand-sky p-7 transition-[background-color,box-shadow] duration-500 hover:bg-white hover:shadow-[inset_0_0_24px_0_rgb(128_174_255/0.4)]">
                <b.icon className="size-9 text-brand-sky transition-transform duration-500 group-hover:-translate-y-1 group-hover:text-brand" aria-hidden />
                <h3 className="mt-8 text-xl text-foreground! font-medium tracking-[-0.01em]">{b.title}</h3>
                <p className="mt-2 text-pretty">{b.body}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Flow */
export type FlowStage = { icon: PixelIcon; title: string; items: string[] };
const STAGE_TONES = ["bg-brand-sky text-brand-ink", "bg-brand text-white", "bg-brand-lime text-brand-ink", "bg-brand-plum text-white"];

/** Four coloured stages, left to right, each holding a few chips. */
export function Flow({ title = "How it works", stages, foot }: { title?: string; stages: FlowStage[]; foot?: string }) {
  return (
    <section className="bg-brand-cream">
      <div className="container-marketing py-14 pb-24 sm:py-16 sm:pb-44">
        <Reveal><h2 className="text-3xl tracking-[-0.025em] sm:text-[2.5rem]">{title}</h2></Reveal>
        <div className="mt-10 rounded-[32px] bg-brand-mist p-3 sm:p-4">
          <ol className="grid gap-3 rounded-[24px] border border-brand p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4 lg:gap-7">
            {stages.map((s, i) => (
              <Reveal as="li" key={s.title} i={i} className="relative h-full">
                <div className={cn("on-dark h-full rounded-[18px] p-4", STAGE_TONES[i])}>
                  <s.icon className="size-6" aria-hidden />
                  <h3 className="mt-3 min-h-[3.2rem] text-lg leading-snug font-medium">{s.title}</h3>
                  <ul className="mt-3 grid gap-2">
                    {s.items.map((x) => <li key={x} className="rounded-[10px] bg-brand-cream px-3 py-2 text-sm leading-snug text-foreground">{x}</li>)}
                  </ul>
                </div>
                {i < stages.length - 1 && <ArrowRightIcon aria-hidden className="absolute top-1/2 -right-[22px] hidden size-[18px] lg:block" />}
              </Reveal>
            ))}
          </ol>
          {foot && <p className="px-4 pt-5 pb-3 text-center text-sm text-brand-ink">{foot}</p>}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------- Featured resources */
export type Featured = { href: string; type: string; title: string; body: string };
export function defaultResources(): Featured[] {
  const paper = PAPERS[0];
  const guides = getAllPosts().filter((p) => !p.slug.startsWith("phanera-vs-"));
  return [
    { href: `/research/${paper.slug}`, type: "Research", title: paper.title, body: paper.summary },
    ...guides.slice(0, 2).map((p) => ({ href: `/blog/${p.slug}`, type: "Guide", title: p.title, body: p.description })),
  ];
}

/** Three cards: whichever is hovered or focused opens up, the first by default. */
export function FeaturedResources({ items = defaultResources(), title = "Featured resources", more = { href: "/resources", label: "All resources" } }: { items?: Featured[]; title?: ReactNode; more?: { href: string; label: string } }) {
  return (
    <section className="relative z-10 -mt-12 rounded-tr-[48px] bg-brand-mist sm:-mt-[110px] sm:rounded-tr-[110px]">
      <div className="container-marketing py-20 pb-32 sm:py-24 sm:pb-52">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <Reveal><h2 className={H2}>{title}</h2></Reveal>
          <Link href={more.href} className="btn-soft">{more.label}</Link>
        </div>
        <ul className="group/row mt-10 flex flex-col gap-5 lg:h-[430px] lg:flex-row">
          {items.slice(0, 3).map((r, i) => (
            <li key={r.href} className={cn("min-w-0 transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] lg:basis-0", i === 0 ? "lg:grow-[2] lg:group-has-[li:nth-child(n+2):is(:hover,:focus-within)]/row:grow" : "lg:grow lg:hover:grow-[2] lg:focus-within:grow-[2]")}>
              <Reveal i={i} className="h-full">
                <Link href={r.href} className="group flex h-full flex-col overflow-hidden rounded-[32px] bg-white outline-none focus-visible:ring-3 focus-visible:ring-brand">
                  <Cover seed={r.href} tone={i} className="h-40 shrink-0" />
                  <div className="flex flex-1 flex-col p-6 lg:w-[360px] lg:max-w-full">
                    <span className="w-fit rounded-md bg-brand-mist px-2 py-0.5 text-sm text-brand">{r.type}</span>
                    <h3 className="mt-3 text-xl leading-snug tracking-[-0.015em]">{r.title}</h3>
                    <p className="mt-2 line-clamp-2 text-[15px] text-muted-foreground">{r.body}</p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 font-medium text-brand">Read it <ArrowRightIcon className="size-[18px] transition-transform group-hover:translate-x-1" /></span>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */
export function SiteFAQ({ items, more = true }: { items: readonly (readonly string[])[]; more?: boolean }) {
  return (
    <section className="on-dark relative z-10 -mt-12 rounded-tr-[48px] bg-brand-plum text-white sm:-mt-[110px] sm:rounded-tr-[110px]">
      <div className="container-marketing grid gap-10 py-20 pb-36 sm:py-28 sm:pb-52 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className={H2}>FAQs</h2>
          {more && <Link href="/faqs" className="btn-soft mt-6">All questions</Link>}
        </div>
        <div>
          {items.map(([q, a], i) => (
            <Reveal key={q} i={Math.min(i, 3)} y={18}>
              <details className="group border-b border-white/45 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:transition-[height,content-visibility] [&::details-content]:duration-400 [&::details-content]:[transition-behavior:allow-discrete] open:[&::details-content]:h-auto">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-lg outline-none focus-visible:ring-2 focus-visible:ring-brand-sky sm:text-[1.35rem] [&::-webkit-details-marker]:hidden">
                  {q}<PlusIcon className="size-6 shrink-0 transition-transform duration-400 group-open:rotate-45" aria-hidden />
                </summary>
                <p className="max-w-[640px] pb-6 text-pretty text-white/80">{a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ CTA */
export function SiteCTA({ overlap = true }: { overlap?: boolean }) {
  return (
    <section className={cn("relative isolate z-20 overflow-hidden bg-brand", overlap && "-mt-12 rounded-tr-[48px] sm:-mt-[110px] sm:rounded-tr-[110px]")}>
      <Backdrop name="cta" className="-z-10" />
      <div className="container-marketing py-28 pb-36 text-center sm:py-36 sm:pb-48">
        <Reveal><Eyebrow className="text-brand-ink">Get started</Eyebrow></Reveal>
        <Reveal i={1}><h2 className={cn(H2, "mt-4")}>Start your first usability test.</h2></Reveal>
        <Reveal i={2}><p className="mt-5 text-brand-ink sm:text-lg">Enter your URL and get research insights in minutes.</p></Reveal>
        <Reveal i={3}><ExploreForm id="cta-url" className="mx-auto mt-9 max-w-[620px] [&>div]:rounded-[22px] [&>div]:border-white [&>div]:bg-white [&>div]:p-2 [&>div]:shadow-[0_20px_50px_-20px_rgb(10_0_80/0.45)] [&_button]:h-12 [&_button]:rounded-[16px] [&_button]:bg-brand-ink [&_button]:px-5 [&_button]:text-[15px] [&_input]:h-12" /></Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------------------- Coloured card grid */
export type ToneCard = { icon: PixelIcon; title: string; body: string };
const CARD_TONES = ["bg-brand-sky text-brand-ink", "bg-brand text-white", "bg-brand-plum text-white", "bg-brand-lime text-brand-ink"];

/** Four big coloured cards, two by two. */
export function ToneCards({ eyebrow, title, items }: { eyebrow?: ReactNode; title: ReactNode; items: ToneCard[] }) {
  return (
    <section className="bg-brand-cream py-16 sm:py-24">
      <div className="container-marketing">
        <Reveal className="text-center">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h2 className={cn(H2, "mx-auto mt-4 max-w-[760px]")}>{title}</h2>
        </Reveal>
        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {items.map((x, i) => (
            <Reveal as="li" key={x.title} i={i % 2} className="h-full">
              <div className={cn("on-dark group flex h-full min-h-[280px] flex-col rounded-[40px] p-8 transition-transform duration-500 hover:-translate-y-1.5 sm:p-10", CARD_TONES[i % 4])}>
                <x.icon className="size-12 transition-transform duration-700 group-hover:rotate-6" aria-hidden />
                <h3 className="mt-auto pt-10 text-2xl tracking-[-0.02em] sm:text-[1.75rem]">{x.title}</h3>
                <p className="mt-3 max-w-[440px] text-pretty opacity-90">{x.body}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
