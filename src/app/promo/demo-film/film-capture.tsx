"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { PixelAnt } from "@/components/ants/pixel-ant";
import { CHAPTERS, F, FilmStage, chapterAt, filmSize } from "@/components/landing/demo/film-stage";
import { Backdrop } from "@/components/landing/site/scene";

const END_CARD = 3000;
const { W, H } = filmSize(false);
const SCALE = 1.2;

declare global {
  interface Window {
    __film?: { duration: number; seek: (t: number) => void };
  }
}

export function FilmCapture() {
  const [t, setT] = useState(0);
  useEffect(() => {
    window.__film = { duration: F.end + END_CARD, seek: (x) => flushSync(() => setT(x)) };
  }, []);

  const end = Math.min(1, Math.max(0, (t - F.end) / 600));
  const i = chapterAt(t);
  const fade = Math.min(1, Math.max(0, (t - CHAPTERS[i].at) / 400));
  return (
    <div className="fixed inset-0 isolate overflow-hidden text-brand-ink">
      <Backdrop name="hero" className="-z-10" />
      <div style={{ opacity: 1 - end }}>
        <p className="absolute inset-x-0 top-[38px] text-center text-white text-[46px] tracking-[-0.035em]" style={{ opacity: fade }}>{CHAPTERS[i].title}</p>
        <div className="absolute overflow-hidden rounded-[28px] shadow-[0_50px_120px_-50px_rgba(10,0,80,0.6)]" style={{ left: (1920 - W * SCALE) / 2, top: 128, width: W * SCALE, height: H * SCALE }}>
          <div style={{ transform: `scale(${SCALE})`, transformOrigin: "0 0" }}><FilmStage t={Math.min(t, F.end - 1)} /></div>
        </div>
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ opacity: end, transform: `translateY(${(1 - end) * 16}px)` }}>
        <PixelAnt className="h-24 w-auto" />
        <p className="mt-10 max-w-[1300px] text-center text-[92px] leading-[1.08] tracking-[-0.045em]">See your product through <span className="whitespace-nowrap">your users&apos; eyes.</span></p>
        <p className="mt-10 text-[34px] text-brand-ink/75">phanera.com</p>
      </div>
    </div>
  );
}
