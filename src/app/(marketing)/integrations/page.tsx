import type { Metadata } from "next";
import Link from "next/link";
import { CodeXmlIcon, SquareKanbanIcon } from "@/components/pixel-icons";
import { Reveal } from "@/components/landing/site/motion";
import { Accent, CenterHero, SiteCTA } from "@/components/landing/site/site-sections";

export const metadata: Metadata = {
  title: "Integrations: Jira and REST API",
  description: "Connect AI usability testing to the tools your team already uses. Run tests and file findings from Jira, or build your own workflow with the REST API.",
  alternates: { canonical: "/integrations" },
};

const INTEGRATIONS = [
  {
    href: "/jira",
    name: "Jira",
    icon: SquareKanbanIcon,
    tone: "bg-brand text-white",
    description: "Run usability tests from Jira, file the findings as work items, and re-test them when they're done.",
    cta: "Set up",
  },
  {
    href: "/docs/api",
    name: "REST API",
    icon: CodeXmlIcon,
    tone: "bg-brand-sky text-brand-ink",
    description: "Run tests and read findings from your own scripts, CI or tools.",
    cta: "Read the docs",
  },
];

export default function Page() {
  return (
    <>
      <CenterHero eyebrow="Integrations" title={<>Works where <Accent>your team works.</Accent></>}>
        Connect with an API key from Settings → API keys. API access is on request: <a href="mailto:support@phanera.com?subject=Phanera%20API%20access" className="text-brand underline underline-offset-4">email support@phanera.com</a>.
      </CenterHero>
      <ul className="container-marketing grid gap-5 pt-4 pb-36 sm:grid-cols-2 sm:pb-44">
        {INTEGRATIONS.map((i, n) => (
          <Reveal as="li" key={i.href} i={n} className="h-full">
            <Link href={i.href} className={`on-dark flex h-full min-h-[320px] flex-col rounded-[40px] p-8 outline-none transition-transform duration-500 hover:-translate-y-2 focus-visible:ring-4 focus-visible:ring-brand/50 sm:p-10 ${i.tone}`}>
              <i.icon className="size-12" aria-hidden />
              <h2 className="mt-auto pt-10 text-3xl tracking-[-0.025em]">{i.name}</h2>
              <p className="mt-3 max-w-[420px] text-pretty opacity-90">{i.description}</p>
              <span className="btn-soft btn-sm mt-7 self-start">{i.cta}</span>
            </Link>
          </Reveal>
        ))}
      </ul>
      <SiteCTA />
    </>
  );
}
