import type { Metadata } from "next";
import { Backdrop } from "@/components/landing/site/scene";
import Link from "next/link";
import { SceneCard } from "@/components/landing/solution-sections";
import { Fan, Reveal } from "@/components/landing/site/motion";
import { Accent, Curve, Eyebrow, H2, SiteCTA, START_HREF } from "@/components/landing/site/site-sections";
import { solutionsOf } from "@/lib/solutions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Solutions: AI usability testing for every team",
  description: "How QA, research, growth, product and design teams use Phanera's AI personas, and how it fits e-commerce, SaaS, financial services and agencies.",
  alternates: { canonical: "/solutions" },
};

const TONES = ["bg-brand-mist text-brand-ink", "bg-brand-sky text-brand-ink", "bg-brand text-white", "bg-brand-plum text-white", "bg-brand-lime text-brand-ink"];

export default function SolutionsIndex() {
  const useCases = solutionsOf("use-case");
  return (
    <>
      <section className="relative overflow-hidden isolate bg-brand-cream">
        <Backdrop name="corner" className="-z-10" />
        <div className="container-marketing py-24 pb-36 sm:py-32 sm:pb-48">
          <div className="max-w-[640px]">
            <Reveal><Eyebrow>Solutions</Eyebrow></Reveal>
            <Reveal i={1}><h1 className="mt-5 text-[2.6rem] leading-[1.1] tracking-[-0.03em] text-balance sm:text-6xl">One panel of personas. <Accent>Every team.</Accent></h1></Reveal>
            <Reveal i={2}><p className="mt-5 max-w-[500px] font-medium text-pretty sm:text-lg">QA catches broken journeys, research gets answers the same day, growth finds the friction. All from the same tests.</p></Reveal>
            <Reveal i={3}><Link href={START_HREF} className="btn-glow mt-8">Start for free</Link></Reveal>
          </div>
        </div>
        <Curve className="bg-white" />
      </section>
      <section className="overflow-hidden bg-white py-16 sm:py-20">
        <div className="container-marketing">
          <Reveal className="text-center"><Eyebrow>By use case</Eyebrow><h2 className={cn(H2, "mx-auto mt-4 max-w-[700px]")}>Start with the question <Accent>you need answered.</Accent></h2></Reveal>
          <Fan
            className="mt-14 grid lg:grid-cols-5"
            items={useCases.map((s, i) => (
              <Link key={s.slug} href={`/solutions/${s.slug}`} className={cn("on-dark flex min-h-[260px] flex-col rounded-[40px] p-7 shadow-[0_0_24px_-6px_rgb(10_0_80/0.25)] outline-none transition-transform duration-500 hover:-translate-y-3 focus-visible:ring-4 focus-visible:ring-brand/50 lg:min-h-[400px]", i < useCases.length - 1 && "pb-16 lg:pr-12 lg:pb-7", TONES[i])}>
                <h3 className="text-2xl leading-tight tracking-[-0.02em] text-balance">{s.nav.label}</h3>
                <p className="mt-4 mb-6 text-pretty opacity-90">{s.nav.blurb}.</p>
                <span className="btn-soft btn-sm mt-auto self-end">Explore</span>
              </Link>
            ))}
          />
        </div>
      </section>
      <section className="bg-brand-cream py-20 pb-36 sm:py-28 sm:pb-48">
        <div className="container-marketing">
          <Reveal className="text-center"><Eyebrow>By industry</Eyebrow><h2 className={cn(H2, "mx-auto mt-4 max-w-[700px]")}>Personas tuned <Accent>to your market.</Accent></h2></Reveal>
          <ul className="mt-14 grid gap-5 lg:grid-cols-2">
            {solutionsOf("industry").map((s, i) => <Reveal as="li" key={s.slug} i={i % 2} className="h-full"><SceneCard s={s} /></Reveal>)}
          </ul>
        </div>
      </section>
      <SiteCTA />
    </>
  );
}
