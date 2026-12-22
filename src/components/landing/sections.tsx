import Link from "next/link";
import { CheckIcon, ClipboardCheckIcon, FileSearchIcon, GlobeIcon, MousePointerClickIcon, NetworkIcon, ScanEyeIcon, ScanTextIcon, CodeXmlIcon, UsersIcon, TextCursorInputIcon, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { buttonVariants } from "@/components/ui/button";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { CONTACT_EMAIL } from "@/lib/contact";
import { AntMarch } from "./ants/ant-march";
import { DashboardDemo } from "./demo/dashboard-demo";
import { ReplayDemo, SessionDemo } from "./demo/session-demo";
import { FINDINGS, SEV_DOT, personaSeed } from "./demo/shop-session";
import { HeroFlower } from "./flower/hero-flower";
import { ExploreForm } from "./explore-form";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, icon: Icon, title, children }: { eyebrow?: string; icon?: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto mb-12 max-w-[720px] text-center">
      {eyebrow && (
        <p className="mb-4 flex items-center justify-center gap-2 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">
          {Icon && <Icon className="size-3.5" />}
          {eyebrow}
        </p>
      )}
      <h2 className="text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">{title}</h2>
      {children && <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">{children}</p>}
    </div>
  );
}

/* ----------------------------------------------------------------- Hero */
export function Hero() {
  return (
    <section id="start" className="relative isolate flex min-h-[90vh] flex-col overflow-hidden bg-background text-foreground lg:justify-center">
      <div className="container-marketing relative z-10 pt-12 pb-0 sm:pt-24 lg:py-28">
        <div className="max-w-[540px]">
          <p className="mb-6 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Phanera · AI user research</p>
          <h1 className="text-[2.6rem] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.5rem]">
            See your product through your users&apos; eyes.
          </h1>
          <p className="mt-6 max-w-[460px] text-pretty text-muted-foreground sm:text-lg">
            AI personas explore your website and attempt real tasks, so you can see what works, what doesn&apos;t, and what to improve, in minutes.
          </p>
          <ExploreForm className="mt-9 max-w-lg" id="hero-url" />
          <p className="mt-3 text-xs text-muted-foreground">Free for your first 5 usability tests. No card needed.</p>
          <a
            href="https://www.producthunt.com/products/phanera?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_campaign=badge-phanera"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt="Phanera - Open-source AI personas that usability test your website | Product Hunt"
              width={250}
              height={54}
              src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=1338878&theme=light&period=weekly&topic_id=93&t=1796735795288"
            />
          </a>
        </div>
      </div>
      <div className="relative -mt-8 h-[52vh] min-h-[340px] w-full lg:absolute lg:mt-0 lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[64%]">
        <HeroFlower />
      </div>
      {/* Let the stem and leaves dissolve into the next section instead of being cut off. */}
      <div aria-hidden className="fade-edge-b pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40" />
    </section>
  );
}

/* --------------------------------------------------------- How it works */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="How it works" icon={MousePointerClickIcon} title="Watch AI personas test your product.">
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
    <section id={id} className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="AI personas" icon={UsersIcon} title="Different AI personas. Different perspectives.">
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
    <section id="journeys" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="User journeys" icon={NetworkIcon} title="Understand what works and what doesn&apos;t.">
          Review user journeys, screenshots, task outcomes and the issues that affected each experience.
        </SectionHeading>
        <div className="mx-auto max-w-5xl">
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
    <section id="replays" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Session replays" icon={ScanEyeIcon} title="See every step, as they saw it.">
          Step through each session with the screenshot, the action taken and the persona&apos;s reasoning at every step.
        </SectionHeading>
        <div className="mx-auto max-w-5xl rounded-2xl border border-border bg-card p-4 sm:p-6">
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
    <section id="custom-instructions" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Custom instructions" icon={TextCursorInputIcon} title="Test what's behind the login.">
          Give personas a test account, form details or exact steps, in your own words.
        </SectionHeading>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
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
    <section id="findings" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Usability findings" icon={ClipboardCheckIcon} title="Turn usability findings into improvements.">
          Get prioritised usability findings, supporting evidence and suggested fixes in one shareable report.
        </SectionHeading>
        <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-3">
          {BOARD.map((col) => (
            <div key={col.label} className="flex flex-col gap-2.5 rounded-2xl bg-[#f6f6f7] p-3">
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
    <section id="ai-accessibility" className="scroll-mt-16 py-24">
      <div className="container-marketing grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="mb-4 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">AI accessibility</p>
          <h2 className="text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">Ready for AI assistants too.</h2>
          <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">
            More buyers now ask ChatGPT and other assistants about products. Phanera checks whether those assistants can find, read and use your pages.
          </p>
        </div>
        <div className="grid gap-2">
          {items.map((i) => (
            <div key={i.t} className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
              <i.icon className="mt-0.5 size-4 text-primary" />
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
    name: "Free", price: "£0", period: "/month", cta: "Start for free", href: "/#start", available: true,
    features: ["5 usability tests", "Up to 3 AI personas per test", "10 pages per website analysis", "Usability findings", "Shareable report"],
  },
  {
    name: "Startup", price: "£25", period: "/month", cta: "Upgrade", href: "/dashboard/settings#billing", available: true, highlight: true,
    features: ["10 usability tests every month", "Up to 10 AI personas per test", "50 pages per website analysis", "Longer sessions: 30 actions, 10 minutes per persona", "Custom instructions: logins, forms and exact steps", "Screenshots of every step", "Pay by card or PayPal"],
  },
  {
    name: "Enterprise", price: "Custom", period: "", cta: "Contact us", href: `mailto:${CONTACT_EMAIL}`, available: true,
    features: ["Higher usage limits", "Custom deployment requirements", "Advanced integrations", "Team features"],
  },
];

export function Pricing({ heading = true }: { heading?: boolean }) {
  return (
    <section id="pricing" className="scroll-mt-16 py-24">
      <div className="container-marketing">
        {heading && <SectionHeading eyebrow="Pricing" title="Start free. Scale when you're ready." />}
        <div className="grid gap-4 lg:grid-cols-3">
          {TIERS.map((t) => (
            <Card
              key={t.name}
              className={cn(
                "gap-6",
                t.highlight && "relative isolate overflow-hidden shadow-xl ring-2 ring-primary lg:-my-4 lg:py-10",
              )}
            >
              {t.highlight && (
                <>
                  {/* A colony at work in the top corner: same voxel ants as the final CTA, faded out before the price and features. */}
                  <div aria-hidden className="bg-studio absolute inset-0 -z-10" />
                  <AntMarch className="-z-10 [mask-image:radial-gradient(ellipse_75%_48%_at_100%_0%,black_35%,transparent_100%)]" />
                </>
              )}
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className={cn(t.highlight && "text-lg")}>{t.name}</CardTitle>
                  {!t.available && <Badge variant="secondary">Coming soon</Badge>}
                  {t.highlight && <Badge>Most popular</Badge>}
                </div>
                <p className="mt-2">
                  <span className={cn("font-semibold tracking-tight", t.highlight ? "text-5xl" : "text-3xl")}>{t.price}</span>
                  <span className="text-muted-foreground">{t.period}</span>
                </p>
              </CardHeader>
              <CardContent className="grid gap-6">
                <ul className="grid gap-2 text-sm">
                  {t.features.map((f) => <li key={f} className="flex gap-2"><CheckIcon className={cn("mt-0.5 size-4 shrink-0", t.highlight ? "text-primary" : "text-muted-foreground")} />{f}</li>)}
                </ul>
                {t.href ? (
                  <Link href={t.href} className={buttonVariants({ variant: t.highlight ? "default" : "secondary", size: "lg" })}>{t.cta}</Link>
                ) : (
                  <span className={buttonVariants({ variant: "outline", size: "lg", className: "pointer-events-none opacity-60" })} aria-disabled>{t.cta}</span>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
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

export function FAQ() {
  return (
    <section className="py-24">
      <div className="container-reading">
        <SectionHeading eyebrow="FAQ" title="AI usability testing, answered." />
        <Accordion className="w-full">
          {FAQS.map(([q, a]) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-left text-base">{q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Final CTA */
export function FinalCTA() {
  return (
    <section className="relative isolate flex min-h-[640px] items-center overflow-hidden py-28">
      <AntMarch className="-z-10 [mask-image:radial-gradient(ellipse_36%_42%_at_50%_52%,transparent_45%,black_100%)]" />
      {/* Ants walk in and out of soft fog at the section edges rather than being clipped. */}
      <div aria-hidden className="fade-edge-t pointer-events-none absolute inset-x-0 top-0 -z-10 h-28" />
      <div aria-hidden className="fade-edge-b pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-28" />
      <div className="container-reading flex flex-col items-center text-center">
        <p className="mb-5 font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase">Get started</p>
        <h2 className="text-4xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl">Start your first usability test.</h2>
        <p className="mt-5 text-muted-foreground sm:text-lg">Enter your URL and get research insights in minutes.</p>
        <ExploreForm className="mt-9 max-w-xl" id="cta-url" />
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><GlobeIcon className="size-3" /> Public websites only</p>
      </div>
    </section>
  );
}
