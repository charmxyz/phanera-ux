import type { Metadata } from "next";
import { Backdrop } from "@/components/landing/site/scene";
import Link from "next/link";
import { BrainIcon, CodeXmlIcon, EyeIcon, GlobeIcon, ServerIcon, SquareKanbanIcon, WrenchIcon } from "@/components/pixel-icons";
import { AgentReadiness, CustomInstructions, FAQS, Findings, HowItWorks, Personas, SectionHeading, SessionEvidence, SessionReplaySection } from "@/components/landing/sections";
import { PlatformDiagram } from "@/components/landing/site/platform-diagram";
import { Reveal } from "@/components/landing/site/motion";
import { Accent, FeaturedResources, START_HREF, SiteCTA, SiteFAQ, SplitIntro, ToneCards } from "@/components/landing/site/site-sections";

export const metadata: Metadata = {
  title: "Product: AI personas, usability tests and findings",
  description: "How Phanera works: AI personas attempt real tasks on your website in a real browser, then you get replays, user journeys and prioritised findings.",
  alternates: { canonical: "/product" },
};

const DIFFERENCE = [
  { icon: GlobeIcon, title: "A real browser, your real site", body: "Personas click, type and scroll on live pages, on desktop and mobile. Nothing to install." },
  { icon: BrainIcon, title: "People, not prompts", body: "Each one has a goal, habits and a limit to their patience. They don't all get stuck in the same place." },
  { icon: EyeIcon, title: "Every claim has proof", body: "An independent review checks each session, and every finding links to the step where it happened." },
  { icon: WrenchIcon, title: "Ready to act on", body: "High, medium and low, each with a suggested fix and a link you can share." },
];

const INTEGRATIONS = [
  { icon: SquareKanbanIcon, href: "/jira", name: "Jira", body: "Run tests from Jira, file findings as work items, and re-test them when they're done.", cta: "Set up Jira" },
  { icon: CodeXmlIcon, href: "/docs/api", name: "REST API", body: "Start tests and read findings from your own scripts and CI.", cta: "Read the docs" },
  { icon: ServerIcon, href: "/self-host", name: "Self-hosting", body: "Open source under MIT. Run it on your own servers with your own Claude API key.", cta: "Self-host" },
];

function Integrations() {
  return (
    <section id="integrations" className="scroll-mt-16 bg-brand-cream pt-16 pb-32 sm:pt-24 sm:pb-52">
      <div className="container-marketing">
        <SectionHeading eyebrow="Integrations" title={<>Fits the way <Accent>your team ships.</Accent></>} />
        <ul className="grid gap-5 md:grid-cols-3">
          {INTEGRATIONS.map((x, i) => (
            <Reveal as="li" key={x.href} i={i} className="h-full">
              <div className="flex h-full flex-col rounded-[32px] border border-brand-sky p-8 transition-[background-color,box-shadow] duration-500 hover:bg-white hover:shadow-[inset_0_0_24px_0_rgb(128_174_255/0.4)]">
                <x.icon className="size-9 text-brand" aria-hidden />
                <h3 className="mt-8 text-2xl tracking-[-0.02em]">{x.name}</h3>
                <p className="mt-2 mb-7 text-pretty">{x.body}</p>
                <Link href={x.href} className="btn-soft btn-sm mt-auto self-start">{x.cta}</Link>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function ProductPage() {
  return (
    <>
      <section className="relative bg-brand-cream">
        <Backdrop name="platform" />
        <div className="container-marketing relative py-16 text-center sm:py-24">
          <Reveal><h1 className="mx-auto max-w-[860px] text-[2.6rem] leading-[1.1] tracking-[-0.035em] text-balance sm:text-6xl">The test panel <Accent>that never sleeps.</Accent></h1></Reveal>
          <Reveal i={1}><p className="mx-auto mt-6 max-w-[600px] font-medium text-pretty sm:text-lg">Describe your users and what they need to do. Phanera sends AI personas through it in a real browser and brings back the evidence.</p></Reveal>
          <Reveal i={2}><Link href={START_HREF} className="btn-glow mt-8">Start for free</Link></Reveal>
          <PlatformDiagram />
        </div>
      </section>
      <SplitIntro eyebrow="The platform" title={<>From a URL <Accent>to a list of fixes.</Accent></>}>
        <p>Paste your address and Phanera reads the site, suggests who is likely to use it and proposes tasks worth testing. Change any of it, then press run.</p>
        <p className="mt-5">A few minutes later you have a replay of every session, the path each persona took, and the problems in order of how much they hurt.</p>
      </SplitIntro>
      <ToneCards eyebrow="The Phanera difference" title={<>Built to be believed, <Accent>not just read.</Accent></>} items={DIFFERENCE} />
      <HowItWorks />
      <Personas id="personas" />
      <CustomInstructions />
      <SessionEvidence />
      <SessionReplaySection />
      <Findings />
      <AgentReadiness />
      <Integrations />
      <FeaturedResources />
      <SiteFAQ items={FAQS.slice(0, 6)} />
      <SiteCTA />
    </>
  );
}
