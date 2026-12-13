"use client";

import { useState } from "react";
import SculptureScene from "@/components/voxel/sculpture-scene";
import type { SculptureName } from "@/components/voxel/sculptures";
import { ART_YAW } from "@/lib/art";

export function ArtFrame({ name, view }: { name: SculptureName; view: 0 | 1 }) {
  const [ready, setReady] = useState(false);
  return (
    <div id="art" data-ready={ready || undefined} className="fixed inset-0 bg-transparent">
      <style>{"html,body,[data-surface]{background:transparent!important}"}</style>
      <SculptureScene name={name} lite={false} still={false} active frozen yaw={ART_YAW[view]} onReady={() => setReady(true)} />
    </div>
  );
}
