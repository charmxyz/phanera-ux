"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createVoxelMaterials, setVoxelAttributes, voxelUniforms } from "./voxel-material";
import { VoxelLights, useWindowPointer, voxelGl } from "./voxel-stage";
import { generateSculpture, type SculptureName } from "./sculptures";

export interface SculptureSceneProps {
  name: SculptureName;
  lite: boolean;
  /** prefers-reduced-motion: assembled, no motion. */
  still: boolean;
  active: boolean;
  /** For static renders: assembled, idle motion frozen at a fixed time, turned to `yaw`. */
  frozen?: boolean;
  /** Extra turn, radians, added to the sculpture's resting angle. */
  yaw?: number;
  onReady?: () => void;
}

/** Idle motion per sculpture (GLSL body of vfMotion). `base` is the cube's resting position. */
const MOTION: Partial<Record<SculptureName, string>> = {
  butterfly: /* glsl */ `
    if (aPart < 0.5) return vec3(0.0);
    float side = aPart < 1.5 ? -1.0 : 1.0;
    float a = 0.32 * (0.5 + 0.5 * sin(uTime * 1.7));
    float x = abs(base.x);
    return vec3(-side * x * (1.0 - cos(a)), 0.0, x * sin(a));
  `,
  orbit: /* glsl */ `
    if (aPart < 0.5) return vec3(0.0);
    float a = uTime * (aPart < 1.5 ? 0.22 : aPart < 2.5 ? -0.16 : 0.11);
    float c = cos(a), s = sin(a);
    vec3 r = vec3(base.x * c - base.z * s, base.y, base.x * s + base.z * c);
    return r - base;
  `,
  ripple: /* glsl */ `
    if (aPart > 1.5) return vec3(0.0, 0.12 * sin(uTime * 1.3), 0.0);
    if (aPart < 0.5) return vec3(0.0);
    float r = length(base.xz);
    return vec3(0.0, 0.035 * sin(r * 6.5 - uTime * 1.6) * exp(-0.5 * r) * smoothstep(0.25, 0.5, r), 0.0);
  `,
  dandelion: /* glsl */ `
    if (aPart < 1.5) return vec3(0.0);
    float t = uTime + aAnim.z;
    return vec3(sin(t * 0.45) * 0.12, sin(t * 0.62) * 0.1, cos(t * 0.38) * 0.06);
  `,
  bonsai: /* glsl */ `
    if (aPart < 1.5) return vec3(0.0);
    float t = uTime + aAnim.z;
    return vec3(sin(t * 0.5) * 0.015, sin(t * 0.7) * 0.012, 0.0);
  `,
  cairn: /* glsl */ `
    if (aPart < 0.5) return vec3(0.0);
    return vec3(0.0, 0.025 * (0.5 + 0.5 * sin(uTime * 0.9)), 0.0);
  `,
};

/** Camera and turntable setup per sculpture. */
type View = { elevation: number; yaw: number; tiltX?: number; spin: number; fit?: number };
const DEFAULT_VIEW: View = { elevation: 0.3, yaw: 0.4, spin: 0.08 };
const VIEW: Partial<Record<SculptureName, View>> = {
  knot: { elevation: 0.25, yaw: 0.35, tiltX: -0.2, spin: 0.1 },
  shell: { elevation: 0.3, yaw: 0.45, tiltX: -0.25, spin: 0.05 },
  butterfly: { elevation: 0.55, yaw: 0, tiltX: -0.35, spin: 0 },
  bonsai: { elevation: 0.3, yaw: -0.3, spin: 0.08 },
  orbit: { elevation: 0.35, yaw: 0.2, spin: 0.04 },
  cairn: { elevation: 0.35, yaw: 0.3, spin: 0.1, fit: 0.95 },
  crystal: { elevation: 0.3, yaw: 0.4, spin: 0.1 },
  ripple: { elevation: 0.62, yaw: 0, spin: 0.03, fit: 0.95 },
  dandelion: { elevation: 0.2, yaw: 0, spin: 0.06 },
  borromean: { elevation: 0.45, yaw: 0.6, tiltX: 0.3, spin: 0.08 },
  mobius: { elevation: 0.32, yaw: 1.1, tiltX: 0.25, spin: 0.08 },
  helix: { elevation: 0.15, yaw: 0, tiltX: 0, spin: 0.1 },
  slinky: { elevation: 0.3, yaw: 0.5, spin: 0.06 },
  tower: { elevation: 0.2, yaw: 0, tiltX: 0, spin: 0.08 },
  scallop: { elevation: 0.35, yaw: 0, tiltX: -0.25, spin: 0 },
  succulent: { elevation: 0.75, yaw: 0, spin: 0.05 },
  pinecone: { elevation: 0.2, yaw: 0, spin: 0.08 },
  mushroom: { elevation: 0.25, yaw: 0.2, spin: 0.06 },
  cactus: { elevation: 0.15, yaw: 0.2, spin: 0.06 },
  fern: { elevation: 0.2, yaw: -0.2, spin: 0 },
  ginkgo: { elevation: 0.3, yaw: 0, tiltX: -0.2, spin: 0 },
  jellyfish: { elevation: 0.25, yaw: 0, spin: 0.05 },
  wave: { elevation: 0.3, yaw: -0.55, spin: 0 },
  honeycomb: { elevation: 0.6, yaw: 0.2, spin: 0.06 },
  geodesic: { elevation: 0.3, yaw: 0.1, spin: 0.05 },
  arch: { elevation: 0.2, yaw: 0.45, spin: 0.06 },
  mountain: { elevation: 0.5, yaw: 0.3, spin: 0.05 },
  stair: { elevation: 0.3, yaw: 0.2, spin: 0.08 },
  acorn: { elevation: 0.3, yaw: 0, spin: 0.06 },
  conifer: { elevation: 0.15, yaw: 0, spin: 0.06 },
  balloon: { elevation: 0.15, yaw: 0, spin: 0.06 },
  rocket: { elevation: 0.15, yaw: 0, spin: 0.06 },
  key: { elevation: 0.15, yaw: 0.35, spin: 0.06 },
};

const ASSEMBLE = 3.2;
const FROZEN_AT = 7.3;

/** Assembly plays once per page load per sculpture; remounts show it finished. */
const played = new Set<SculptureName>();

function Sculpture({ name, lite, still, frozen, yaw = 0, onReady }: Omit<SculptureSceneProps, "active">) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const spin = useRef<THREE.Group>(null);
  const view = VIEW[name] ?? DEFAULT_VIEW;
  const finished = still || frozen || played.has(name);
  const time = useRef(frozen ? FROZEN_AT : finished ? ASSEMBLE + 1 : 0);

  const invalidate = useThree((s) => s.invalidate);
  const data = useMemo(() => generateSculpture(name, { size: lite ? 0.055 : 0.036 }), [name, lite]);

  const { geometry, material, depthMaterial } = useMemo(() => {
    const g = new THREE.BoxGeometry(data.size * 0.92, data.size * 0.92, data.size * 0.92);
    const anim = new Float32Array(data.count * 4);
    for (let i = 0; i < data.count; i++) {
      anim[i * 4] = data.order[i];
      anim[i * 4 + 2] = data.phase[i];
      anim[i * 4 + 3] = data.seed[i];
    }
    setVoxelAttributes(g, { scatter: new Float32Array(data.count * 3), anim, part: data.part });
    return { geometry: g, ...createVoxelMaterials({ key: `sculpture-${name}`, motion: MOTION[name], still: Boolean(still), entrance: "grow" }) };
  }, [data, name, still]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); depthMaterial.dispose(); }, [geometry, material, depthMaterial]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < data.count; i++) {
      const sd = data.seed[i];
      const j = (sd - 0.5) * 2;
      o.position.set(data.positions[i * 3], data.positions[i * 3 + 1] + j * data.size * 0.06, data.positions[i * 3 + 2]);
      o.rotation.set(j * 0.04, ((sd * 7.31) % 1 - 0.5) * 0.08, ((sd * 3.17) % 1 - 0.5) * 0.06);
      o.scale.setScalar(0.92 + 0.08 * ((sd * 5.71) % 1));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      const v = (1 - data.occlusion[i] * 0.5) * (0.95 + 0.05 * ((sd * 11.3) % 1));
      mesh.setColorAt(i, c.setRGB(v, v, v * 1.008));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.customDepthMaterial = depthMaterial;
    if (frozen) {
      const u = voxelUniforms(mesh);
      u.uTime.value = FROZEN_AT;
      u.uProgress.value = 1;
      u.uMotion.value = 1;
    }
    invalidate();
    onReady?.();
  }, [data, depthMaterial, frozen, invalidate, onReady]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const u = voxelUniforms(mesh);
    if (!still && !frozen) time.current += Math.min(delta, 0.1);
    const t = time.current;
    u.uTime.value = t;
    u.uProgress.value = Math.min(1, Math.max(0, (t - 0.15) / ASSEMBLE));
    if (frozen) u.uMotion.value = 1;
    if (u.uProgress.value >= 1) played.add(name);
    if (!still && !frozen && spin.current) {
      spin.current.rotation.y += Math.min(delta, 0.05) * view.spin * (0.4 + 0.6 * u.uProgress.value);
      // No turntable: a slow sway instead, so it still feels alive.
      if (!view.spin) spin.current.rotation.y = view.yaw + yaw + Math.sin(t * 0.25) * 0.18;
    }
  });

  return (
    <group rotation={[view.tiltX ?? 0, 0, 0]}>
      <group ref={spin} rotation={[0, view.yaw + yaw, 0]}>
        <instancedMesh ref={meshRef} args={[geometry, material, data.count]} castShadow={!lite} receiveShadow={!lite} frustumCulled={false} />
      </group>
    </group>
  );
}

function Rig({ name, still, radius }: { name: SculptureName; still: boolean; radius: number }) {
  const get = useThree((s) => s.get);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const pointer = useWindowPointer(!still);
  const eased = useRef({ x: 0, y: 0 });
  const view = VIEW[name] ?? DEFAULT_VIEW;
  const fov = 30;
  const aspect = width / Math.max(1, height);
  // Fit the bounding sphere, pulling back on narrow canvases.
  const distance = ((radius * (view.fit ?? 1.05)) / Math.sin(((fov / 2) * Math.PI) / 180)) * Math.max(1, 1 / aspect);

  const place = () => {
    const cam = get().camera;
    const el = view.elevation - eased.current.y * 0.08;
    cam.position.set(Math.sin(eased.current.x * 0.12) * distance, Math.sin(el) * distance, Math.cos(el) * distance);
    cam.lookAt(0, 0, 0);
  };
  useLayoutEffect(place);
  useFrame((_, delta) => {
    if (still) return;
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * 1.6);
    eased.current.x += (pointer.current.x - eased.current.x) * k;
    eased.current.y += (pointer.current.y - eased.current.y) * k;
    place();
  });
  return null;
}

export default function SculptureScene({ name, lite, still, active, frozen, yaw, onReady }: SculptureSceneProps) {
  // Same radius the sculpture computes; cheap enough to read from a lite build.
  const radius = useMemo(() => generateSculpture(name, { size: 0.08 }).radius, [name]);
  const quiet = still || frozen;
  return (
    <Canvas
      dpr={lite ? [1, 1.5] : [1, 1.75]}
      shadows={lite ? false : "percentage"}
      frameloop={quiet || !active ? "demand" : "always"}
      camera={{ fov: 30, near: 0.1, far: 80, position: [0, 1, 8] }}
      gl={{ ...voxelGl, preserveDrawingBuffer: Boolean(frozen) }}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <Rig name={name} still={Boolean(quiet)} radius={radius} />
      <VoxelLights shadows={!lite} shadowBox={[-2.6, 2.6, 2.6, -2.6]} keyPosition={[-5, 6, 3.5]} ambient={0.85} />
      <Sculpture name={name} lite={lite} still={still} frozen={frozen} yaw={yaw} onReady={onReady} />
    </Canvas>
  );
}
