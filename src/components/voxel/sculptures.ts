/**
 * Procedural voxel sculptures for the solution pages, menus and blog art, in the
 * same style as the hero flower: smooth shapes snapped to a cubic grid.
 *
 * Each sculpture is a union of primitives (swept tubes, superellipsoids, prisms,
 * extruded outlines) written into a sparse grid. Interior cells are dropped and the
 * rest get baked occlusion from their neighbours. Pure data — no three.js imports.
 */

export const SCULPTURES = ["knot", "shell", "butterfly", "bonsai", "orbit", "cairn", "crystal", "ripple", "dandelion"] as const;
export type SculptureName = (typeof SCULPTURES)[number];

export interface Sculpture {
  count: number;
  size: number;
  /** xyz per voxel, centred on the bounding box. */
  positions: Float32Array;
  /** Assembly order 0…1. */
  order: Float32Array;
  /** 0 (exposed) … 1 (deep in a crease). */
  occlusion: Float32Array;
  /** Deterministic random 0…1 per voxel. */
  seed: Float32Array;
  /** Part id, read by each sculpture's motion shader. */
  part: Float32Array;
  /** Per-element phase, so a whole element moves together. */
  phase: Float32Array;
  /** Bounding-sphere radius around the origin. */
  radius: number;
}

type Vec3 = [number, number, number];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec3): Vec3 => scale(a, 1 / (len(a) || 1));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Catmull-Rom through control points, t in 0…1. */
function spline(pts: Vec3[]) {
  return (t: number): Vec3 => {
    const n = pts.length - 1;
    const f = Math.min(Math.max(t, 0), 1) * n;
    const i = Math.min(Math.floor(f), n - 1);
    const u = f - i;
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n)];
    const out: Vec3 = [0, 0, 0];
    for (let k = 0; k < 3; k++)
      out[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
    return out;
  };
}

/* ------------------------------------------------------------------ grid */

type Mark = { order: number; part?: number; phase?: number };

class Grid {
  private index = new Map<number, number>();
  private removed = new Set<number>();
  cells: number[] = [];
  orders: number[] = [];
  parts: number[] = [];
  phases: number[] = [];
  constructor(readonly size: number) {}

  key(i: number, j: number, k: number) {
    return ((i + 1024) * 2048 + (j + 1024)) * 2048 + (k + 1024);
  }
  has(i: number, j: number, k: number) {
    const key = this.key(i, j, k);
    return this.index.has(key) && !this.removed.has(key);
  }
  set(i: number, j: number, k: number, m: Mark) {
    const key = this.key(i, j, k);
    if (this.index.has(key)) {
      this.removed.delete(key);
      return;
    }
    this.index.set(key, this.orders.length);
    this.cells.push(i, j, k);
    this.orders.push(Math.min(1, Math.max(0, m.order)));
    this.parts.push(m.part ?? 0);
    this.phases.push(m.phase ?? 0);
  }
  remove(i: number, j: number, k: number) {
    const key = this.key(i, j, k);
    if (this.index.has(key)) this.removed.add(key);
  }
  cell = (v: number) => Math.round(v / this.size);
  /** Visit every cell centre in an axis-aligned box. */
  box(min: Vec3, max: Vec3, fn: (p: Vec3, i: number, j: number, k: number) => void) {
    const s = this.size;
    for (let i = this.cell(min[0]); i <= this.cell(max[0]); i++)
      for (let j = this.cell(min[1]); j <= this.cell(max[1]); j++)
        for (let k = this.cell(min[2]); k <= this.cell(max[2]); k++) fn([i * s, j * s, k * s], i, j, k);
  }
  isRemoved(key: number) {
    return this.removed.has(key);
  }
}

/** Tube swept along a curve. `profile(phi, t)` scales the radius around the tube (ridges, twists). */
function sweep(
  g: Grid,
  curve: (t: number) => Vec3,
  radius: (t: number) => number,
  opts: { t0?: number; t1?: number; mark: (t: number) => Mark; profile?: (phi: number, t: number) => number; squashZ?: number; carve?: boolean },
) {
  const { t0 = 0, t1 = 1, profile, squashZ = 1 } = opts;
  // Arc length, to space samples well under a cell apart.
  let length = 0;
  let prev = curve(t0);
  for (let s = 1; s <= 200; s++) {
    const p = curve(lerp(t0, t1, s / 200));
    length += len(sub(p, prev));
    prev = p;
  }
  const n = Math.max(2, Math.ceil(length / (g.size * 0.45)));
  // Parallel-transported frame, for the profile angle.
  let normal: Vec3 | null = null;
  for (let s = 0; s <= n; s++) {
    const t = lerp(t0, t1, s / n);
    const c = curve(t);
    const r = radius(t);
    if (r <= 0) continue;
    const tan = norm(sub(curve(Math.min(t1, t + 1e-3)), curve(Math.max(t0, t - 1e-3))));
    if (!normal) {
      const ref: Vec3 = Math.abs(tan[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      normal = norm(cross(cross(tan, ref), tan));
    } else normal = norm(sub(normal, scale(tan, dot(normal, tan))));
    const n0: Vec3 = normal;
    const binormal = cross(tan, n0);
    const reach = r * 1.15;
    const mark = opts.mark(t);
    g.box(sub(c, [reach, reach, reach]), add(c, [reach, reach, reach]), (p, i, j, k) => {
      const d = sub(p, c);
      d[2] /= squashZ;
      let rr = r;
      if (profile) rr *= profile(Math.atan2(dot(d, binormal), dot(d, n0)), t);
      if (dot(d, d) > rr * rr) return;
      if (opts.carve) g.remove(i, j, k);
      else g.set(i, j, k, mark);
    });
  }
}

/** Superellipsoid (p = 2 is an ellipsoid; higher is boxier), rotated about y then z. */
function blob(g: Grid, c: Vec3, r: Vec3, mark: Mark, { p = 2, rotY = 0, rotZ = 0, carve = false } = {}) {
  const reach = Math.max(r[0], r[1], r[2]) * 1.05;
  const cy = Math.cos(rotY), sy = Math.sin(rotY), cz = Math.cos(rotZ), sz = Math.sin(rotZ);
  g.box(sub(c, [reach, reach, reach]), add(c, [reach, reach, reach]), (q, i, j, k) => {
    let x = q[0] - c[0], y = q[1] - c[1], z = q[2] - c[2];
    [x, y] = [x * cz + y * sz, -x * sz + y * cz];
    [x, z] = [x * cy - z * sy, x * sy + z * cy];
    if (Math.abs(x / r[0]) ** p + Math.abs(y / r[1]) ** p + Math.abs(z / r[2]) ** p > 1) return;
    if (carve) g.remove(i, j, k);
    else g.set(i, j, k, mark);
  });
}

/** Even-odd point-in-polygon. */
function inPolygon(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const [xa, ya] = poly[a], [xb, yb] = poly[b];
    if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
}

function segmentDistance(x: number, y: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

function chaikin(poly: [number, number][], rounds: number) {
  let pts = poly;
  for (let r = 0; r < rounds; r++) {
    const next: [number, number][] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    pts = next;
  }
  return pts;
}

/* ------------------------------------------------------------- shapes */

/** Trefoil knot, a rope with a slow twist. */
function knot(g: Grid) {
  const s = 0.5;
  const curve = (t: number): Vec3 => [s * (Math.sin(t) + 2 * Math.sin(2 * t)), s * (Math.cos(t) - 2 * Math.cos(2 * t)), s * -Math.sin(3 * t) * 1.1];
  sweep(g, curve, () => 0.34, {
    t0: 0,
    t1: Math.PI * 2,
    mark: (t) => ({ order: t / (Math.PI * 2) }),
    profile: (phi, t) => 1 + 0.08 * Math.cos(5 * phi + 9 * t),
  });
}

/** Nautilus: a logarithmic spiral tube with growth ribs and an open mouth. */
function shell(g: Grid) {
  const b = Math.log(3) / (Math.PI * 2);
  const R0 = 1.05;
  const end = 0.55 * Math.PI;
  const start = -4.2 * Math.PI;
  const rho = (th: number) => R0 * Math.exp(b * th);
  const curve = (th: number): Vec3 => [rho(th) * Math.cos(th), rho(th) * Math.sin(th), 0];
  const ribs = (th: number) => 1 - 0.07 * Math.pow(0.5 + 0.5 * Math.cos(th * 9), 8);
  sweep(g, curve, (th) => 0.6 * rho(th) * ribs(th), { t0: start, t1: end, squashZ: 0.82, mark: (th) => ({ order: (th - start) / (end - start) }) });
  // Hollow the last stretch so the mouth reads as open.
  sweep(g, curve, (th) => 0.47 * rho(th), { t0: end - 0.7, t1: end + 0.4, squashZ: 0.82, carve: true, mark: () => ({ order: 0 }) });
}

/** Butterfly: two wing plates with raised veins and rims, a segmented body and antennae. */
function butterfly(g: Grid) {
  const s = g.size;
  const fore = chaikin([[0.06, 0.08], [0.35, 0.5], [0.8, 0.98], [1.25, 1.3], [1.62, 1.4], [1.72, 1.22], [1.56, 0.85], [1.4, 0.45], [1.1, 0.18], [0.6, 0.02]], 2);
  const hind = chaikin([[0.06, -0.04], [0.55, -0.08], [0.98, -0.22], [1.2, -0.5], [1.14, -0.82], [0.94, -1.02], [0.64, -1.1], [0.44, -1.34], [0.3, -1.18], [0.22, -0.86], [0.1, -0.4]], 2);
  const root: [number, number] = [0.08, 0.02];
  const veinsFor = (poly: [number, number][]) => {
    const out: [[number, number], [number, number]][] = [];
    for (let i = 0; i < poly.length; i += Math.floor(poly.length / 7)) {
      const p = poly[i];
      out.push([root, [root[0] + (p[0] - root[0]) * 0.9, root[1] + (p[1] - root[1]) * 0.9]]);
    }
    return out;
  };
  const veins = [...veinsFor(fore), ...veinsFor(hind)];
  const edgeDist = (x: number, y: number, poly: [number, number][]) => {
    let d = Infinity;
    for (let i = 0; i < poly.length; i++) d = Math.min(d, segmentDistance(x, y, poly[i], poly[(i + 1) % poly.length]));
    return d;
  };
  const lift = 0.3; // dihedral: wings rise toward the viewer
  for (let x = s * 1.5; x <= 1.8; x += s)
    for (let y = -1.25; y <= 1.4; y += s) {
      const inFore = inPolygon(x, y, fore), inHind = inPolygon(x, y, hind);
      if (!inFore && !inHind) continue;
      const poly = inFore ? fore : hind;
      const rim = edgeDist(x, y, poly) < 0.06;
      const vein = veins.some(([a, b]) => segmentDistance(x, y, a, b) < s * 0.75);
      // Two eye-spots, raised rings near the wing tips.
      const spot = inFore ? Math.abs(Math.hypot(x - 1.3, y - 0.95) - 0.14) < s * 0.8 : Math.abs(Math.hypot(x - 0.8, y + 0.7) - 0.1) < s * 0.8;
      const layers = vein || spot ? 4 : rim ? 3 : 1;
      const order = 0.25 + 0.7 * (Math.hypot(x, y) / 2.1);
      for (const side of [-1, 1]) {
        const wx = side * x * Math.cos(lift);
        const wz = x * Math.sin(lift);
        for (let l = 0; l < layers; l++)
          g.set(g.cell(wx), g.cell(y), g.cell(wz + l * s), { order, part: side < 0 ? 1 : 2 });
      }
    }
  const body = { order: 0, part: 0 };
  sweep(g, (t) => [0, lerp(-0.95, 0.62, t), 0.06], (t) => 0.07 + 0.035 * Math.sin(t * Math.PI), { mark: (t) => ({ ...body, order: t * 0.2 }), profile: (_, t) => 1 + 0.12 * Math.cos(t * 40) });
  blob(g, [0, 0.42, 0.07], [0.12, 0.17, 0.12], body);
  blob(g, [0, 0.72, 0.08], [0.1, 0.1, 0.1], body);
  for (const side of [-1, 1]) {
    const antenna = spline([[side * 0.04, 0.78, 0.08], [side * 0.18, 1.1, 0.12], [side * 0.42, 1.42, 0.16]]);
    sweep(g, antenna, () => s * 0.6, { mark: (t) => ({ order: 0.2 + t * 0.1 }) });
    blob(g, [side * 0.43, 1.44, 0.16], [0.05, 0.05, 0.05], { order: 0.3 });
  }
}

/** Bonsai: an S-curved trunk, root flare, and cloud-like foliage pads. */
function bonsai(g: Grid) {
  const rnd = mulberry32(42);
  const trunkPts: Vec3[] = [[0, -1.35, 0], [0.28, -0.9, 0.05], [-0.22, -0.35, 0], [0.18, 0.15, -0.05], [-0.04, 0.6, 0]];
  const trunk = spline(trunkPts);
  sweep(g, trunk, (t) => lerp(0.26, 0.09, t), { mark: (t) => ({ order: t * 0.4 }), profile: (phi) => 1 + 0.06 * Math.cos(7 * phi) });
  for (let r = 0; r < 5; r++) {
    const a = (r / 5) * Math.PI * 2 + 0.4;
    const root = spline([[0, -1.18, 0], [Math.cos(a) * 0.3, -1.36, Math.sin(a) * 0.25], [Math.cos(a) * 0.62, -1.48, Math.sin(a) * 0.45]]);
    sweep(g, root, (t) => lerp(0.13, 0.03, t), { mark: () => ({ order: 0.02 }) });
  }
  const pads: { from: number; to: Vec3; r: Vec3 }[] = [
    { from: 0.42, to: [-1.12, 0.02, 0.12], r: [0.58, 0.2, 0.46] },
    { from: 0.66, to: [1.05, 0.32, 0], r: [0.62, 0.22, 0.46] },
    { from: 1, to: [-0.08, 0.86, 0], r: [0.78, 0.28, 0.56] },
    { from: 0.3, to: [0.82, -0.42, 0.38], r: [0.42, 0.16, 0.32] },
  ];
  pads.forEach((pad, pi) => {
    const start = trunk(pad.from);
    const ctrl: Vec3 = [lerp(start[0], pad.to[0], 0.5), Math.max(start[1], pad.to[1]) + 0.18, lerp(start[2], pad.to[2], 0.5)];
    const branch = spline([start, ctrl, pad.to]);
    sweep(g, branch, (t) => lerp(0.08, 0.04, t), { mark: (t) => ({ order: 0.35 + 0.2 * t }) });
    const mark = { order: 0.6, part: 2, phase: pi * 1.7 };
    // A flat underside with billowing clumps on top.
    blob(g, add(pad.to, [0, -pad.r[1] * 0.3, 0]), [pad.r[0] * 0.92, pad.r[1] * 0.55, pad.r[2] * 0.9], mark);
    for (let c = 0; c < 34; c++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
      const cx = pad.to[0] + Math.cos(a) * d * pad.r[0] * 0.8, cz = pad.to[2] + Math.sin(a) * d * pad.r[2] * 0.8;
      const cy = pad.to[1] + (1 - d * d) * pad.r[1] * 0.9;
      const rr = 0.11 + rnd() * 0.1;
      blob(g, [cx, cy, cz], [rr, rr * 0.85, rr], { ...mark, order: 0.6 + 0.4 * d });
    }
  });
}

/** A sphere with three tilted rings, each carrying a moon. Rings precess in the shader. */
function orbit(g: Grid) {
  blob(g, [0, 0, 0], [0.55, 0.55, 0.55], { order: 0 });
  // Equatorial bands on the core.
  for (const y of [-0.22, 0.22]) sweep(g, (t) => [Math.cos(t) * 0.53 * Math.cos(Math.asin(y / 0.55)), y, Math.sin(t) * 0.53 * Math.cos(Math.asin(y / 0.55))], () => 0.035, { t0: 0, t1: Math.PI * 2, mark: () => ({ order: 0.2 }) });
  const rings: { tilt: number; yaw: number; R: number }[] = [
    { tilt: 1.15, yaw: 0, R: 1.05 },
    { tilt: 1.15, yaw: 2.1, R: 1.25 },
    { tilt: 1.15, yaw: 4.2, R: 1.45 },
  ];
  rings.forEach((ring, ri) => {
    const ct = Math.cos(ring.tilt), st = Math.sin(ring.tilt), cy = Math.cos(ring.yaw), sy = Math.sin(ring.yaw);
    const at = (t: number): Vec3 => {
      const x = Math.cos(t) * ring.R, z0 = Math.sin(t) * ring.R;
      const y = z0 * st, z = z0 * ct;
      return [x * cy - z * sy, y, x * sy + z * cy];
    };
    const mark = (t: number) => ({ order: 0.3 + 0.2 * ri + 0.2 * (t / (Math.PI * 2)), part: ri + 1 });
    sweep(g, at, () => 0.08, { t0: 0, t1: Math.PI * 2, mark });
    const m = at(1.2 + ri * 2);
    blob(g, m, [0.16, 0.16, 0.16], { order: 0.9, part: ri + 1 });
  });
}

/** Five balanced pebbles. */
function cairn(g: Grid) {
  const stones: { c: Vec3; r: Vec3; rotY: number; rotZ: number }[] = [
    { c: [0, -1.05, 0], r: [1.0, 0.32, 0.75], rotY: 0.2, rotZ: 0.03 },
    { c: [0.08, -0.5, 0.02], r: [0.78, 0.27, 0.6], rotY: 0.6, rotZ: -0.05 },
    { c: [-0.05, -0.05, 0], r: [0.6, 0.24, 0.48], rotY: -0.3, rotZ: 0.06 },
    { c: [0.04, 0.33, 0], r: [0.44, 0.2, 0.36], rotY: 0.9, rotZ: -0.08 },
    { c: [0, 0.63, 0], r: [0.27, 0.15, 0.24], rotY: 0.2, rotZ: 0.1 },
  ];
  stones.forEach((s, i) => blob(g, s.c, s.r, { order: i / 5 + 0.05, part: i === 4 ? 1 : 0 }, { p: 2.5, rotY: s.rotY, rotZ: s.rotZ }));
}

/** Hexagonal quartz points rising from a rough base. */
function crystal(g: Grid) {
  const rnd = mulberry32(7);
  blob(g, [0, -1.1, 0], [1.0, 0.3, 0.75], { order: 0 }, { p: 2.2 });
  for (let n = 0; n < 40; n++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.85;
    const r = 0.06 + rnd() * 0.08;
    blob(g, [Math.cos(a) * d, -0.95 + rnd() * 0.08, Math.sin(a) * d * 0.7], [r, r * 0.8, r], { order: 0.05 });
  }
  const points: { base: Vec3; dir: Vec3; L: number; R: number }[] = [
    { base: [0, -1.0, 0], dir: [0.02, 1, 0.05], L: 2.35, R: 0.33 },
    { base: [0.3, -1.0, 0.15], dir: [0.55, 1, 0.25], L: 1.7, R: 0.25 },
    { base: [-0.3, -1.0, -0.05], dir: [-0.6, 1, 0.1], L: 1.55, R: 0.26 },
    { base: [0.05, -1.0, -0.3], dir: [0.15, 1, -0.6], L: 1.35, R: 0.22 },
    { base: [-0.15, -1.0, 0.32], dir: [-0.25, 1, 0.6], L: 1.15, R: 0.2 },
    { base: [0.55, -1.0, -0.2], dir: [0.9, 1, -0.3], L: 0.95, R: 0.17 },
    { base: [-0.6, -1.0, 0.2], dir: [-0.9, 0.9, 0.4], L: 0.85, R: 0.16 },
  ];
  const normals = [0, 1, 2].map((k) => (k * Math.PI) / 3);
  for (const p of points) {
    const axis = norm(p.dir);
    const u = norm(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const v = cross(axis, u);
    const tip = p.R * 1.6;
    const end = add(p.base, scale(axis, p.L));
    const reach = p.R * 1.2;
    const lo: Vec3 = [Math.min(p.base[0], end[0]) - reach, Math.min(p.base[1], end[1]) - reach, Math.min(p.base[2], end[2]) - reach];
    const hi: Vec3 = [Math.max(p.base[0], end[0]) + reach, Math.max(p.base[1], end[1]) + reach, Math.max(p.base[2], end[2]) + reach];
    g.box(lo, hi, (q, i, j, k) => {
      const d = sub(q, p.base);
      const h = dot(d, axis);
      if (h < 0 || h > p.L) return;
      const x = dot(d, u), y = dot(d, v);
      const hex = Math.max(...normals.map((a) => Math.abs(x * Math.cos(a) + y * Math.sin(a))));
      const allowed = h > p.L - tip ? (p.R * (p.L - h)) / tip : p.R;
      if (hex > allowed * 0.866) return;
      g.set(i, j, k, { order: 0.15 + 0.85 * (h / p.L) * (p.L / 2.35) });
    });
  }
}

/** A drop falling into a pond: terraced ripples (part 1, gently moving in the shader) and a bobbing drop (part 2). */
function ripple(g: Grid) {
  const s = g.size;
  const R = 1.75;
  for (let x = -R; x <= R; x += s)
    for (let z = -R; z <= R; z += s) {
      const r = Math.hypot(x, z);
      const edge = R * (1 + 0.03 * Math.sin(Math.atan2(z, x) * 5));
      if (r > edge) continue;
      // Terraced rings, tallest near the splash, fading out toward the rim.
      const h = Math.round((0.16 * Math.sin(r * 6.5 - 1.2) * Math.exp(-0.55 * r) * Math.min(1, Math.max(0, (r - 0.3) / 0.25))) / s);
      for (let l = -2; l <= h; l++) g.set(g.cell(x), l, g.cell(z), { order: r / R, part: 1 });
    }
  // The splash crown at the centre.
  sweep(g, (t) => [Math.cos(t) * 0.2, 0.1, Math.sin(t) * 0.2], () => 0.06, { t0: 0, t1: Math.PI * 2, mark: () => ({ order: 0.1 }), profile: (_, t) => 1 + 0.5 * Math.max(0, Math.cos(t * 7)) });
  blob(g, [0, 0.12, 0], [0.09, 0.14, 0.09], { order: 0.15 });
  blob(g, [0, 0.95, 0], [0.13, 0.17, 0.13], { order: 1, part: 2 });
}

/** A dandelion seed head on a curved stem, with a few seeds drifting away (part 2). */
function dandelion(g: Grid) {
  const s = g.size;
  const head: Vec3 = [0, 0.45, 0];
  blob(g, head, [0.17, 0.17, 0.17], { order: 0.4 });
  const stem = spline([[0.02, 0.3, 0], [0.12, -0.5, 0.02], [0.05, -1.2, 0], [0.2, -1.75, 0.04]]);
  sweep(g, stem, () => 0.05, { mark: (t) => ({ order: 0.4 * (1 - t) }) });
  const N = 110;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const seed = (from: Vec3, dir: Vec3, L: number, mark: Mark) => {
    sweep(g, (t) => add(from, scale(dir, lerp(0.17, L, t))), () => s * 0.55, { mark: () => mark });
    blob(g, add(from, scale(dir, L)), [0.065, 0.065, 0.065], mark);
  };
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    if (y < -0.72) continue;
    const r = Math.sqrt(1 - y * y), th = golden * i;
    const dir: Vec3 = [Math.cos(th) * r, y, Math.sin(th) * r];
    seed(head, dir, 0.95, { order: 0.5 + 0.5 * ((y + 1) / 2) });
  }
  // Drifting seeds, up and to the right.
  const drift: Vec3[] = [[1.25, 1.25, 0.2], [1.6, 0.7, -0.3], [0.85, 1.75, -0.2], [1.85, 1.45, 0.3]];
  drift.forEach((c, i) => {
    const dir = norm([0.3 - i * 0.1, 1, 0.1]);
    seed(sub(c, scale(dir, 0.5)), dir, 0.5, { order: 1, part: 2, phase: i * 1.9 });
  });
}

const BUILDERS: Record<SculptureName, (g: Grid) => void> = { knot, shell, butterfly, bonsai, orbit, cairn, crystal, ripple, dandelion };

/* ------------------------------------------------------------ finalize */

export function generateSculpture(name: SculptureName, { size = 0.045 } = {}): Sculpture {
  const g = new Grid(size);
  BUILDERS[name](g);

  const keep: number[] = [];
  const n = g.orders.length;
  const kept = (i: number, j: number, k: number) => g.has(i, j, k);
  for (let c = 0; c < n; c++) {
    const i = g.cells[c * 3], j = g.cells[c * 3 + 1], k = g.cells[c * 3 + 2];
    if (g.isRemoved(g.key(i, j, k))) continue;
    // Drop cells hidden on all six sides.
    if (kept(i + 1, j, k) && kept(i - 1, j, k) && kept(i, j + 1, k) && kept(i, j - 1, k) && kept(i, j, k + 1) && kept(i, j, k - 1)) continue;
    keep.push(c);
  }

  const count = keep.length;
  const positions = new Float32Array(count * 3);
  const order = new Float32Array(count);
  const occlusion = new Float32Array(count);
  const seed = new Float32Array(count);
  const part = new Float32Array(count);
  const phase = new Float32Array(count);
  const rnd = mulberry32(name.length * 7919 + 13);
  const min: Vec3 = [Infinity, Infinity, Infinity], max: Vec3 = [-Infinity, -Infinity, -Infinity];

  keep.forEach((c, o) => {
    const i = g.cells[c * 3], j = g.cells[c * 3 + 1], k = g.cells[c * 3 + 2];
    const p: Vec3 = [i * size, j * size, k * size];
    for (let a = 0; a < 3; a++) {
      positions[o * 3 + a] = p[a];
      min[a] = Math.min(min[a], p[a]);
      max[a] = Math.max(max[a], p[a]);
    }
    // Occlusion: filled neighbours in the 3×3×3 block plus the six cells two steps out.
    // A flat face has about 17 + 1; a crease has more.
    let filled = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) if ((di || dj || dk) && kept(i + di, j + dj, k + dk)) filled++;
    for (const [di, dj, dk] of [[2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2], [0, 0, -2]]) if (kept(i + di, j + dj, k + dk)) filled++;
    occlusion[o] = Math.min(1, Math.max(0, (filled - 18) / 9));
    order[o] = Math.min(1, Math.max(0, g.orders[c] + (rnd() - 0.5) * 0.05));
    seed[o] = rnd();
    part[o] = g.parts[c];
    phase[o] = g.phases[c];
  });

  const centre: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  let radius = 0;
  for (let o = 0; o < count; o++) {
    for (let a = 0; a < 3; a++) positions[o * 3 + a] -= centre[a];
    radius = Math.max(radius, Math.hypot(positions[o * 3], positions[o * 3 + 1], positions[o * 3 + 2]));
  }
  return { count, size, positions, order, occlusion, seed, part, phase, radius };
}
