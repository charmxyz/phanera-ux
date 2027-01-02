"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { MotionConfig, motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.2, 0.7, 0.2, 1] as const;

/** Visitors who prefer reduced motion get fades only. */
export function SiteMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Rises and fades in the first time it's scrolled to. `i` staggers items in a row. */
export function Reveal({ children, className, i = 0, y = 28, as = "div" }: { children: ReactNode; className?: string; i?: number; y?: number; as?: "div" | "li" }) {
  const Tag = as === "li" ? motion.li : motion.div;
  return (
    <Tag data-reveal className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -12% 0px" }} transition={{ duration: 0.8, delay: i * 0.12, ease: EASE }}>
      {children}
    </Tag>
  );
}

/* ---------------------------------------------- Problem: cards that stack */
export type StackItem = { t: string; d: string };
const PITCH = 76;

function StackCard({ item, i, n, p }: { item: StackItem; i: number; n: number; p: MotionValue<number> }) {
  // Each card waits below as a faint pill, then slides up over the one before it.
  const at = i / n;
  const range = i === 0 ? [0, 0.08] : [at - 0.1, at + 0.06];
  const y = useTransform(p, range, [i * PITCH + (i ? 110 : 60), i * PITCH]);
  const scale = useTransform(p, range, [0.84, 1]);
  const opacity = useTransform(p, [Math.max(0, range[0] - 0.12), range[0], range[1]], [i ? 0 : 0.5, 0.5, 1]);
  const body = useTransform(p, [range[1] - 0.05, range[1]], [0, 1]);
  return (
    <motion.li style={{ y, scale, opacity, zIndex: i }} className="absolute inset-x-0 top-0 rounded-[40px] bg-brand-cream px-10 py-7 text-center shadow-[0_0_0_1px_rgb(84_63_237/0.06),0_0_26px_0_rgb(84_63_237/0.2)]">
      <p className="text-[22px] text-brand">{item.t}</p>
      <motion.p style={{ opacity: body }} className="mx-auto mt-3 max-w-[330px] text-pretty">{item.d}</motion.p>
    </motion.li>
  );
}

export function StackSection({ items, children }: { items: StackItem[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <div ref={ref} className="lg:h-[300vh]">
      <div className="container-marketing grid items-center gap-12 py-20 lg:sticky lg:top-0 lg:h-screen lg:grid-cols-2 lg:gap-24 lg:py-0">
        <div className="lg:order-2">{children}</div>
        <ol className="relative hidden h-[400px] lg:block">{items.map((x, i) => <StackCard key={x.t} item={x} i={i} n={items.length} p={scrollYProgress} />)}</ol>
        <ol className="grid gap-4 lg:hidden">
          {items.map((x) => (
            <Reveal as="li" key={x.t} className="rounded-[32px] bg-brand-cream px-7 py-6 text-center shadow-[0_0_26px_0_rgb(84_63_237/0.16)]">
              <p className="text-xl text-brand">{x.t}</p>
              <p className="mt-2 text-pretty">{x.d}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------- Use cases: cards that fan out */
function FanItem({ children, i, n, p, className }: { children: ReactNode; i: number; n: number; p: MotionValue<number>; className?: string }) {
  const shift = ((n - 1) / 2 - i) * 42;
  const x = useTransform(p, [0, 1], [`${shift}%`, "0%"]);
  return <motion.li style={{ "--x": x, zIndex: i } as unknown as CSSProperties} className={cn("relative lg:transform-[translateX(var(--x))]", className)}>{children}</motion.li>;
}

export function Fan({ items, className }: { items: ReactNode[]; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.95", "start 0.35"] });
  return <ul ref={ref} className={className}>{items.map((c, i) => <FanItem key={i} i={i} n={items.length} p={scrollYProgress} className={i > 0 ? "-mt-10 lg:mt-0 lg:-ml-8" : undefined}>{c}</FanItem>)}</ul>;
}

/* -------------------------------------------------- Bars that grow */
export function GrowBar({ value, className, i = 0 }: { value: number; className?: string; i?: number }) {
  return <motion.div className={cn("h-full rounded-full", className)} initial={{ width: 0 }} whileInView={{ width: `${value}%` }} viewport={{ once: true }} transition={{ duration: 1.1, delay: 0.15 + i * 0.15, ease: EASE }} />;
}
