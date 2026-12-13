import { cn } from "@/lib/utils";

/** Pre-rendered voxel art (public/art) on the soft studio backdrop the 3D scenes use, with a faint grid. */
export function ArtTile({ src, className, priority }: { src: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden rounded-xl bg-[radial-gradient(ellipse_70%_70%_at_50%_45%,#ffffff_0%,#ececef_100%)]", className)}>
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,#0000000a_1px,transparent_1px),linear-gradient(to_bottom,#0000000a_1px,transparent_1px)] bg-[size:32px_32px]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        loading={priority ? "eager" : "lazy"}
        className="relative size-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
    </div>
  );
}
