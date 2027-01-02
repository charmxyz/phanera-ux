/* eslint-disable @next/next/no-img-element -- pixel art is served at its own tiny size and scaled up with hard edges */
import { cn } from "@/lib/utils";

/** Pixel covers for posts and papers. Drawn by scripts/pixel-art.mjs. */
const COVERS = 12;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Shown at exactly 2 CSS pixels per pixel, cropped to fit. `tone` is set in lists so neighbours differ; otherwise the title picks. */
export function Cover({ seed, tone, size = "sm", className }: { seed: string; tone?: number; size?: "sm" | "lg"; className?: string }) {
  return (
    <div aria-hidden className={cn("relative overflow-hidden", className)}>
      <img
        src={`/pixel/cover-${(tone ?? hash(seed)) % COVERS}${size === "sm" ? "-sm" : ""}.webp`} alt="" loading="lazy" draggable={false}
        className={cn("absolute block max-w-none min-h-full min-w-full object-cover select-none [image-rendering:pixelated]", size === "sm" ? "top-[min(0px,calc(50%-180px))] left-[min(0px,calc(50%-360px))] h-[360px] w-[720px]" : "top-[min(0px,calc(50%-360px))] left-[min(0px,calc(50%-480px))] h-[720px] w-[960px]")}
      />
    </div>
  );
}
