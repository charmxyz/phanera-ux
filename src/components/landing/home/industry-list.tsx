"use client";

import { useState } from "react";
import Link from "next/link";
import { PlusIcon } from "@/components/pixel-icons";
import { AnimatePresence, motion } from "motion/react";
import { Scene, type SceneName } from "../site/scene";
import { cn } from "@/lib/utils";

export type IndustryRow = { slug: SceneName; label: string; body: string };

/** Industries as a list beside one scene; opening a row swaps it. */
export function IndustryList({ rows }: { rows: IndustryRow[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="grid lg:grid-cols-[1fr_1.25fr]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-tr-[48px] sm:rounded-tr-[110px] lg:aspect-auto lg:min-h-[600px]">
        <div className="absolute inset-0">
          {rows.map((r, i) => (
            <div key={r.slug} className={cn("absolute inset-0 transition-opacity duration-500 ease-out", i === open ? "opacity-100" : "opacity-0")}><Scene name={r.slug} /></div>
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-center px-4 py-12 sm:px-12 lg:py-16 lg:pb-32 lg:pl-20">
        {rows.map((r, i) => {
          const on = i === open;
          return (
            <div key={r.slug} className={cn("border-l-[3px] py-4 pl-7 transition-colors duration-500", on ? "border-brand-coral" : "border-transparent")}>
              <h3>
                <button type="button" aria-expanded={on} aria-controls={`industry-${r.slug}`} onClick={() => setOpen(i)} className="flex w-full items-center gap-3 rounded-md text-left text-2xl tracking-[-0.02em] outline-none focus-visible:ring-3 focus-visible:ring-brand/40 sm:text-[1.75rem]">
                  {r.label}{!on && <PlusIcon className="size-6" aria-hidden />}
                </button>
              </h3>
              <div id={`industry-${r.slug}`}>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }} className="overflow-hidden">
                      <p className="max-w-md pt-3 text-pretty sm:text-lg">{r.body}</p>
                      <Link href={`/solutions/${r.slug}`} className="btn-soft mt-5" aria-label={`Explore ${r.label}`}>Explore</Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
