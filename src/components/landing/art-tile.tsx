import { cn } from "@/lib/utils";
import { Cover } from "./site/cover";

/** Abstract cover for a post or paper. `src` is only used to pick a pattern, so each one keeps its own. */
export function ArtTile({ src, tone, size, className }: { src: string; tone?: number; size?: "sm" | "lg"; className?: string; priority?: boolean }) {
  return <Cover seed={src} tone={tone} size={size} className={cn("rounded-[24px]", className)} />;
}
