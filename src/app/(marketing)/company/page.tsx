import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { GithubMark } from "@/components/brand/github-mark";
import { HeroFlower } from "@/components/landing/flower/hero-flower";
import { buttonVariants } from "@/components/ui/button";
import { CONTACT_EMAIL, GITHUB_URL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "About Phanera",
  description: "Phanera builds AI personas that test websites in real browsers, so every team can see what to fix before their customers do. Open source under MIT.",
  alternates: { canonical: "/company" },
};

const PRINCIPLES = [
  { t: "Evidence over opinion", d: "Every finding comes with the steps and screenshots behind it, so the debate is about what happened, not who's most senior." },
  { t: "Honest about limits", d: "AI personas complement research with real people. They don't replace it, and we say so." },
  { t: "Open by default", d: "The code is MIT-licensed on GitHub. Self-host it with your own API key and pay nothing for the app." },
  { t: "Careful with your site", d: "Personas never buy anything or submit forms that change data. They look, click and read." },
];

const FACTS = [
  { v: "MIT", l: "Open-source licence" },
  { v: "Chromium", l: "Every session runs in a real browser" },
  { v: "Claude", l: "The models behind every persona" },
];

export default function CompanyPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div className="container-marketing relative z-10 pt-12 sm:pt-24 lg:py-28">
          <div className="max-w-[560px]">
            <p className="mb-6 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Company</p>
            <h1 className="text-[2.6rem] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
              Usability testing for every team.
            </h1>
            <p className="mt-6 max-w-[480px] text-pretty text-muted-foreground sm:text-lg">
              Phanera is an independent software company. We build AI personas that use websites in real browsers, so anyone shipping a product can see what to fix before their customers find it.
            </p>
          </div>
        </div>
        <div className="relative -mt-6 h-[46vh] min-h-[320px] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-auto lg:w-[58%]">
          <HeroFlower />
        </div>
        <div aria-hidden className="fade-edge-b pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-32" />
      </section>

      <section className="py-24">
        <div className="container-marketing grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Why we exist</p>
            <h2 className="text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">Most teams ship without watching anyone use it.</h2>
          </div>
          <div className="grid gap-5 text-pretty text-muted-foreground sm:text-lg">
            <p>
              Usability testing works. It also takes weeks to recruit, schedule and write up, so most teams do it rarely or not at all. Problems a five-minute session would have caught reach customers instead.
            </p>
            <p>
              We think every team should be able to test a journey the same day they build it. Phanera sends AI personas, each with its own goals and habits, through your website and shows you where they struggled and why. Then you take the open questions to real people.
            </p>
          </div>
        </div>
      </section>

      <section className="py-24">
        <div className="container-marketing">
          <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">What we believe</p>
          <div className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {PRINCIPLES.map((p, i) => (
              <div key={p.t} className="border-t border-foreground pt-5">
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                <p className="mt-3 text-lg font-medium tracking-tight">{p.t}</p>
                <p className="mt-2 text-sm text-pretty text-muted-foreground">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-12">
        <div className="container-marketing">
          <dl className="grid border-y border-border sm:grid-cols-3">
            {FACTS.map((f, i) => (
              <div key={f.v} className={i ? "border-t border-border py-8 sm:border-t-0 sm:border-l sm:px-8" : "py-8"}>
                <dt className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl">{f.v}</dt>
                <dd className="mt-2 text-sm text-muted-foreground">{f.l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="py-24">
        <div className="container-reading text-center">
          <h2 className="text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">Talk to us.</h2>
          <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">Questions, partnerships, higher limits or a custom deployment. We read every message.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            <a href={`mailto:${CONTACT_EMAIL}`} className={buttonVariants({ size: "lg", className: "gap-1.5" })}>
              Contact us <ArrowRightIcon className="size-4" />
            </a>
            <a href={GITHUB_URL} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg", className: "gap-1.5" })}>
              <GithubMark className="size-4" /> GitHub
            </a>
            <Link href="/solutions" className={buttonVariants({ variant: "ghost", size: "lg" })}>See solutions</Link>
          </div>
        </div>
      </section>
    </>
  );
}
