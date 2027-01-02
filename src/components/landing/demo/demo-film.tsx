"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/pixel-icons";
import { cn } from "@/lib/utils";
import { CHAPTERS, F, FilmStage, chapterAt, filmSize } from "./film-stage";

/** Shown to people who prefer reduced motion: the moment the cart goes wrong. */
const STILL_AT = F.negative + 1600;

/** The demo film, played live in the page with chapter controls. */
export function DemoFilm({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [box, setBox] = useState({ w: 0, narrow: false });
  const inView = useRef(false);

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = requestAnimationFrame(() => {
      setPlaying(false);
      setT(STILL_AT);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, narrow: e.contentRect.width < 640 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (inView.current = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let prev = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const dt = Math.min(now - prev, 100);
      prev = now;
      if (inView.current) setT((x) => (x + dt >= F.end ? 0 : x + dt));
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const { W, H } = filmSize(box.narrow);
  const scale = box.w / W;
  const chapter = chapterAt(t);

  return (
    <div ref={rootRef} className={className}>
      <div
        ref={boxRef}
        role="img"
        aria-label="Demo: four AI personas try to buy a charger on a mock store. One finds that the cart accepts a quantity of minus one, and Phanera sorts the findings by severity with a suggested fix."
        className="relative w-full overflow-hidden rounded-[20px] border border-black/10 bg-[#fcfcff] shadow-[0_50px_120px_-50px_rgba(10,0,80,0.55)] select-none sm:rounded-[28px]"
        style={{ height: box.w ? H * scale : undefined, aspectRatio: box.w ? undefined : "1280 / 740" }}
      >
        {box.w > 0 && (
          <div aria-hidden inert className="absolute top-0 left-0" style={{ transform: `scale(${scale})`, transformOrigin: "0 0" }}>
            <FilmStage t={t} narrow={box.narrow} />
          </div>
        )}
      </div>

      <div className="mt-5 flex items-start gap-3">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause demo" : "Play demo"}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-ink text-white outline-none focus-visible:ring-3 focus-visible:ring-brand/40"
        >
          {playing ? <PauseIcon className="size-[18px] fill-current" /> : <PlayIcon className="size-[18px] translate-x-px fill-current" />}
        </button>
        <ol className="grid flex-1 grid-cols-4 gap-2 sm:gap-5">
          {CHAPTERS.map((c, i) => {
            const end = CHAPTERS[i + 1]?.at ?? F.end;
            const p = i < chapter ? 1 : i > chapter ? 0 : (t - c.at) / (end - c.at);
            return (
              <li key={c.title}>
                <button type="button" onClick={() => setT(c.at + (i ? 700 : 0))} aria-current={i === chapter || undefined} aria-label={c.title} className="group w-full rounded-md py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-brand/40">
                  <span className="block h-[3px] overflow-hidden rounded-full bg-brand-ink/12"><span className="block h-full origin-left bg-brand" style={{ transform: `scaleX(${p})` }} /></span>
                  <span className={cn("mt-3 hidden text-[15px] font-medium sm:block", i !== chapter && "text-muted-foreground group-hover:text-foreground")}>{c.title}</span>
                  <span className="mt-0.5 hidden text-sm text-pretty text-muted-foreground lg:block">{c.body}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <p className="mt-1 text-sm font-medium sm:hidden">{CHAPTERS[chapter].title}</p>
    </div>
  );
}
