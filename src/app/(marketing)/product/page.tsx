import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, CodeXmlIcon, ServerIcon, SquareKanbanIcon } from "lucide-react";
import { VoxelSculpture } from "@/components/voxel/voxel-sculpture";
import { ExploreForm } from "@/components/landing/explore-form";
import {
  AgentReadiness, FAQ, FinalCTA, Findings, HowItWorks, Personas, Pricing, SectionHeading, SessionEvidence, CustomInstructions, SessionReplaySection,
} from "@/components/landing/sections";

export const metadata: Metadata = {
  title: "Product: AI personas, usability tests and findings",
  description: "How Phanera works: AI personas attempt real tasks on your website in a real browser, then every session becomes a replay, a user journey and prioritised findings.",
  alternates: { canonical: "/product" },
};

const INTEGRATIONS = [
  { icon: SquareKanbanIcon, href: "/jira", name: "Jira", body: "Run tests from Jira, file findings as work items, and re-test them when they're done.", cta: "Set up Jira" },
  { icon: CodeXmlIcon, href: "/docs/api", name: "REST API", body: "Start tests and read findings from your own scripts and CI.", cta: "Read the API docs" },
  { icon: ServerIcon, href: "/self-host", name: "Self-hosting", body: "Open source under MIT. Run it on your own servers with your own Claude API key.", cta: "Self-host Phanera" },
];

function Integrations() {
  return (
    <section id="integrations" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Integrations" title="Fits the way your team ships.">
          Start tests where you already work and send findings where they get fixed.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-3">
          {INTEGRATIONS.map((i) => (
            <Link key={i.href} href={i.href} className="group flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-foreground/30">
              <span className="mb-5 inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background">
                <i.icon className="size-4" />
              </span>
              <p className="font-medium">{i.name}</p>
              <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{i.body}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-medium">
                {i.cta} <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ProductPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#0000000a_1px,transparent_1px),linear-gradient(to_bottom,#0000000a_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_45%_60%_at_75%_50%,black_20%,transparent_100%)]"
        />
        <div className="container-marketing grid items-center gap-4 pt-12 sm:pt-20 lg:min-h-[80vh] lg:grid-cols-[1fr_1.1fr] lg:py-16">
          <div className="max-w-[560px]">
            <p className="mb-6 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Product</p>
            <h1 className="text-[2.6rem] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">
              AI personas that test your website for you.
            </h1>
            <p className="mt-6 max-w-[480px] text-pretty text-muted-foreground sm:text-lg">
              Describe who your users are and what they need to do. Phanera sends AI personas through the task in a real browser, then turns every session into replays and prioritised findings.
            </p>
            <ExploreForm className="mt-9 max-w-lg" id="product-hero-url" />
            <p className="mt-3 text-xs text-muted-foreground">Free for your first 5 usability tests. No card needed.</p>
          </div>
          <VoxelSculpture name="honeycomb" className="-mx-4 h-[46vh] min-h-[320px] sm:mx-0 lg:h-[620px]" />
        </div>
      </section>
      <Personas id="personas" />
      <HowItWorks />
      <CustomInstructions />
      <SessionEvidence />
      <SessionReplaySection />
      <Findings />
      <AgentReadiness />
      <Integrations />
      <Pricing />
      <FAQ />
      <FinalCTA />
    </>
  );
}
