/**
 * Sparse voxel grid and the primitives the sculptures are built from: swept tubes,
 * superellipsoids, thin surfaces and 2D outline helpers. Pure data.
 */

export type Vec3 = [number, number, number];

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: Vec3): Vec3 => scale(a, 1 / (len(a) || 1));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Catmull-Rom through control points, t in 0…1. */
export function spline(pts: Vec3[]) {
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

export type Mark = { order: number; part?: number; phase?: number };

export class Grid {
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
export function sweep(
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
export function blob(g: Grid, c: Vec3, r: Vec3, mark: Mark, { p = 2, rotY = 0, rotZ = 0, carve = false } = {}) {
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
export function inPolygon(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
    const [xa, ya] = poly[a], [xb, yb] = poly[b];
    if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
  }
  return inside;
}

export function segmentDistance(x: number, y: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

export function chaikin(poly: [number, number][], rounds: number) {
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

/** A thin surface p(u, v), u and v in 0…1, thickened along its normal by `layers` cells each side. */
export function surface(g: Grid, fn: (u: number, v: number) => Vec3, { layers = 1, mark }: { layers?: number; mark: (u: number, v: number) => Mark }) {
  // Sample density from the surface's extent, so samples land well under a cell apart.
  let du = 0, dv = 0;
  for (let k = 0; k < 8; k++) {
    const a = k / 8;
    du = Math.max(du, len(sub(fn(1, a), fn(0, a))), len(sub(fn(0.5, a), fn(0, a))) * 2);
    dv = Math.max(dv, len(sub(fn(a, 1), fn(a, 0))), len(sub(fn(a, 0.5), fn(a, 0))) * 2);
  }
  const nu = Math.ceil((du * 2.2) / g.size), nv = Math.ceil((dv * 2.2) / g.size);
  const e = 1e-3;
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv;
      const p = fn(u, v);
      const n = norm(cross(sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)))));
      const m = mark(u, v);
      for (let l = -layers; l <= layers; l++) {
        const q = add(p, scale(n, l * g.size * 0.7));
        g.set(g.cell(q[0]), g.cell(q[1]), g.cell(q[2]), m);
      }
    }
}
