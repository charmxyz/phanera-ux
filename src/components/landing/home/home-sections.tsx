import Link from "next/link";
import { BotIcon, BugIcon, EyeIcon, FlaskConicalIcon, ListChecksIcon, MapIcon, PlayIcon, ScaleIcon, ShoppingBagIcon, TimerIcon, WrenchIcon, type PixelIcon } from "@/components/pixel-icons";
import { getAllPosts } from "@/lib/blog";
import { PAPERS } from "@/lib/research";
import { getSolution, type Solution } from "@/lib/solutions";
import { cn } from "@/lib/utils";
import { DemoFilm } from "../demo/demo-film";
import { FAQS } from "../sections";
import { Fan, GrowBar, Reveal, StackSection } from "../site/motion";
import { Backdrop, type SceneName } from "../site/scene";
import { Accent, Eyebrow, FeaturedResources, H2, START_HREF, SiteFAQ } from "../site/site-sections";
import { IndustryList } from "./industry-list";

/** Home page, top to bottom. */

/* --------------------------------------------------------- Hero + demo */
export function Hero() {
  return (
    <section id="start" data-hero="home" className="relative -mt-16 bg-brand-mist pt-16">
      <div className="absolute inset-x-0 top-0 h-[1180px]"><Backdrop name="hero" /></div>
      <div className="container-marketing relative pb-16">
        <div className="mx-auto max-w-[900px] pt-12 text-center sm:pt-16">
          <Reveal>
        <a
          href="https://www.producthunt.com/products/phanera?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_campaign=badge-phanera"
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto mb-8 block w-fit rounded-[10px] transition-transform duration-300 hover:-translate-y-0.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt="Phanera - Open-source AI personas that usability test your website | Product Hunt"
            width={250}
            height={54}
            src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=1338878&theme=light&period=weekly&topic_id=93&t=1796735795288"
          />
        </a>
          </Reveal>
          <Reveal><h1 className="text-[2.75rem] leading-[1.1] tracking-[-0.03em] sm:text-6xl lg:text-[4.25rem]">
            See your product through <span className="text-white min-[360px]:whitespace-nowrap">your users&apos; eyes.</span>
          </h1></Reveal>
          <Reveal i={1}><p className="mx-auto mt-6 max-w-[620px] text-pretty text-brand-ink sm:text-xl">
            AI personas use your website the way your customers do, then show you what to fix. In minutes, not weeks.
          </p></Reveal>
          <Reveal i={2}><Link href={START_HREF} className="btn-glow mt-8">Start for free</Link></Reveal>
        </div>
        <Reveal i={3} y={70}>
          <div id="how-it-works" className="mx-auto mt-14 max-w-[1280px] scroll-mt-24 rounded-[28px] bg-white/20 p-2 ring-1 ring-white/30 sm:mt-16 sm:rounded-[40px] sm:p-4"><DemoFilm /></div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- Problem */
const PROBLEMS = [
  { t: "Slow to arrange", d: "Recruiting, scheduling and writing up takes weeks. Your release doesn't wait." },
  { t: "Easy to skip", d: "So testing happens once a quarter, or after the complaints arrive." },
  { t: "Hard to explain", d: "Analytics shows where people leave. It can't tell you why." },
  { t: "Invisible to you", d: "You know where every button is. Your customers don't." },
];

export function Problem() {
  return (
    <section className="bg-brand-mist">
      <StackSection items={PROBLEMS}>
        <Eyebrow>The problem</Eyebrow>
        <h2 className={cn(H2, "mt-3")}>Your website&apos;s blind spot: <Accent>how people really use it.</Accent></h2>
        <p className="mt-6 max-w-[520px] text-pretty sm:text-lg">
          You test that the code works. Then real people arrive, in a hurry, on a phone, reading half the words. Watching them is the best way to find what&apos;s broken, and the first thing to get cut.
        </p>
      </StackSection>
    </section>
  );
}

/* --------------------------------------------------- Introducing Phanera */
const OUTPUTS: { icon: PixelIcon; t: string; d: string }[] = [
  { icon: PlayIcon, t: "Session replays", d: "Every step, with the screenshot and the reasoning behind it." },
  { icon: MapIcon, t: "User journeys", d: "The path each persona took, and where it went wrong." },
  { icon: ListChecksIcon, t: "Ranked findings", d: "High, medium and low, each with a suggested fix." },
  { icon: BotIcon, t: "AI accessibility", d: "Whether AI assistants can find, read and use your pages." },
];

export function Introducing() {
  return (
    <section id="product" className="relative scroll-mt-16 overflow-hidden bg-brand-mist">
      <Backdrop name="product" />
      <div className="container-marketing relative grid items-center gap-12 pt-20 pb-32 sm:pb-52 lg:grid-cols-[1fr_1.25fr] lg:gap-20 lg:pt-28">
        <div>
          <Reveal><Eyebrow>Our solution</Eyebrow></Reveal>
          <Reveal i={1}><h2 className={cn(H2, "mt-3")}>Meet Phanera, your <Accent>always-on test panel.</Accent></h2></Reveal>
          <Reveal i={2}><p className="mt-6 text-pretty sm:text-lg">
            Give it a URL and a task. Phanera reads your site, suggests the people likely to use it, and sends each one through in a real browser. You get back what they did, what they were thinking and what to change.
          </p></Reveal>
          <Reveal i={3}><Link href="/product" className="btn-glow mt-8" style={{ ["--glow" as string]: "#f2a3b4" }}>Learn more</Link></Reveal>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {OUTPUTS.map((o, i) => (
            <Reveal as="li" key={o.t} i={i} className="h-full">
              <div className="group flex h-full flex-col rounded-[32px] bg-white p-7 transition-transform duration-500 hover:-translate-y-1.5 lg:min-h-[250px]">
                <o.icon className="size-9 text-brand transition-transform duration-500 group-hover:-translate-y-1" aria-hidden />
                <h3 className="mt-auto pt-8 text-[22px] tracking-[-0.02em]">{o.t}</h3>
                <p className="mt-2 text-pretty">{o.d}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- Business value */
const VALUES: { icon: PixelIcon; t: string; d: string; tone: string }[] = [
  { icon: TimerIcon, t: "Know before you ship.", d: "Most tests finish in a few minutes, so every release can have one.", tone: "text-brand" },
  { icon: EyeIcon, t: "See it for yourself.", d: "Every finding comes with the steps, screenshots and reasoning behind it.", tone: "text-[#b4cf1d]" },
  { icon: WrenchIcon, t: "Fix what matters first.", d: "Issues are ranked by severity, each with a suggested fix.", tone: "text-brand-coral" },
  { icon: ScaleIcon, t: "End the debate.", d: "Share one link and talk about what happened, not whose opinion wins.", tone: "text-brand-sky" },
];

export function BusinessValue() {
  return (
    <section className="relative z-10 -mt-12 rounded-tr-[48px] bg-brand-cream py-20 sm:-mt-[110px] sm:rounded-tr-[110px] sm:py-24">
      <div className="container-marketing">
        <Reveal className="text-center">
          <Eyebrow>The business value of Phanera</Eyebrow>
          <h2 className={cn(H2, "mt-4")}>Go from guessing <Accent>to knowing.</Accent></h2>
        </Reveal>
        <ul className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal as="li" key={v.t} i={i} className="group text-center">
              <v.icon className={cn("mx-auto size-[60px] transition-transform duration-700 ease-out group-hover:-translate-y-1.5 group-hover:rotate-6", v.tone)} aria-hidden />
              <h3 className="mt-6 text-xl tracking-[-0.015em] text-foreground!">{v.t}</h3>
              <p className="mx-auto mt-2 max-w-[260px] text-pretty">{v.d}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------------------------------------------- Featured use cases */
const USE_CASES: { slug: string; icon: PixelIcon; body: string; tone: string }[] = [
  { slug: "conversion-optimisation", icon: ShoppingBagIcon, body: "Find out why visitors leave your sign-up or checkout, step by step.", tone: "bg-brand-mist text-brand-ink" },
  { slug: "quality-assurance", icon: BugIcon, body: "Walk your key journeys before every release, and catch what scripts pass.", tone: "bg-brand-sky text-brand-ink" },
  { slug: "ux-research", icon: FlaskConicalIcon, body: "Get a first read on a flow today, then take the open questions to real people.", tone: "bg-brand text-white" },
  { slug: "ai-assistant-readiness", icon: BotIcon, body: "Check that AI assistants can find your pages, read them and get you right.", tone: "bg-brand-plum text-white" },
];
const find = (slug: string) => getSolution(slug) as Solution;

export function UseCases() {
  return (
    <section className="overflow-hidden bg-white py-20 sm:py-28">
      <div className="container-marketing">
        <Reveal className="mx-auto max-w-[760px] text-center">
          <Eyebrow>Featured use cases</Eyebrow>
          <h2 className={cn(H2, "mt-4")}>One panel of personas <Accent>for every question you have.</Accent></h2>
        </Reveal>
        <Fan
          className="mt-14 grid lg:grid-cols-4"
          items={USE_CASES.map((u, i) => (
            <Link key={u.slug} href={`/solutions/${u.slug}`} className={cn("on-dark group flex min-h-[300px] flex-col rounded-[40px] p-8 shadow-[0_0_24px_-6px_rgb(10_0_80/0.25)] outline-none transition-transform duration-500 hover:-translate-y-3 focus-visible:ring-4 focus-visible:ring-brand/50 lg:min-h-[420px]", i < 3 && "pb-16 lg:pr-14 lg:pb-8", u.tone)}>
              <u.icon className="size-9" aria-hidden />
              <h3 className="mt-10 text-2xl leading-tight tracking-[-0.02em] text-balance">{find(u.slug).nav.label}</h3>
              <p className="mt-4 mb-6 text-pretty opacity-90">{u.body}</p>
              <span className="btn-soft btn-sm mt-auto self-end">Explore</span>
            </Link>
          ))}
        />
      </div>
    </section>
  );
}

/* --------------------------------------------------- Featured industries */
const INDUSTRIES: { slug: SceneName; body: string }[] = [
  { slug: "ecommerce", body: "Send shoppers from search to payment, and see every moment they hesitate." },
  { slug: "saas", body: "See whether a hurried buyer can work out what you do, what it costs and how to start." },
  { slug: "financial-services", body: "Put your rates and fees in front of people who read the fine print." },
  { slug: "agencies", body: "Bring evidence to the pitch, the prototype review and the handover." },
];

export function Industries() {
  return (
    <section className="bg-brand-cream pt-20 sm:pt-28">
      <Reveal className="container-marketing mb-14 text-center">
        <Eyebrow>Featured industries</Eyebrow>
        <h2 className={cn(H2, "mx-auto mt-4 max-w-[760px]")}>Tested by the people <Accent>your industry serves.</Accent></h2>
        <Link href="/solutions" className="btn-glow mt-7">Learn more</Link>
      </Reveal>
      <IndustryList rows={INDUSTRIES.map((r) => ({ ...r, label: find(r.slug).nav.label }))} />
    </section>
  );
}

/* ------------------------------------------------------------- Research */
export function ResearchSection() {
  const paper = PAPERS[0];
  const bars = paper.chart?.bars ?? [];
  return (
    <section id="research" className="relative z-10 -mt-12 scroll-mt-16 rounded-tr-[48px] bg-white sm:-mt-[110px] sm:rounded-tr-[110px]">
      <div className="container-marketing grid items-center gap-14 py-20 pb-32 sm:py-28 sm:pb-48 lg:grid-cols-2 lg:gap-24">
        <div>
          <Reveal><Eyebrow>Our research</Eyebrow></Reveal>
          <Reveal i={1}><h2 className={cn(H2, "mt-3")}>Detailed personas find <Accent>26%&nbsp;more problems.</Accent></h2></Reveal>
          <Reveal i={2}><p className="mt-6 max-w-[500px] text-pretty sm:text-lg">
            We planted 36 usability problems in three websites and ran 720 AI sessions to see who would find them. Agents with a detailed persona beat agents with none. The paper, code and data are open.
          </p></Reveal>
          <Reveal i={3}><Link href="/research" className="btn-glow mt-8">All research</Link></Reveal>
        </div>
        <figure className="rounded-[40px] bg-brand-mist p-7 sm:p-10">
          <ul className="grid gap-7">
            {bars.map((b, i) => {
              const ours = i === bars.length - 1;
              return (
                <li key={b.label}>
                  <div className="flex items-baseline justify-between">
                    <span className="sm:text-lg">{b.label}</span>
                    <span className={cn("tabular-nums tracking-[-0.03em]", ours ? "text-5xl text-brand sm:text-6xl" : "text-3xl text-brand-ink")}>{b.value}%</span>
                  </div>
                  <div className="mt-2 h-4 rounded-full bg-white"><GrowBar value={b.value} i={i} className={ours ? "bg-[linear-gradient(90deg,#543fed,#a09dff)]" : "bg-brand-sky"} /></div>
                </li>
              );
            })}
          </ul>
          <figcaption className="mt-6 text-sm text-muted-foreground">{paper.chart?.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Blog */
export function BlogSection() {
  // Guides rather than comparison posts, which all look alike side by side.
  const posts = getAllPosts().filter((p) => !p.slug.startsWith("phanera-vs-")).slice(0, 3);
  return <FeaturedResources title="From the blog" more={{ href: "/blog", label: "All posts" }} items={posts.map((p) => ({ href: `/blog/${p.slug}`, type: `${p.readingTime} min read`, title: p.title, body: p.description }))} />;
}

export const HomeFAQ = () => <SiteFAQ items={FAQS} />;
