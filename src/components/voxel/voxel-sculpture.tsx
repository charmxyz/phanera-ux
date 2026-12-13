"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { SceneBoundary, useInView, useLiteDevice, useReducedMotion, useWebGL } from "./voxel-stage";
import { artSrc } from "@/lib/art";
import type { SculptureName } from "./sculptures";
import { cn } from "@/lib/utils";

const SculptureScene = dynamic(() => import("./sculpture-scene"), { ssr: false });

/**
 * A live voxel sculpture (WebGL), assembling cube by cube like the hero flower.
 * Without WebGL it shows the same sculpture pre-rendered (public/art).
 */
export function VoxelSculpture({ name, className, yaw }: { name: SculptureName; className?: string; yaw?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const webgl = useWebGL();
  const still = useReducedMotion();
  const lite = useLiteDevice();
  const active = useInView(ref);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const fallback = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={artSrc(name)} alt="" className="size-full object-contain" />
  );
  return (
    <div ref={ref} aria-hidden className={cn("relative", className)}>
      {webgl && (
        <div className={cn("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}>
          <SceneBoundary fallback={fallback}>
            <SculptureScene name={name} lite={lite} still={still} active={active} yaw={yaw} onReady={onReady} />
          </SceneBoundary>
        </div>
      )}
      {webgl === false && fallback}
    </div>
  );
}
