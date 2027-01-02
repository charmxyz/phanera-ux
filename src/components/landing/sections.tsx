import { Suspense } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/session";
import { CheckIcon, FileSearchIcon, NetworkIcon, ScanTextIcon, CodeXmlIcon } from "@/components/pixel-icons";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { DashboardDemo } from "./demo/dashboard-demo";
import { ReplayDemo, SessionDemo } from "./demo/session-demo";
import { FINDINGS, SEV_DOT, personaSeed } from "./demo/shop-session";
import { Reveal } from "./site/motion";
import { Accent, Eyebrow, H2 } from "./site/site-sections";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, children }: { eyebrow?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-[760px] text-center">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className={cn(H2, "mt-4")}>{title}</h2>
      {children && <p className="mx-auto mt-5 max-w-[640px] text-pretty sm:text-lg">{children}</p>}
    </Reveal>
  );
}

/* --------------------------------------------------------- How it works */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="How it works" title={<>Watch AI personas <Accent>test your product.</Accent></>}>
          Persona-based testing, automated: each AI persona navigates your website in a real browser, interacting with pages and attempting to complete tasks.
        </SectionHeading>
        <DashboardDemo />
        <p className="mt-4 text-center text-xs text-muted-foreground">The Phanera dashboard, testing northcart.shop, a mock store built for this demo.</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Personas */
const EXAMPLE_PERSONAS = [
  { name: "Alex", role: "First-time visitor", goal: "Saving time and avoiding anything that feels complicated.", behaviour: "Skims headings", trait: "Impatient" },
  { name: "Sam", role: "Budget owner", goal: "Not being blamed for a costly decision.", behaviour: "Reads the fine print", trait: "Skeptical" },
  { name: "Taylor", role: "Technical evaluator", goal: "Keeping their existing setup stable and under control.", behaviour: "Goes straight to docs", trait: "Thorough" },
  { name: "Morgan", role: "AI assistant", goal: "Giving its user an answer they can rely on.", behaviour: "Reads structure, not visuals", trait: "Literal" },
];

export function Personas({ id = "product" }: { id?: string }) {
  return (
    <section id={id} className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="AI personas" title={<>Different personas. <Accent>Different perspectives.</Accent></>}>
          Generate synthetic user personas with different motivations and behaviours, and watch them attempt the same task on your website.
        </SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXAMPLE_PERSONAS.map((p) => (
            <Card key={p.name} size="sm" className="gap-4">
              <CardHeader className="flex flex-row items-center gap-3">
                <AntAvatar seed={p.name} size={36} />
                <div>
                  <CardTitle className="text-sm">{p.name}</CardTitle>
                  <CardDescription className="text-xs">{p.role}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <p className="text-pretty">{p.goal}</p>
                <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                  <span className="rounded-md border border-border px-2 py-0.5">{p.behaviour}</span>
                  <span className="rounded-md border border-border px-2 py-0.5">{p.trait}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">Phanera suggests AI personas for your website. Edit them or describe your own.</p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ Session evidence */
export function SessionEvidence() {
  return (
    <section id="journeys" className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="User journeys" title={<>Understand what works <Accent>and what doesn&apos;t.</Accent></>}>
          Review user journeys, screenshots, task outcomes and the issues that affected each experience.
        </SectionHeading>
        <div className="mx-auto max-w-[1200px]">
          <SessionDemo />
          <p className="mt-4 text-center text-xs text-muted-foreground">One persona&apos;s session from the test above. Screenshots are of the mock store.</p>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Session replay */
export function SessionReplaySection() {
  return (
    <section id="replays" className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Session replays" title={<>See every step, <Accent>as they saw it.</Accent></>}>
          Step through each session with the screenshot, the action taken and the persona&apos;s reasoning at every step.
        </SectionHeading>
        <div className="mx-auto max-w-[1200px] rounded-2xl border border-border bg-card p-4 sm:p-6">
          <ReplayDemo />
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------- Custom instructions */
export function CustomInstructions() {
  const steps = [
    { a: "Type", t: "demo@northcart.shop", into: "Email address" },
    { a: "Type", t: "••••••••", into: "Password" },
    { a: "Click", t: "Sign in" },
    { a: "Click", t: "Reorder" },
  ];
  return (
    <section id="custom-instructions" className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Custom instructions" title={<>Test what&apos;s <Accent>behind the login.</Accent></>}>
          Give personas a test account, form details or exact steps, in your own words.
        </SectionHeading>
        <div className="mx-auto grid max-w-[1200px] gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">You write</p>
              <Badge>Startup plan</Badge>
            </div>
            <p className="mt-5 leading-relaxed text-pretty sm:text-lg">
              Log in with <span className="rounded bg-primary/10 px-1">demo@northcart.shop</span>, password <span className="rounded bg-primary/10 px-1">Test1234</span>. Then find your last order and reorder it, but stop before paying.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <p className="text-sm font-medium">Personas do</p>
            <ol className="mt-5 grid gap-2.5 text-sm">
              {steps.map((s) => (
                <li key={s.t} className="flex items-baseline gap-3">
                  <span className="w-10 shrink-0 text-muted-foreground">{s.a}</span>
                  <span className="font-medium">{s.t}</span>
                  {s.into && <span className="ml-auto text-xs text-muted-foreground">{s.into}</span>}
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Passwords are encrypted, hidden from personas and reports, and deleted when the test starts.{" "}
          <Link href="/blog/custom-instructions" className="underline underline-offset-2 hover:text-foreground">How it works</Link>
        </p>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- Findings */
// The findings from the northcart.shop test in the demo above.
const BOARD = (["Low", "Medium", "High"] as const).map((sev) => ({ label: sev, dot: SEV_DOT[sev], items: FINDINGS.filter((f) => f.sev === sev) }));

export function Findings() {
  return (
    <section id="findings" className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Usability findings" title={<>Turn findings <Accent>into improvements.</Accent></>}>
          Get prioritised usability findings, supporting evidence and suggested fixes in one shareable report.
        </SectionHeading>
        <div className="mx-auto grid max-w-[1200px] gap-3 md:grid-cols-3">
          {BOARD.map((col) => (
            <div key={col.label} className="flex flex-col gap-2.5 rounded-2xl bg-brand-mist p-3">
              <div className="flex items-center gap-2 px-1 text-sm">
                <span className={cn("size-2 rounded-full", col.dot)} />
                <span className="font-medium">{col.label}</span>
                <span className="text-xs text-muted-foreground">{col.items.length}</span>
              </div>
              {col.items.map((f) => (
                <div key={f.t} className="grid gap-2.5 rounded-xl border border-border bg-card p-3.5 shadow-xs">
                  <p className="text-sm leading-snug font-medium">{f.t}</p>
                  <div className="flex items-center gap-1.5">
                    {f.p.map((n) => <AntAvatar key={n} seed={personaSeed(n)} size={18} />)}
                    <span className="text-xs text-muted-foreground">{f.p.join(", ")}</span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Agent readiness */
export function AgentReadiness() {
  const items = [
    { icon: FileSearchIcon, t: "Can they find your pages?", d: "Sitemaps, robots rules and llms.txt." },
    { icon: CodeXmlIcon, t: "Can they read them?", d: "Headings, landmarks and labels." },
    { icon: NetworkIcon, t: "Can they get around?", d: "Links and buttons they can use without guessing." },
    { icon: ScanTextIcon, t: "Do they get you right?", d: "Whether they describe your product accurately." },
  ];
  return (
    <section id="ai-accessibility" className="scroll-mt-16 py-16 sm:py-24">
      <div className="container-marketing grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="mb-4 text-[15px] font-medium">AI accessibility</p>
          <h2 className={H2}>Ready for <Accent>AI assistants too.</Accent></h2>
          <p className="mt-5 text-pretty sm:text-lg">
            More buyers now ask ChatGPT and other assistants about products. Phanera checks whether those assistants can find, read and use your pages.
          </p>
        </div>
        <div className="grid gap-2">
          {items.map((i) => (
            <div key={i.t} className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
              <i.icon className="mt-0.5 size-[18px] text-primary" />
              <div><p className="text-sm font-medium">{i.t}</p><p className="text-sm text-muted-foreground">{i.d}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Pricing */
const TIERS = [
  {
    name: "Free", price: "£0", period: "/month", cta: "Start for free", href: "/login",
    features: ["5 usability tests", "Up to 3 AI personas per test", "10 pages per website analysis", "Usability findings", "Shareable report"],
  },
  {
    name: "Startup", was: "£50", off: "50% off", price: "£25", period: "/month", cta: "Sign up", href: "/login", highlight: true,
    features: ["10 usability tests every month", "Up to 10 AI personas per test", "50 pages per website analysis", "Longer sessions: 30 actions, 10 minutes per persona", "Custom instructions: logins, forms and exact steps", "Screenshots of every step"],
  },
  {
    name: "Enterprise", price: "Custom", period: "", cta: "Contact us", href: "/contact",
    features: ["Higher usage limits", "Custom deployment requirements", "Advanced integrations", "Team features"],
  },
];

type Tier = (typeof TIERS)[number];

const TierLink = ({ tier, signedIn = false }: { tier: Tier; signedIn?: boolean }) => (
  <Link href={signedIn ? "/dashboard" : tier.href} className={cn("mt-auto self-start", tier.highlight ? "btn-glow bg-white!" : "btn-soft")}>{signedIn ? "Go to dashboard" : tier.cta}</Link>
);

async function SignUpLink({ tier }: { tier: Tier }) {
  return <TierLink tier={tier} signedIn={Boolean(await getOptionalUser())} />;
}

export function Pricing({ heading = true }: { heading?: boolean }) {
  return (
    <section id="pricing" className={cn("scroll-mt-16 bg-brand-cream pb-28 sm:pb-48", heading ? "pt-20 sm:pt-24" : "pt-4")}>
      <div className="container-marketing">
        {heading && <SectionHeading eyebrow="Pricing" title={<>Start free. <Accent>Scale when you&apos;re ready.</Accent></>} />}
        <ul className="grid items-stretch gap-5 lg:grid-cols-3">
          {TIERS.map((t, i) => (
            <Reveal as="li" key={t.name} i={i} className="h-full">
              <div className={cn("flex h-full flex-col rounded-[40px] p-8 sm:p-10", t.highlight ? "on-dark bg-brand-plum text-white" : "bg-brand-mist")}>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-2xl tracking-[-0.02em]">{t.name}</h3>
                  {t.highlight && <span className="rounded-full border border-white/40 px-3 py-1 text-sm">Most popular</span>}
                </div>
                <p className="mt-6">
                  <span className={cn("text-6xl tracking-[-0.05em]", t.highlight ? "text-brand-lime" : "text-brand")}>{t.price}</span>
                  <span className="ml-1 opacity-80">{t.period}</span>
                  {t.was && <span className="ml-3 inline-flex items-center gap-2 align-[0.5em] text-lg"><s className="opacity-65"><span className="sr-only">Was </span>{t.was}</s><span className="rounded-full bg-brand-lime px-2.5 py-0.5 text-sm text-brand-ink">{t.off}</span></span>}
                </p>
                <ul className={cn("my-8 grid border-t", t.highlight ? "border-white/25" : "border-brand-sky/60")}>
                  {t.features.map((f) => (
                    <li key={f} className={cn("flex gap-3 border-b py-3 text-[15px]", t.highlight ? "border-white/25" : "border-brand-sky/60")}>
                      <CheckIcon className={cn("mt-0.5 size-[18px] shrink-0", t.highlight ? "text-brand-lime" : "text-brand")} aria-hidden />{f}
                    </li>
                  ))}
                </ul>
                {t.href === "/login" ? <Suspense fallback={<TierLink tier={t} />}><SignUpLink tier={t} /></Suspense> : <TierLink tier={t} />}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------- FAQ */
export const FAQS = [
  ["What is Phanera?", "Phanera is an AI usability testing platform. AI personas attempt real tasks on your website in real browsers, and Phanera turns their sessions into research insights: task outcomes, session replays and prioritised usability findings."],
  ["How does it work?", "Add your URL and a user task, like \u201ccan a new visitor find pricing?\u201d. Phanera analyses your website, suggests AI personas and sends each one through the task. An independent review of every session produces the research insights."],
  ["Are the personas real people?", "No. AI personas are synthetic users with distinct motivations and behaviours. They surface usability issues early and cheaply, and complement rather than replace research with real customers."],
  ["What is persona-based testing?", "Persona-based testing means testing your product from the point of view of specific user personas, each with their own goal, context and patience, instead of one generic tester. Phanera automates it: every AI persona attempts the same task, so you can see which kinds of users succeed and which get stuck."],
  ["How do I create an AI persona?", "Paste your website's URL into Phanera and it suggests AI personas based on your pages. You can edit them or describe your own: give each one a goal, the context they arrive in, how they behave and how patient they are. If you already have user personas from research, paste in their details."],
  ["Does it cover AI assistants too?", "Yes. Every usability test includes an AI assistant persona, plus an AI accessibility report on whether assistants can find, read and use your pages."],
  ["Can I test any website?", "Any public website. Localhost and private networks aren't supported."],
  ["Can personas log in or fill in forms?", "Yes, on the Startup plan. Add custom instructions with a test account or form details, and personas use them. Passwords are encrypted, hidden from the personas and reports, and deleted when the test starts."],
  ["How long does a usability test take?", "Usually a few minutes. You can follow each AI persona live while it works."],
  ["How much does Phanera cost?", "The Free plan includes 5 usability tests with up to 3 AI personas each. The Startup plan is £25/month for 10 usability tests a month with up to 10 AI personas each, paid by card or PayPal and cancellable anytime."],
];
