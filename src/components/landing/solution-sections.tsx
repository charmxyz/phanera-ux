import Link from "next/link";
import {
  ArrowRightIcon, BrainIcon, CameraIcon, CheckIcon, CodeXmlIcon, ColumnsIcon, EyeIcon, FileTextIcon, GlobeIcon, LayoutListIcon,
  ListChecksIcon, MinusIcon, MonitorSmartphoneIcon, NetworkIcon, PlayIcon, RefreshCwIcon, ScanTextIcon, SearchIcon, ServerIcon,
  Share2Icon, ShieldCheckIcon, ShoppingCartIcon, SquareKanbanIcon, UsersIcon, BadgePoundSterlingIcon, type PixelIcon,
} from "@/components/pixel-icons";
import { SITE_URL } from "@/lib/blog";
import type { CapabilityIcon, Solution } from "@/lib/solutions";
import { Reveal } from "./site/motion";
import { Scene, type SceneName } from "./site/scene";
import { Benefits, Flow, H2, SceneHero, SplitIntro, splitAccent } from "./site/site-sections";

const ICONS: Record<CapabilityIcon, PixelIcon> = {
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

/** The part of each page's two headlines that gets the gradient. */
const ACCENTS: Record<string, [hero: string, shift: string]> = {
  "quality-assurance": ["Fewer broken releases.", "to a repeatable check."],
  "ux-research": ["in minutes, not weeks.", "before the research."],
  "conversion-optimisation": ["that costs you customers.", "to knowing."],
  "prototype-testing": ["before you build the rest.", "Change less later."],
  "ai-assistant-readiness": ["when buyers ask AI.", "might not be a person."],
  ecommerce: ["reach checkout.", "lost sales."],
  saas: ["into trials.", "not just the average one."],
  "financial-services": ["to trust.", "you can check."],
  agencies: ["not opinions.", "with a replay."],
};

export function SolutionHero({ s }: { s: Solution }) {
  return (
    <SceneHero
      eyebrow={<><Link href="/solutions" className="link-grow">Solutions</Link> / {s.nav.label}</>}
      title={splitAccent(s.hero.title, ACCENTS[s.slug]?.[0])}
      scene={s.slug as SceneName}
    >
      {s.hero.subtitle}
    </SceneHero>
  );
}

export function SolutionShift({ s }: { s: Solution }) {
  const list = (label: string, items: string[], Icon: PixelIcon, tone: string) => (
    <div>
      <p className="font-medium">{label}</p>
      <ul className="mt-3 grid gap-3">
        {items.map((t) => <li key={t} className="flex gap-3 text-pretty"><Icon className={`mt-1.5 size-[18px] shrink-0 ${tone}`} aria-hidden />{t}</li>)}
      </ul>
    </div>
  );
  return (
    <SplitIntro title={splitAccent(s.shift.title, ACCENTS[s.slug]?.[1])}>
      <div className="grid gap-8">
        {list("Today", s.shift.before, MinusIcon, "text-brand-coral")}
        {list("With Phanera", s.shift.after, CheckIcon, "text-brand")}
      </div>
    </SplitIntro>
  );
}

export const SolutionCapabilities = ({ s }: { s: Solution }) => <Benefits items={s.capabilities.map((c) => ({ icon: ICONS[c.icon], title: c.title, body: c.body }))} />;

export function SolutionFlow({ s }: { s: Solution }) {
  return (
    <Flow
      stages={[
        { icon: ListChecksIcon, title: "Your tasks", items: s.tasks.items.slice(0, 3) },
        { icon: UsersIcon, title: "AI personas", items: ["Suggested from your pages", "Edit them, or describe your own", "An AI assistant joins every test"] },
        { icon: GlobeIcon, title: "Real browser sessions", items: ["They click, type and scroll", "A screenshot of every step", "The reasoning behind each action"] },
        { icon: LayoutListIcon, title: "Findings to act on", items: ["Ranked high, medium and low", "Evidence from each session", "A suggested fix for every issue"] },
      ]}
      foot="Most tests finish in a few minutes. You can watch each persona live."
    />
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
    <section className="bg-brand-cream pb-28 sm:pb-48">
      <div className="container-marketing grid items-center gap-10 lg:grid-cols-[1fr_1.4fr]">
        <Reveal>
          <h2 className={H2}>{s.code.title}</h2>
          <p className="mt-4 text-pretty sm:text-lg">{s.code.body}</p>
          <Link href="/docs/api" className="btn-soft mt-6">Read the API docs</Link>
        </Reveal>
        <Reveal i={1} className="min-w-0 overflow-hidden rounded-[28px] bg-brand-ink text-[#dfe6ff]">
          <p className="border-b border-white/10 px-6 py-4 font-mono text-xs text-white/60">POST /api/v1/tests</p>
          <pre className="overflow-x-auto p-6 font-mono text-[13px] leading-relaxed"><code>{SNIPPET}</code></pre>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Index card */
/** Copy on the left, scene on the right. */
export function SceneCard({ s }: { s: Solution }) {
  return (
    <Link href={`/solutions/${s.slug}`} className="group grid h-full overflow-hidden rounded-[40px] bg-brand-mist outline-none focus-visible:ring-4 focus-visible:ring-brand/50 sm:grid-cols-2">
      <div className="flex flex-col p-8">
        <h3 className="text-2xl tracking-[-0.02em]">{s.nav.label}</h3>
        <p className="mt-3 text-pretty">{s.nav.blurb}.</p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-8 font-medium text-brand">Explore <ArrowRightIcon className="size-[18px] transition-transform group-hover:translate-x-1" /></span>
      </div>
      <div className="relative order-first h-52 overflow-hidden sm:order-none sm:h-auto sm:min-h-[280px]">
        <Scene name={s.slug as SceneName} size="sm" />
      </div>
    </Link>
  );
}
