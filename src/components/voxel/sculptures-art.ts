/**
 * More voxel sculptures, used as still art (blog thumbnails, menu cards). Same
 * primitives and look as the solution sculptures; every one is a distinct form.
 */
import { Grid, add, blob, cross, lerp, mulberry32, norm, scale, spline, sub, surface, sweep, type Mark, type Vec3 } from "./voxel-grid";

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const m = (order: number, part = 0): Mark => ({ order, part });
const line = (a: Vec3, b: Vec3) => (t: number) => add(a, scale(sub(b, a), t));

/** Torus knot (2, 5): five lobes, a twisted rope. */
function cinquefoil(g: Grid) {
  const s = 0.5;
  sweep(g, (t) => { const r = 2 + Math.cos(5 * t); return [s * r * Math.cos(2 * t), s * r * Math.sin(2 * t), s * Math.sin(5 * t) * 1.2]; }, () => 0.2, {
    t0: 0, t1: TAU, mark: (t) => m(t / TAU), profile: (phi, t) => 1 + 0.08 * Math.cos(4 * phi + 14 * t),
  });
}

/** Borromean rings: three perpendicular ellipses, no two linked. */
function borromean(g: Grid) {
  const a = 1.25, b = 0.62;
  const rings: ((t: number) => Vec3)[] = [
    (t) => [a * Math.cos(t), b * Math.sin(t), 0],
    (t) => [0, a * Math.cos(t), b * Math.sin(t)],
    (t) => [b * Math.sin(t), 0, a * Math.cos(t)],
  ];
  rings.forEach((f, i) => sweep(g, f, () => 0.16, { t0: 0, t1: TAU, mark: (t) => m(i * 0.3 + 0.3 * (t / TAU)), profile: (phi) => 1 + 0.06 * Math.cos(6 * phi) }));
}

/** Möbius band with a raised edge. */
function mobius(g: Grid) {
  const band = (u: number, v: number): Vec3 => {
    const U = u * TAU, V = (v - 0.5) * 1.15;
    const R = 1.3 + V * Math.cos(U / 2);
    return [R * Math.cos(U), V * Math.sin(U / 2), R * Math.sin(U)];
  };
  surface(g, band, { layers: 1, mark: (u) => m(u) });
  for (const v of [0, 1]) sweep(g, (u) => band(u, v), () => 0.05, { mark: (u) => m(u) });
}

/** DNA: two strands and base-pair rungs. */
function helix(g: Grid) {
  const turns = 2.1, H = 3.3, R = 0.62;
  const strand = (off: number) => (t: number): Vec3 => [R * Math.cos(t * turns * TAU + off), lerp(-H / 2, H / 2, t), R * Math.sin(t * turns * TAU + off)];
  const a = strand(0), b = strand(Math.PI * 0.8);
  sweep(g, a, () => 0.11, { mark: (t) => m(t * 0.5) });
  sweep(g, b, () => 0.11, { mark: (t) => m(t * 0.5) });
  const N = 24;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    sweep(g, line(a(t), b(t)), () => 0.05, { mark: () => m(0.5 + 0.5 * t) });
  }
}

/** A coil spring bent into an arch. */
function slinky(g: Grid) {
  const R = 1.4, coil = 0.42, k = 30;
  const f = (s: number): Vec3 => {
    const a = Math.PI * s;
    const C: Vec3 = [-R * Math.cos(a), R * Math.sin(a) - 0.6, 0];
    const T = norm([Math.sin(a), Math.cos(a), 0]);
    const N: Vec3 = [-T[1], T[0], 0];
    const w = k * TAU * s;
    return add(C, add(scale(N, coil * Math.cos(w)), [0, 0, coil * Math.sin(w)]));
  };
  sweep(g, f, () => 0.05, { mark: (s) => m(s) });
}

/** Tower shell: a tight conical spiral with spiral cords. */
function tower(g: Grid) {
  const k = 0.055, T = 10 * Math.PI;
  const f = (th: number) => Math.exp(-k * th);
  const c = (0.42 * 2 * 0.82) / TAU;
  const at = (th: number): Vec3 => [0.5 * f(th) * Math.cos(th), -1.2 + (c / k) * (1 - Math.exp(-k * th)), 0.5 * f(th) * Math.sin(th)];
  sweep(g, at, (th) => 0.42 * f(th) * (1 - 0.08 * Math.pow(0.5 + 0.5 * Math.cos(th * 7), 6)), {
    t0: 0, t1: T, mark: (th) => m(th / T), profile: (phi) => 1 + 0.05 * Math.cos(5 * phi),
  });
  sweep(g, at, (th) => 0.3 * f(th), { t0: -0.4, t1: 0.9, carve: true, mark: () => m(0) });
}

/** Scallop: a cupped fan with radial ribs and two hinge ears. */
function scallop(g: Grid) {
  surface(g, (u, v) => {
    const a = (u - 0.5) * 2.3;
    const r = 0.12 + v * 1.55;
    const cup = 0.38 * Math.sin(Math.PI * Math.min(1, v * 1.05)) * (1 - 0.25 * Math.abs(a));
    const rib = 0.075 * Math.min(1, v * 3) * Math.cos(u * TAU * 9);
    return [r * Math.sin(a), r * Math.cos(a) - 0.85, cup + rib];
  }, { layers: 1, mark: (_, v) => m(v) });
  for (const side of [-1, 1])
    for (let x = 0.05; x <= 0.45; x += g.size)
      for (let y = -0.98; y <= -0.6; y += g.size) {
        if (y > -0.6 - (x - 0.05) * 0.6) continue;
        for (let l = 0; l < 2; l++) g.set(g.cell(side * x), g.cell(y), l, m(0.05));
      }
}

/** Echeveria: thick pointed leaves in a golden-angle rosette. */
function succulent(g: Grid) {
  const N = 38;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1);
    const az = i * GOLDEN;
    const L = 0.35 + 1.05 * Math.pow(f, 0.7);
    const tilt = lerp(1.25, 0.15, f);
    const dir: Vec3 = [Math.cos(az) * Math.cos(tilt), Math.sin(tilt), Math.sin(az) * Math.cos(tilt)];
    const base: Vec3 = [0, 0.15 - 0.3 * f, 0];
    const w = 0.1 + 0.15 * f;
    sweep(g, (t) => add(base, add(scale(dir, L * t), [0, 0.2 * t * t * f, 0])), (t) => w * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t)), 0.6), {
      mark: (t) => m(0.1 + 0.8 * f + 0.1 * t),
    });
  }
}

/** Pine cone: spiral scales over an ovoid, with a stalk. */
function pinecone(g: Grid) {
  blob(g, [0, 0, 0], [0.45, 1.0, 0.45], m(0));
  const N = 150;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1);
    const y = lerp(-1.0, 0.95, f);
    const rr = 0.6 * Math.sqrt(Math.max(0, 1 - (y / 1.12) ** 2)) * (y < 0 ? 1 : 1 - 0.2 * y);
    const az = i * GOLDEN;
    const s = 0.1 + 0.09 * Math.sin(Math.PI * f);
    blob(g, [rr * Math.cos(az), y, rr * Math.sin(az)], [s, s * 0.55, s], m(f), { rotY: -az });
  }
  sweep(g, (t) => [0.04 * t, 0.98 + 0.3 * t, 0], () => 0.06, { mark: () => m(1) });
}

/** Three mushrooms with gilled caps on a mossy mound. */
function mushroom(g: Grid) {
  const rnd = mulberry32(3);
  blob(g, [0, -1.3, 0], [1.25, 0.2, 0.85], m(0), { p: 2.2 });
  const shrooms = [
    { x: -0.42, z: 0.05, h: 1.75, cap: 0.72, lean: -0.18 },
    { x: 0.55, z: -0.12, h: 1.15, cap: 0.52, lean: 0.22 },
    { x: 0.08, z: 0.5, h: 0.72, cap: 0.36, lean: 0.06 },
  ];
  for (const s of shrooms) {
    const base: Vec3 = [s.x, -1.2, s.z];
    const top: Vec3 = [s.x + s.lean, -1.2 + s.h, s.z];
    blob(g, add(top, [0, 0.04, 0]), [s.cap, s.cap * 0.55, s.cap], m(0.7), { p: 2.2 });
    blob(g, add(top, [0, -s.cap * 0.22, 0]), [s.cap * 0.86, s.cap * 0.36, s.cap * 0.86], m(0), { carve: true });
    for (let k = 0; k < 30; k++) {
      const a = (k / 30) * TAU;
      sweep(g, line(add(top, [0, -0.02, 0]), add(top, [Math.cos(a) * s.cap * 0.82, -s.cap * 0.1, Math.sin(a) * s.cap * 0.82])), () => g.size * 0.5, { mark: () => m(0.75) });
    }
    for (let k = 0; k < 7; k++) {
      const th = rnd() * 1.0, ph = rnd() * TAU;
      blob(g, add(top, [s.cap * Math.sin(th) * Math.cos(ph), 0.04 + s.cap * 0.55 * Math.cos(th), s.cap * Math.sin(th) * Math.sin(ph)]), [0.06 * s.cap + 0.02, 0.04, 0.06 * s.cap + 0.02], m(0.9));
    }
    const mid = add(line(base, top)(0.5), [s.lean * 0.3, 0, 0]);
    sweep(g, spline([base, mid, top]), (t) => lerp(0.16, 0.1, t) * (s.cap / 0.6), { mark: (t) => m(0.1 + 0.5 * t) });
  }
}

/** Saguaro: a ribbed column with two arms. */
function cactus(g: Grid) {
  const ribs = (phi: number) => 1 + 0.1 * Math.cos(10 * phi);
  const cap = (t: number, end: number) => (t > end ? Math.sqrt(Math.max(0, 1 - ((t - end) / (1 - end)) ** 2)) * 0.85 + 0.15 : 1);
  sweep(g, (t) => [0, lerp(-1.4, 1.35, t), 0], (t) => 0.34 * cap(t, 0.9), { mark: (t) => m(t * 0.6), profile: ribs });
  const arms: Vec3[][] = [
    [[0.25, -0.25, 0], [0.75, -0.2, 0.05], [0.86, 0.25, 0.05], [0.86, 0.8, 0]],
    [[-0.25, 0.15, 0.05], [-0.68, 0.2, 0], [-0.74, 0.55, 0], [-0.74, 1.0, 0.05]],
  ];
  for (const pts of arms) sweep(g, spline(pts), (t) => 0.21 * cap(t, 0.88), { mark: (t) => m(0.5 + 0.4 * t), profile: ribs });
  blob(g, [0, -1.48, 0], [0.95, 0.12, 0.7], m(0), { p: 2.2 });
  const rnd = mulberry32(9);
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU, d = 0.5 + rnd() * 0.4, r = 0.06 + rnd() * 0.07;
    blob(g, [Math.cos(a) * d, -1.38, Math.sin(a) * d * 0.7], [r, r * 0.7, r], m(0.05));
  }
}

/** Branching coral on a rock. */
function coral(g: Grid) {
  const rnd = mulberry32(11);
  const branch = (from: Vec3, dir: Vec3, L: number, r: number, depth: number) => {
    const to = add(from, scale(dir, L));
    const ctrl = add(from, scale(norm(add(dir, [(rnd() - 0.5) * 0.5, 0.15, (rnd() - 0.5) * 0.5])), L * 0.5));
    sweep(g, spline([from, ctrl, to]), (t) => lerp(r, r * 0.78, t), { mark: (t) => m(0.1 + (4 - depth) * 0.2 + t * 0.2) });
    if (depth === 0) {
      blob(g, to, [r * 1.15, r * 1.15, r * 1.15], m(1));
      return;
    }
    const n = depth > 2 ? 2 : 2 + (rnd() > 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const nd = norm(add(dir, [(rnd() - 0.5) * 1.2, 0.3, (rnd() - 0.5) * 1.2]));
      branch(to, nd, L * 0.72, r * 0.74, depth - 1);
    }
  };
  blob(g, [0, -1.3, 0], [0.75, 0.28, 0.55], m(0), { p: 2.2 });
  const trunks: [Vec3, Vec3][] = [[[-0.25, -1.1, 0.05], [-0.35, 1, 0.1]], [[0.2, -1.1, -0.05], [0.4, 1, -0.1]], [[0.0, -1.1, 0.2], [0.05, 1, 0.35]]];
  for (const [p, d] of trunks) branch(p, norm(d), 0.75, 0.13, 4);
}

/** Fern frond arching over, with a fiddlehead curl at its foot. */
function fern(g: Grid) {
  const s = g.size;
  const rach = spline([[-0.9, -1.4, 0], [-0.7, -0.3, 0.1], [-0.2, 0.6, 0.2], [0.6, 1.0, 0.25], [1.3, 0.7, 0.2]]);
  sweep(g, rach, (t) => lerp(0.06, 0.02, t), { mark: (t) => m(t * 0.4) });
  const P = 24;
  for (let i = 2; i < P; i++) {
    const t = i / P;
    const c = rach(t);
    const tan = norm(sub(rach(Math.min(1, t + 0.01)), rach(Math.max(0, t - 0.01))));
    const side = norm(cross(tan, [0, 0, 1]));
    const L = 0.72 * Math.sin(Math.PI * Math.min(1, t * 1.05)) * (1 - t * 0.3);
    for (const sgn of [-1, 1]) {
      const dir = norm(add(scale(side, sgn), scale(tan, 0.45)));
      const pin = (u: number) => add(c, add(scale(dir, L * u), [0, 0, 0.3 * L * u * u]));
      sweep(g, pin, () => s * 0.8, { mark: (u) => m(0.3 + 0.6 * t + 0.1 * u) });
      const perp = norm(cross(dir, [0, 0, 1]));
      const Q = Math.max(3, Math.round(L / 0.075));
      for (let q = 1; q <= Q; q++) {
        const u = q / (Q + 1);
        const lw = (0.11 * (1 - u * 0.7) + 0.02) * Math.min(1, L / 0.35);
        const p = pin(u);
        for (const k of [-1, 1]) sweep(g, line(p, add(p, add(scale(perp, k * lw), scale(dir, lw * 0.6)))), (v) => lerp(0.035, 0.018, v), { mark: () => m(0.4 + 0.6 * t) });
      }
    }
  }
  const spiral = (th: number): Vec3 => { const r = 0.32 * Math.exp(-0.22 * th); return [0.55 + r * Math.cos(-th), -0.95 + r * Math.sin(-th), 0.1]; };
  sweep(g, spline([[0.55, -1.45, 0.05], [0.7, -1.2, 0.08], spiral(0)]), () => 0.05, { mark: () => m(0.1) });
  sweep(g, spiral, (th) => 0.05 * Math.exp(-0.08 * th), { t0: 0, t1: 4 * Math.PI, mark: () => m(0.2) });
}

/** Two ginkgo leaves: notched fans with radiating veins. */
function ginkgo(g: Grid) {
  const s = g.size;
  const leaf = (k: number, rot: number, off: Vec3, z0: number) => {
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const R = (a: number) => 1.35 * (1 - 0.2 * Math.exp(-(a * a) / 0.008)) * (1 + 0.025 * Math.sin(a * 34));
    for (let x = -1.4; x <= 1.4; x += s * 0.6 / k)
      for (let y = 0; y <= 1.45; y += s * 0.6 / k) {
        const r = Math.hypot(x, y), a = Math.atan2(x, y);
        if (Math.abs(a) > 1.0 || r > R(a) || r < 0.1) continue;
        const veins = r > 0.7 ? 34 : 17;
        const vein = Math.abs((((a + 1) / 2) * veins) % 1 - 0.5) > 0.38;
        const rim = r > R(a) - 0.05;
        const layers = vein || rim ? 3 : 2;
        const lx = x * k, ly = (y - 0.12) * k;
        const wx = lx * cr - ly * sr + off[0], wy = lx * sr + ly * cr + off[1];
        const wz = off[2] + z0 + 0.22 * x * x * k - 0.08 * y * k;
        for (let l = 0; l < layers; l++) g.set(g.cell(wx), g.cell(wy), g.cell(wz + l * s), m(0.2 + 0.8 * (r / 1.4)));
      }
    const foot: Vec3 = [off[0] + 0.12 * k * sr, off[1] - 0.12 * k * cr, off[2] + z0];
    sweep(g, spline([foot, add(foot, [0.05, -0.5, 0.02]), [0.1, -1.55, 0]]), () => 0.035, { mark: () => m(0.1) });
  };
  leaf(1, 0.28, [-0.25, -0.05, 0], 0);
  leaf(0.7, -0.62, [0.55, -0.35, 0.18], 0);
}

/** Jellyfish: a ribbed bell with scalloped rim, frilled arms and trailing tentacles. */
function jellyfish(g: Grid) {
  const c: Vec3 = [0, 0.45, 0];
  g.box([-1.05, 0.1, -1.05], [1.05, 1.3, 1.05], (p, i, j, k) => {
    const d = sub(p, c);
    const phi = Math.atan2(d[2], d[0]);
    const outer = (d[0] / (0.98 * (1 + 0.025 * Math.cos(16 * phi)))) ** 2 + (d[1] / 0.78) ** 2 + (d[2] / (0.98 * (1 + 0.025 * Math.cos(16 * phi)))) ** 2;
    const inner = (d[0] / 0.84) ** 2 + ((d[1] + 0.12) / 0.66) ** 2 + (d[2] / 0.84) ** 2;
    const rim = -0.12 + 0.05 * Math.cos(8 * phi);
    if (outer > 1 || inner < 1 || d[1] < rim) return;
    g.set(i, j, k, m(0.2 + 0.3 * (1 - d[1])));
  });
  for (let n = 0; n < 16; n++) {
    const a = (n / 16) * TAU, r = 0.86;
    const x0 = Math.cos(a) * r, z0 = Math.sin(a) * r;
    sweep(g, (t) => [x0 * (1 - 0.15 * t) + 0.08 * Math.sin(t * 9 + n), 0.35 - 2.0 * t, z0 * (1 - 0.15 * t) + 0.08 * Math.cos(t * 7 + n)], () => g.size * 0.6, { mark: (t) => m(0.5 + 0.5 * t) });
  }
  for (let n = 0; n < 4; n++) {
    const a = (n / 4) * TAU + 0.4;
    sweep(g, (t) => [Math.cos(a) * (0.12 + 0.1 * t) + 0.06 * Math.sin(t * 6 + n), 0.35 - 1.5 * t, Math.sin(a) * (0.12 + 0.1 * t)], (t) => 0.08 * (1 - 0.5 * t), {
      mark: (t) => m(0.5 + 0.5 * t), profile: (phi, t) => 1 + 0.45 * Math.cos(4 * phi + 22 * t),
    });
  }
}

/** A breaking wave, growing along its length, with foam on the lip. */
function wave(g: Grid) {
  const s = g.size;
  const curl = spline([[-1.8, -0.75, 0], [-0.8, -0.7, 0], [0.05, -0.45, 0], [0.65, 0.1, 0], [0.82, 0.72, 0], [0.45, 1.05, 0], [0.02, 0.92, 0], [-0.05, 0.55, 0], [0.22, 0.42, 0]]);
  const rnd = mulberry32(21);
  for (let z = -1.3; z <= 1.3; z += s) {
    const k = 0.55 + 0.45 * ((z + 1.3) / 2.6);
    for (let t = 0; t <= 1; t += 0.002) {
      const p = curl(t);
      const qx = -0.2 + (p[0] + 0.2) * (t < 0.15 ? 1 : k), qy = -0.75 + (p[1] + 0.75) * (t < 0.15 ? 1 : k);
      const th = lerp(0.16, 0.05, t) * k;
      for (let x = qx - th; x <= qx + th; x += s)
        for (let y = qy - th; y <= qy + th; y += s) if ((x - qx) ** 2 + (y - qy) ** 2 <= th * th) g.set(g.cell(x), g.cell(y), g.cell(z), m(t));
    }
    if (rnd() < 0.35) {
      const t = 0.62 + rnd() * 0.22, p = curl(t);
      const r = 0.05 + rnd() * 0.06;
      blob(g, [-0.2 + (p[0] + 0.2) * k, -0.75 + (p[1] + 0.75) * k + 0.08, z], [r, r, r], m(1));
    }
  }
}

/** Honeycomb: open hexagonal cells of different depths, a few capped. */
function honeycomb(g: Grid) {
  const R = 0.36, wall = 0.055, ap = R * 0.866;
  const rnd = mulberry32(5);
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2) continue;
      const cx = Math.sqrt(3) * R * (q + r / 2), cz = 1.5 * R * r;
      const dist = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      const h = 0.25 + rnd() * 0.6 + (2 - dist) * 0.35;
      const capped = rnd() < 0.3;
      g.box([cx - R, -0.6, cz - R], [cx + R, h, cz + R], (p, i, j, k) => {
        const dx = p[0] - cx, dz = p[2] - cz;
        const hex = Math.max(...[Math.PI / 6, Math.PI / 2, (5 * Math.PI) / 6].map((a) => Math.abs(dx * Math.cos(a) + dz * Math.sin(a))));
        if (hex > ap) return;
        const isWall = hex > ap - wall || p[1] < -0.6 + wall || (capped && p[1] > h - wall);
        if (isWall) g.set(i, j, k, m((p[1] + 0.6) / 2));
      });
    }
}

/** Geodesic dome on a ring. */
function geodesic(g: Grid) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts: Vec3[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => norm(v as Vec3));
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let round = 0; round < 2; round++) {
    const cache = new Map<string, number>();
    const mid = (a: number, b: number) => {
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!cache.has(key)) { verts.push(norm(scale(add(verts[a], verts[b]), 0.5))); cache.set(key, verts.length - 1); }
      return cache.get(key)!;
    };
    faces = faces.flatMap(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
  }
  const R = 1.55;
  // Tilt so a vertex sits at the apex.
  verts = verts.map(([x, y, z]) => { const a = Math.atan2(1, t); return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z] as Vec3; }).map((v) => scale(v, R));
  const floor = -0.25;
  const edges = new Set<string>();
  for (const [a, b, c] of faces) for (const [p, q] of [[a, b], [b, c], [c, a]]) edges.add(p < q ? `${p}-${q}` : `${q}-${p}`);
  for (const e of edges) {
    const [a, b] = e.split("-").map(Number);
    if (verts[a][1] < floor || verts[b][1] < floor) continue;
    sweep(g, line(verts[a], verts[b]), () => 0.04, { mark: () => m(1 - (verts[a][1] - floor) / (R - floor)) });
  }
  verts.forEach((v) => v[1] >= floor && blob(g, v, [0.075, 0.075, 0.075], m(1 - (v[1] - floor) / (R - floor))));
  const rr = Math.sqrt(R * R - floor * floor);
  sweep(g, (u) => [rr * Math.cos(u), floor - 0.04, rr * Math.sin(u)], () => 0.08, { t0: 0, t1: TAU, mark: () => m(0) });
}

/** A stone arch of separate voussoirs on two block piers. */
function arch(g: Grid) {
  const s = g.size;
  const cy = -0.1, N = 11, r0 = 0.82, r1 = 1.3, depth = 0.34;
  g.box([-1.5, cy, -depth - 0.1], [1.5, 1.6, depth + 0.1], (p, i, j, k) => {
    const dx = p[0], dy = p[1] - cy;
    const a = Math.atan2(dy, dx);
    if (a < 0 || a > Math.PI) return;
    const r = Math.hypot(dx, dy);
    const idx = Math.min(N - 1, Math.floor((a / Math.PI) * N));
    const frac = (a / Math.PI) * N - idx;
    const key = idx === (N - 1) / 2;
    const outer = key ? r1 + 0.12 : r1;
    if (r < r0 || r > outer || frac < 0.05 || frac > 0.95) return;
    if (Math.abs(p[2]) > (key ? depth + 0.06 : depth)) return;
    g.set(i, j, k, m(0.4 + 0.6 * (1 - Math.abs(a - Math.PI / 2) / (Math.PI / 2))));
  });
  for (const side of [-1, 1])
    for (let y = -1.45; y <= cy; y += s) {
      const course = Math.floor((y + 1.45) / 0.34);
      if ((y + 1.45) % 0.34 < s * 0.9 && course > 0) continue; // mortar line
      for (let x = r0; x <= r1; x += s) for (let z = -depth; z <= depth; z += s) g.set(g.cell(side * x), g.cell(y), g.cell(z), m(0.4 * ((y + 1.45) / 1.35)));
    }
  blob(g, [0, -1.55, 0], [1.75, 0.1, 0.62], m(0), { p: 6 });
}

/** A terraced mountain: stepped slopes up to a smooth peak. */
function mountain(g: Grid) {
  const s = g.size;
  for (let x = -1.8; x <= 1.8; x += s)
    for (let z = -1.8; z <= 1.8; z += s) {
      const a = Math.atan2(z, x), r = Math.hypot(x, z);
      if (r > 1.75 * (1 + 0.06 * Math.sin(5 * a) + 0.04 * Math.sin(9 * a + 1))) continue;
      const h = 1.85 * Math.exp(-((x - 0.15) ** 2 + (z + 0.1) ** 2) / 0.55) + 0.6 * Math.exp(-((x + 0.8) ** 2 + (z - 0.4) ** 2) / 0.25) + 0.06 * Math.sin(x * 4) * Math.cos(z * 3.5);
      const top = h > 1.45 ? h : Math.floor(h / 0.11) * 0.11;
      for (let y = -0.35; y <= top - 0.35; y += s) g.set(g.cell(x), g.cell(y), g.cell(z), m(Math.max(0, y + 0.35) / 1.9));
    }
}

/** A spiral staircase around a column, with a handrail. */
function stair(g: Grid) {
  sweep(g, (t) => [0, lerp(-1.6, 1.6, t), 0], () => 0.13, { mark: (t) => m(t * 0.3) });
  const N = 20, turn = (1.6 * TAU) / N;
  for (let i = 0; i < N; i++) {
    const th = i * turn, y0 = -1.5 + i * 0.15;
    g.box([-1.0, y0, -1.0], [1.0, y0 + 0.07, 1.0], (p, ii, jj, kk) => {
      const r = Math.hypot(p[0], p[2]);
      if (r < 0.1 || r > 1.0) return;
      let d = Math.atan2(p[2], p[0]) - th;
      d = ((d % TAU) + TAU) % TAU;
      if (d > turn * 0.9) return;
      g.set(ii, jj, kk, m(0.3 + 0.6 * (i / N)));
    });
    const a = th + turn * 0.45;
    sweep(g, line([Math.cos(a) * 0.95, y0 + 0.07, Math.sin(a) * 0.95], [Math.cos(a) * 0.95, y0 + 0.6, Math.sin(a) * 0.95]), () => 0.02, { mark: () => m(0.9) });
  }
  sweep(g, (u) => { const th = u * N * turn; return [Math.cos(th + turn * 0.45) * 0.95, -1.5 + u * N * 0.15 + 0.6, Math.sin(th + turn * 0.45) * 0.95]; }, () => 0.04, { t0: 0, t1: (N - 1) / N, mark: () => m(1) });
}

/** Two acorns with textured caps. */
function acorn(g: Grid) {
  const rnd = mulberry32(17);
  const one = (base: Vec3, tilt: number, k: number) => {
    const dir: Vec3 = [-Math.sin(tilt), Math.cos(tilt), 0];
    const L = 1.25 * k;
    const at = (t: number) => add(base, scale(dir, L * t));
    sweep(g, at, (t) => 0.46 * k * Math.pow(Math.sin(Math.PI * (0.06 + 0.6 * t)), 0.55), { t0: 0, t1: 1, mark: (t) => m(0.5 * t) });
    blob(g, at(0), [0.05 * k, 0.05 * k, 0.05 * k], m(0));
    const capC = at(0.88);
    blob(g, capC, [0.52 * k, 0.3 * k, 0.52 * k], m(0.6), { rotZ: tilt, p: 2.3 });
    for (let n = 0; n < 70; n++) {
      const th = Math.acos(1 - rnd() * 0.95), ph = rnd() * TAU;
      const local: Vec3 = [0.52 * k * Math.sin(th) * Math.cos(ph), 0.3 * k * Math.cos(th), 0.52 * k * Math.sin(th) * Math.sin(ph)];
      const w: Vec3 = [local[0] * Math.cos(tilt) - local[1] * Math.sin(tilt), local[0] * Math.sin(tilt) + local[1] * Math.cos(tilt), local[2]];
      blob(g, add(capC, w), [0.06 * k, 0.045 * k, 0.06 * k], m(0.8));
    }
    sweep(g, (t) => add(capC, add(scale(dir, (0.25 + 0.3 * t) * k), [0.06 * t * k, 0, 0])), () => 0.05 * k, { mark: () => m(1) });
  };
  one([-0.35, -1.2, 0], 0.3, 1.15);
  one([0.75, -1.1, 0.25], -0.45, 0.85);
}

/** A conifer: jagged stacked tiers on a short trunk. */
function conifer(g: Grid) {
  sweep(g, (t) => [0, lerp(-1.7, -0.9, t), 0], () => 0.13, { mark: () => m(0) });
  // Each tier is a cone with a drooping, jagged skirt, built cell by cell so tiers stay distinct.
  for (let k = 0; k < 5; k++) {
    const y0 = -1.15 + k * 0.48, h = 0.78, r0 = 1.05 * (1 - k * 0.17);
    g.box([-r0 * 1.2, y0 - 0.2, -r0 * 1.2], [r0 * 1.2, y0 + h, r0 * 1.2], (p, i, j, kk) => {
      const r = Math.hypot(p[0], p[2]);
      const phi = Math.atan2(p[2], p[0]);
      const jag = 1 + 0.12 * Math.cos(13 * phi + k * 1.3);
      const R = r0 * jag;
      if (r > R) return;
      const bottom = y0 - 0.16 * (r / R) ** 2; // the skirt droops toward its edge
      const top = y0 + h * Math.pow(1 - r / R, 1.3);
      if (p[1] < bottom || p[1] > Math.max(top, bottom + g.size * 2)) return;
      g.set(i, j, kk, m(0.1 + 0.18 * k + 0.1 * (r / R)));
    });
  }
  blob(g, [0, 1.45, 0], [0.07, 0.12, 0.07], m(1));
}

/** Hot-air balloon: a gored envelope, ropes and a basket. */
function balloon(g: Grid) {
  const env = (t: number) => {
    const u = (t - 0.62) / 0.62;
    return 1.0 * Math.sqrt(Math.max(0, 1 - u * u)) * (t < 0.62 ? 0.45 + 0.55 * (t / 0.62) : 1);
  };
  sweep(g, (t) => [0, lerp(-0.25, 1.65, t), 0], (t) => env(t), { mark: (t) => m(0.3 + 0.7 * t), profile: (phi) => 1 + 0.04 * Math.abs(Math.cos(6 * phi)) });
  blob(g, [0, -0.28, 0], [0.3, 0.06, 0.3], m(0.3), { carve: true });
  blob(g, [0, -1.3, 0], [0.24, 0.17, 0.24], m(0), { p: 6 });
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) sweep(g, line([x * 0.2, -1.15, z * 0.2], [x * 0.3, -0.2, z * 0.3]), () => 0.02, { mark: () => m(0.2) });
}

/** A magnifying glass over three small cubes: looking for problems (research page). */
function lens(g: Grid) {
  const b = 0.5; // the glass turns a little toward the viewer
  const e1: Vec3 = [Math.cos(b), 0, -Math.sin(b)];
  const e2: Vec3 = [0, 1, 0];
  const n: Vec3 = [Math.sin(b), 0, Math.cos(b)];
  const c: Vec3 = [-0.15, 0.5, 0];
  const R = 0.95;
  const inPlane = (th: number, r: number, out = 0): Vec3 => add(c, add(add(scale(e1, r * Math.cos(th)), scale(e2, r * Math.sin(th))), scale(n, out)));
  // An open rim with a glint on the glass, and a long handle with a collar and grip rings.
  sweep(g, (t) => inPlane(t, R), () => 0.15, { t0: 0, t1: TAU, mark: (t) => m(0.55 + 0.1 * Math.sin(t)) });
  sweep(g, (t) => inPlane(t, 0.66, 0.02), () => 0.055, { t0: 1.9, t1: 2.75, mark: () => m(1) });
  const th = -0.8;
  const start = inPlane(th, R + 0.1), end = inPlane(th, R + 1.55);
  blob(g, inPlane(th, R + 0.2), [0.2, 0.2, 0.2], m(0.5));
  sweep(g, line(start, end), (t) => lerp(0.13, 0.16, t), {
    mark: (t) => m(0.2 + 0.25 * t),
    profile: (_, t) => (t > 0.35 && t < 0.95 ? 1 + 0.12 * Math.max(0, Math.cos(t * 44)) : 1),
  });
  blob(g, end, [0.17, 0.17, 0.17], m(0.4));
  // The cubes it is looking at.
  const cubes: [Vec3, number][] = [
    [[-0.75, -1.35, 0.3], 0.27],
    [[-0.12, -1.42, 0.05], 0.2],
    [[-0.5, -0.85, 0.18], 0.17],
  ];
  for (const [at, r] of cubes) blob(g, at, [r, r, r], m(0.05), { p: 10, rotY: 0.35 });
}

/** A rocket lifting off: ogive body, porthole, three fins and an exhaust plume (launch checklist). */
function rocket(g: Grid) {
  const R = 0.42;
  const r = (t: number) => (t < 0.58 ? R * (t < 0.04 ? 0.9 + 2.5 * t : 1) : R * Math.sqrt(Math.max(0, 1 - ((t - 0.58) / 0.42) ** 2)));
  sweep(g, (t) => [0, lerp(-0.95, 1.6, t), 0], r, { mark: (t) => m(0.3 + 0.6 * t) });
  // Porthole: a rim and the glass, facing the viewer.
  sweep(g, (t) => [0.17 * Math.cos(t), 0.5 + 0.17 * Math.sin(t), R + 0.02], () => 0.05, { t0: 0, t1: TAU, mark: () => m(1) });
  blob(g, [0, 0.5, R - 0.03], [0.12, 0.12, 0.07], m(0.85));
  // Three fins, swept back at the base.
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * TAU) / 3;
    g.box([-1.2, -1.25, -1.2], [1.2, -0.2, 1.2], (p, i, j, kk) => {
      const d = p[0] * Math.cos(a) + p[2] * Math.sin(a); // out from the body
      const w = -p[0] * Math.sin(a) + p[2] * Math.cos(a); // across the fin
      if (Math.abs(w) > 0.05 || d < R * 0.6) return;
      const out = d - R;
      const top = -0.25 - 1.1 * out, bottom = -1.15 + 0.3 * out;
      if (out > 0.5 || p[1] > top || p[1] < bottom) return;
      g.set(i, j, kk, m(0.25 + 0.1 * out));
    });
  }
  // Nozzle and plume.
  sweep(g, (t) => [0, lerp(-0.95, -1.18, t), 0], (t) => lerp(0.2, 0.28, t), { mark: () => m(0.15) });
  const rnd = mulberry32(7);
  blob(g, [0, -1.42, 0], [0.3, 0.2, 0.3], m(0.05));
  for (let k = 0; k < 7; k++) {
    const th = k * GOLDEN * 3, d = 0.18 + 0.22 * rnd();
    const s = 0.1 + 0.1 * rnd();
    blob(g, [d * Math.cos(th), -1.55 - 0.12 * rnd(), d * Math.sin(th)], [s, s * 0.8, s], m(0));
  }
}

/** An old door key: ring bow, collar, shaft and two teeth (custom instructions, testing behind a login). */
function key(g: Grid) {
  sweep(g, (t) => [0.56 * Math.cos(t), 0.95 + 0.56 * Math.sin(t), 0], () => 0.17, { t0: 0, t1: TAU, mark: () => m(0.9) });
  sweep(g, (t) => [0, lerp(0.35, -1.5, t), 0], () => 0.15, { mark: (t) => m(0.75 - 0.5 * t) });
  blob(g, [0, 0.2, 0], [0.27, 0.1, 0.27], m(0.6), { p: 6 });
  blob(g, [0.36, -1.0, 0], [0.26, 0.11, 0.11], m(0.3), { p: 10 });
  blob(g, [0.44, -1.34, 0], [0.34, 0.12, 0.11], m(0.15), { p: 10 });
}

/** A round labyrinth lying toward the viewer: ring walls with gaps and a few spokes (vs Maze). */
function labyrinth(g: Grid) {
  const tilt = 0.95;
  const at = (r: number, a: number, h: number): Vec3 => {
    const x = r * Math.cos(a), y = r * Math.sin(a);
    return [x, y * Math.sin(tilt) + h * Math.cos(tilt), -y * Math.cos(tilt) + h * Math.sin(tilt)];
  };
  const wall = (f: (u: number) => [number, number], order: number) => surface(g, (u, v) => { const [r, a] = f(u); return at(r, a, v * 0.34); }, { layers: 2, mark: () => m(order) });
  const rings: [number, number][] = [[0.4, 1.2], [0.75, 4.4], [1.1, 2.3], [1.45, 5.2]];
  rings.forEach(([r, gap], i) => {
    const open = 0.32 / r;
    wall((u) => [r, gap + open / 2 + u * (TAU - open)], 0.2 + 0.25 * i);
  });
  for (const [r0, r1, a] of [[0.4, 0.75, 0.3], [0.75, 1.1, 3.4], [0.75, 1.1, 5.6], [1.1, 1.45, 1.4], [1.1, 1.45, 4.3]]) wall((u) => [lerp(r0, r1, u), a], 0.5);
  blob(g, at(0, 0, 0.12), [0.13, 0.13, 0.13], m(1));
}

/** Many small bodies turning in one vortex (vs Swarm). */
function flock(g: Grid) {
  const rnd = mulberry32(11);
  const N = 170;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const a = i * GOLDEN;
    const y = lerp(-1.35, 1.35, t);
    const r = (0.3 + 0.95 * Math.pow(t, 0.8)) * (0.72 + 0.4 * rnd());
    const s = 0.065 + 0.045 * rnd();
    blob(g, [r * Math.cos(a), y + 0.16 * (rnd() - 0.5), r * Math.sin(a)], [s * 1.7, s, s], m(t), { rotY: -a - Math.PI / 2 });
  }
}

/** A pair of balance scales (vs Uxia). */
function scales(g: Grid) {
  blob(g, [0, -1.4, 0], [0.62, 0.1, 0.4], m(0), { p: 6 });
  sweep(g, line([0, -1.35, 0], [0, 1.15, 0]), (t) => lerp(0.13, 0.08, t), { mark: (t) => m(0.1 + 0.4 * t) });
  blob(g, [0, 1.2, 0], [0.15, 0.15, 0.15], m(0.6));
  const L: Vec3 = [-1.2, 0.85, 0], R: Vec3 = [1.2, 1.15, 0];
  sweep(g, line(L, R), () => 0.075, { mark: () => m(0.7) });
  for (const e of [L, R]) {
    const pan: Vec3 = [e[0], e[1] - 1.2, 0];
    for (let k = 0; k < 3; k++) {
      const a = Math.PI / 2 + (k * TAU) / 3;
      sweep(g, line(e, add(pan, [0.48 * Math.cos(a), 0, 0.48 * Math.sin(a)])), () => 0.025, { mark: () => m(0.8) });
    }
    surface(g, (u, v) => add(pan, [0.54 * v * Math.cos(u * TAU), -0.24 * (1 - v * v), 0.54 * v * Math.sin(u * TAU)]), { layers: 2, mark: () => m(0.95) });
  }
}

/** A chess pawn: a stand-in for a person (vs Synthetic Users). */
function pawn(g: Grid) {
  blob(g, [0, -1.35, 0], [0.82, 0.17, 0.82], m(0), { p: 5 });
  blob(g, [0, -1.08, 0], [0.64, 0.15, 0.64], m(0.1));
  sweep(g, (t) => [0, lerp(-1.05, 0.42, t), 0], (t) => 0.2 + 0.36 * Math.pow(1 - t, 2.2), { mark: (t) => m(0.15 + 0.5 * t) });
  blob(g, [0, 0.45, 0], [0.45, 0.09, 0.45], m(0.7));
  blob(g, [0, 0.98, 0], [0.5, 0.5, 0.5], m(1));
}

/** An hourglass with sand running through: waiting for sessions (vs UserTesting). */
function hourglass(g: Grid) {
  for (const y of [-1.45, 1.45]) blob(g, [0, y, 0], [0.88, 0.12, 0.88], m(y < 0 ? 0 : 1), { p: 6 });
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * TAU) / 4;
    sweep(g, line([0.76 * Math.cos(a), -1.4, 0.76 * Math.sin(a)], [0.76 * Math.cos(a), 1.4, 0.76 * Math.sin(a)]), () => 0.06, { mark: (t) => m(t) });
  }
  sweep(g, (t) => [0, lerp(-1.35, 1.35, t), 0], (t) => 0.07 + 0.5 * Math.pow(Math.abs(Math.sin(Math.PI * (t - 0.5))), 0.9) * Math.sqrt(Math.max(0.35, 1 - Math.pow(Math.abs(2 * t - 1), 8))), { mark: (t) => m(0.1 + 0.8 * t) });
}

export const ART_BUILDERS = {
  cinquefoil, borromean, mobius, helix, slinky, tower, scallop, succulent, pinecone, mushroom, cactus, coral, fern,
  ginkgo, jellyfish, wave, honeycomb, geodesic, arch, mountain, stair, acorn, conifer, balloon, lens, rocket, key,
  labyrinth, flock, scales, pawn, hourglass,
};
