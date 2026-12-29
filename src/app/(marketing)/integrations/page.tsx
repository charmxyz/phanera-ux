import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Integrations",
  description: "Use Phanera from the tools your team already works in.",
  alternates: { canonical: "/integrations" },
};

const INTEGRATIONS = [
  {
    href: "/jira",
    name: "Jira",
    description: "Run usability tests from Jira, file the findings as work items, and re-test them when they're done.",
    cta: "Set up →",
  },
  {
    href: "/docs/api",
    name: "REST API",
    description: "Run tests and read findings from your own scripts, CI or tools.",
    cta: "Read the docs →",
  },
];

export default function Page() {
  return (
    <div className="container-marketing py-16 sm:py-24">
      <div className="mx-auto max-w-[720px] text-center">
        <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Integrations</p>
        <h1 className="text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">
          Use Phanera with your tools
        </h1>
        <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">
          Connect with an API key from <strong className="font-medium text-foreground">Settings → API keys</strong>. API
          access is on request: <a href="mailto:support@phanera.com?subject=Phanera%20API%20access" className="underline underline-offset-4 hover:text-foreground">email support@phanera.com</a>.
        </p>
      </div>
      <ul className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2">
        {INTEGRATIONS.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              className="flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-foreground/30"
            >
              <h2 className="text-lg leading-snug font-medium tracking-tight">{i.name}</h2>
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{i.description}</p>
              <span className="mt-auto pt-4 text-sm font-medium">{i.cta}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
