import Link from "next/link";
import {
  ArrowRightIcon, BrainIcon, CameraIcon, CheckIcon, CodeXmlIcon, ColumnsIcon, EyeIcon, FileTextIcon, GlobeIcon, LayoutListIcon,
  MinusIcon, MonitorSmartphoneIcon, MousePointerClickIcon, NetworkIcon, PlayIcon, RefreshCwIcon, ScanTextIcon, SearchIcon, ServerIcon,
  Share2Icon, ShieldCheckIcon, ShoppingCartIcon, SquareKanbanIcon, UsersIcon, BadgePoundSterlingIcon, type LucideIcon,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { VoxelSculpture } from "@/components/voxel/voxel-sculpture";
import { artSrc } from "@/lib/art";
import { SITE_URL } from "@/lib/blog";
import { getSolution, type CapabilityIcon, type Solution } from "@/lib/solutions";
import { ArtTile } from "./art-tile";
import { DashboardDemo } from "./demo/dashboard-demo";
import { ExploreForm } from "./explore-form";
import { SectionHeading } from "./sections";
import { cn } from "@/lib/utils";

const ICONS: Record<CapabilityIcon, LucideIcon> = {
  browser: GlobeIcon,
  camera: CameraIcon,
  brain: BrainIcon,
  ranked: LayoutListIcon,
  api: CodeXmlIcon,
  jira: SquareKanbanIcon,
  personas: UsersIcon,
  journey: NetworkIcon,
  replay: PlayIcon,
  compare: ColumnsIcon,
  ai: ScanTextIcon,
  report: FileTextIcon,
  mobile: MonitorSmartphoneIcon,
  trust: BadgePoundSterlingIcon,
  retest: RefreshCwIcon,
  preview: EyeIcon,
  search: SearchIcon,
  cart: ShoppingCartIcon,
  server: ServerIcon,
  shield: ShieldCheckIcon,
  docs: FileTextIcon,
  share: Share2Icon,
};

const eyebrow = "font-mono text-[11px] tracking-[0.22em] text-muted-foreground uppercase";
const h2 = "text-3xl leading-[1.05] font-medium tracking-[-0.03em] text-balance sm:text-5xl";

/* ----------------------------------------------------------------- Hero */
export function SolutionHero({ s }: { s: Solution }) {
  return (
    <section className="relative isolate overflow-hidden">
      {/* A faint grid behind the sculpture, fading out toward the copy. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#0000000a_1px,transparent_1px),linear-gradient(to_bottom,#0000000a_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_45%_60%_at_75%_50%,black_20%,transparent_100%)]"
      />
      <div className="container-marketing grid items-center gap-4 pt-12 sm:pt-20 lg:min-h-[78vh] lg:grid-cols-[1fr_1.05fr] lg:py-16">
        <div className="max-w-[560px]">
          <p className={cn(eyebrow, "mb-6")}>
            <Link href="/solutions" className="hover:text-foreground">Solutions</Link> · {s.nav.label}
          </p>
          <h1 className="text-[2.6rem] leading-[1.02] font-medium tracking-[-0.035em] text-balance sm:text-6xl lg:text-[4.25rem]">{s.hero.title}</h1>
          <p className="mt-6 max-w-[480px] text-pretty text-muted-foreground sm:text-lg">{s.hero.subtitle}</p>
          <ExploreForm className="mt-9 max-w-lg" id={`${s.slug}-hero-url`} />
          <p className="mt-3 text-xs text-muted-foreground">Free for your first 5 usability tests. No card needed.</p>
        </div>
        <VoxelSculpture name={s.art} className="-mx-4 h-[46vh] min-h-[320px] sm:mx-0 lg:h-[640px]" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Outcomes */
export function SolutionOutcomes({ s }: { s: Solution }) {
  return (
    <section className="pb-8 lg:pb-16">
      <div className="container-marketing">
        <dl className="grid border-y border-border sm:grid-cols-3">
          {s.outcomes.map((o, i) => (
            <div key={o.value} className={cn("py-8 sm:px-8", i > 0 && "border-t border-border sm:border-t-0 sm:border-l", i === 0 && "sm:pl-0")}>
              <dt className="text-3xl font-medium tracking-[-0.03em] sm:text-4xl">{o.value}</dt>
              <dd className="mt-2 max-w-[260px] text-sm text-pretty text-muted-foreground">{o.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Shift */
export function SolutionShift({ s }: { s: Solution }) {
  return (
    <section className="py-24">
      <div className="container-marketing">
        <div className="mb-12 max-w-[720px]">
          <p className={cn(eyebrow, "mb-4")}>Why teams switch</p>
          <h2 className={h2}>{s.shift.title}</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-[#f6f6f7] p-6 sm:p-8">
            <p className="mb-6 text-sm font-medium text-muted-foreground">Without Phanera</p>
            <ul className="grid gap-4">
              {s.shift.before.map((t) => (
                <li key={t} className="flex gap-3 text-pretty text-muted-foreground">
                  <MinusIcon className="mt-1 size-4 shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <p className="mb-6 text-sm font-medium">With Phanera</p>
            <ul className="grid gap-4">
              {s.shift.after.map((t) => (
                <li key={t} className="flex gap-3 text-pretty">
                  <CheckIcon className="mt-1 size-4 shrink-0 text-primary" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Demo */
export function SolutionDemo({ s }: { s: Solution }) {
  return (
    <section className="py-24">
      <div className="container-marketing">
        <SectionHeading eyebrow="Live demo" icon={MousePointerClickIcon} title={s.demo.title}>
          {s.demo.body}
        </SectionHeading>
        <DashboardDemo />
        <p className="mt-4 text-center text-xs text-muted-foreground">The Phanera dashboard, testing northcart.shop, a mock store built for this demo.</p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Steps */
export function SolutionSteps({ s }: { s: Solution }) {
  return (
    <section className="py-24">
      <div className="container-marketing">
        <div className="mb-12 max-w-[720px]">
          <p className={cn(eyebrow, "mb-4")}>How it works</p>
          <h2 className={h2}>From URL to findings in four steps.</h2>
        </div>
        <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {s.steps.map((step, i) => (
            <li key={step.title} className="border-t border-foreground pt-5">
              <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
              <p className="mt-3 text-lg leading-snug font-medium tracking-tight">{step.title}</p>
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Capabilities */
export function SolutionCapabilities({ s }: { s: Solution }) {
  return (
    <section className="py-24">
      <div className="container-marketing">
        <div className="mb-12 max-w-[720px]">
          <p className={cn(eyebrow, "mb-4")}>Under the hood</p>
          <h2 className={h2}>Built for the details.</h2>
        </div>
        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {s.capabilities.map((c) => {
            const Icon = ICONS[c.icon];
            return (
              <div key={c.title} className="bg-card p-6 sm:p-8">
                <span className="mb-5 inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background">
                  <Icon className="size-4" />
                </span>
                <p className="font-medium">{c.title}</p>
                <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{c.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Code */
const BASE = `${SITE_URL}/api/v1`;
const SNIPPET = `curl -X POST ${BASE}/tests \\
  -H "Authorization: Bearer $PHANERA_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "websiteId": "…",
    "goal": "Can a new visitor start a free trial?",
    "personas": [ … ]
  }'`;

export function SolutionCode({ s }: { s: Solution }) {
  if (!s.code) return null;
  return (
    <section className="py-24">
      <div className="container-marketing grid items-center gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className={cn(eyebrow, "mb-4")}>For engineers</p>
          <h2 className={h2}>{s.code.title}</h2>
          <p className="mt-4 text-pretty text-muted-foreground sm:text-lg">{s.code.body}</p>
          <Link href="/docs/api" className="group mt-6 inline-flex items-center gap-1.5 font-medium">
            Read the API docs <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="overflow-hidden rounded-2xl bg-[#111114] text-[#e4e4e7] shadow-xl">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="ml-3 font-mono text-xs text-white/50">POST /api/v1/tests</span>
          </div>
          <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed"><code>{SNIPPET}</code></pre>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Tasks */
export function SolutionTasks({ s }: { s: Solution }) {
  return (
    <section className="py-24">
      <div className="container-marketing">
        <div className="mb-10 max-w-[720px]">
          <p className={cn(eyebrow, "mb-4")}>Example tasks</p>
          <h2 className={h2}>{s.tasks.title}.</h2>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {s.tasks.items.map((t) => (
            <li key={t} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-[15px] text-pretty">
              <MousePointerClickIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- Related */
export function SolutionCard({ s, className }: { s: Solution; className?: string }) {
  return (
    <Link href={`/solutions/${s.slug}`} className={cn("group flex flex-col gap-4", className)}>
      <ArtTile src={artSrc(s.art)} className="aspect-[4/3]" />
      <div>
        <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">{s.kind === "use-case" ? "Use case" : "Industry"}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-medium tracking-tight">
          {s.nav.label} <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{s.nav.blurb}</p>
      </div>
    </Link>
  );
}

export function SolutionRelated({ s }: { s: Solution }) {
  const related = s.related.map(getSolution).filter((r): r is Solution => Boolean(r));
  return (
    <section className="py-24">
      <div className="container-marketing">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className={h2}>Keep exploring.</h2>
          <Link href="/solutions" className="group inline-flex items-center gap-1.5 font-medium">
            All solutions <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="grid gap-8 sm:grid-cols-3">
          {related.map((r) => <SolutionCard key={r.slug} s={r} />)}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */
export function SolutionFAQ({ s }: { s: Solution }) {
  return (
    <section className="py-24">
      <div className="container-reading">
        <SectionHeading eyebrow="FAQ" title="Questions, answered." />
        <Accordion className="w-full">
          {s.faqs.map(([q, a]) => (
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
