/* eslint-disable @next/next/no-img-element -- pixel art is served at its own tiny size and scaled up with hard edges */
import { cn } from "@/lib/utils";

/** Pixel scenes, one per solution, company and contact page. Drawn by scripts/pixel-art.mjs. */
export type SceneName =
  | "quality-assurance" | "ux-research" | "conversion-optimisation" | "prototype-testing" | "ai-assistant-readiness"
  | "ecommerce" | "saas" | "financial-services" | "agencies" | "company" | "contact";

/**
 * Art is drawn at half size and shown at exactly 2 CSS pixels per pixel, so every pixel is a whole square on any screen.
 * It is cropped, never scaled; only a box larger than the picture stretches it.
 */
const PIXEL = "pointer-events-none absolute block max-w-none min-h-full min-w-full object-cover select-none [image-rendering:pixelated]";
const LARGE = "h-[800px] w-[1280px] top-[min(0px,calc((100%-800px)*0.42))]";
const SMALL = "h-[384px] w-[480px] top-[min(0px,calc((100%-384px)*0.5))]";

/**
 * Fills its nearest positioned parent. Decorative, so hidden from assistive tech. `sm` is the whole scene in miniature, for cards;
 * the large one also uses it on phones. Visitors who prefer reduced motion get a still.
 */
export function Scene({ name, size = "lg", hero, className }: { name: SceneName; size?: "sm" | "lg"; /** Keeps the left edge in view from 1024px, where the picture breaks up into the page. */ hero?: boolean; className?: string }) {
  const sm = `/pixel/${name}-sm`, lg = `/pixel/${name}`, still = "(prefers-reduced-motion: reduce)", phone = "(max-width: 480px)";
  const large = size === "lg";
  return (
    <picture className="contents">
      {large && <source media={`${still} and ${phone}`} srcSet={`${sm}-still.webp`} />}
      <source media={still} srcSet={`${large ? lg : sm}-still.webp`} />
      {large && <source media={phone} srcSet={`${sm}.webp`} />}
      <img
        src={`${large ? lg : sm}.webp`} alt="" loading={hero ? "eager" : "lazy"} draggable={false}
        className={cn(PIXEL, large ? LARGE : SMALL, large ? "left-[min(0px,calc((100%-1280px)*0.36))] max-[480px]:top-[min(0px,calc((100%-384px)*0.35))] max-[480px]:left-[min(0px,calc((100%-480px)*0.6))] max-[480px]:h-[384px] max-[480px]:w-[480px]" : "left-[min(0px,calc((100%-480px)*0.6))]", hero && "lg:left-0", className)}
      />
    </picture>
  );
}

const BACKDROPS = {
  hero: "h-[1200px] top-0",
  product: "h-[1120px] bottom-0",
  platform: "h-[1280px] bottom-0",
  corner: "h-[800px] bottom-0",
  cta: "h-[800px] bottom-0",
};
/** A wide pixel picture behind a section. Gradients keep their own height, and the section's colour carries on past them. */
export function Backdrop({ name, className }: { name: keyof typeof BACKDROPS; className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <img src={`/pixel/bg-${name}.webp`} alt="" draggable={false} className={cn(PIXEL, "min-h-0 w-[2560px]", name === "corner" ? "right-0" : "left-[min(0px,calc((100%-2560px)*0.5))]", BACKDROPS[name])} />
    </div>
  );
}

/** Page-coloured pixels over a scene's edge, so it breaks up into the page: the left edge on wide screens, the foot on small ones. */
export function Dissolve() {
  return (
    <>
      <img aria-hidden src="/pixel/dissolve-left.webp" alt="" draggable={false} className={cn(PIXEL, LARGE, "left-0 hidden lg:block")} />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[96px] bg-[url(/pixel/dissolve-down.webp)] bg-[length:8px_96px] bg-repeat-x [image-rendering:pixelated] lg:hidden" />
    </>
  );
}
