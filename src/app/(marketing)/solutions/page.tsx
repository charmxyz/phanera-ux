import type { Metadata } from "next";
import { SolutionCard } from "@/components/landing/solution-sections";
import { solutionsOf } from "@/lib/solutions";

export const metadata: Metadata = {
  title: "Solutions: AI usability testing for every team",
  description: "How QA, research, growth, product and design teams use Phanera's AI personas, and how it fits e-commerce, SaaS, financial services and agencies.",
  alternates: { canonical: "/solutions" },
};

const GROUPS = [
  { kind: "use-case" as const, title: "By use case", body: "The jobs teams hire Phanera for." },
  { kind: "industry" as const, title: "By industry", body: "Personas and tasks tuned to your market." },
];

export default function SolutionsIndex() {
  return (
    <div className="container-marketing py-16 sm:py-24">
      <div className="max-w-[720px]">
        <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Solutions</p>
        <h1 className="text-[2.6rem] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl">One set of AI personas. Every team.</h1>
        <p className="mt-5 max-w-[540px] text-pretty text-muted-foreground sm:text-lg">
          QA catches broken journeys, research gets answers the same day, growth finds the friction. All from the same tests.
        </p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.kind} className="mt-20">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-4">
            <h2 className="text-2xl font-medium tracking-tight">{g.title}</h2>
            <p className="text-sm text-muted-foreground">{g.body}</p>
          </div>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {solutionsOf(g.kind).map((s) => <SolutionCard key={s.slug} s={s} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
