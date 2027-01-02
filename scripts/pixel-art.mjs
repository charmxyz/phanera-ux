// Draws the site's pixel art into public/pixel. Run: node scripts/pixel-art.mjs [outDir] [name…]
// Rules: one grid per picture, a short fixed ramp per material, light from the upper left, ordered dithering instead of
// gradients, no anti-aliasing. Scenes loop over a few frames, like sprites; a still is saved for reduced motion.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

// sharp comes with Next, so it is loaded from there.
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");

const OUT = process.argv[2] ?? "public/pixel";
const only = process.argv.slice(3);
const FRAMES = 12, DELAY = 170;

/* ---------------------------------------------------------------- palette */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const ramp = (...hex) => hex.map(rgb);
/** Extra steps between the stops, so the dithering stays quiet behind text. */
const fine = (r, k = 4) => r.flatMap((c, i) => (i === r.length - 1 ? [c] : Array.from({ length: k }, (_, j) => c.map((v, n) => Math.round(v + ((r[i + 1][n] - v) * j) / k)))));
const R = {
  night: ramp("#0a0050", "#1b0c7a", "#2f1cae", "#543fed", "#7b74f7"),
  dawn: ramp("#543fed", "#8a7bf5", "#b9a8fb", "#f6b9e6", "#ffdccf", "#fff3e4"),
  day: ramp("#5f93f5", "#80aeff", "#a9c8ff", "#cfe0ff", "#e9efff", "#f7f6f3"),
  lime: ramp("#80aeff", "#a8cdf0", "#cfe6c8", "#e6f29a", "#f4f9cf"),
  ember: ramp("#5a1f4d", "#a52a58", "#fb3455", "#ed693b", "#f9a27a", "#ffd9c0"),
  plum: ramp("#1b0f2e", "#2d1b30", "#4b2b50", "#7a3f6d", "#b5567f"),
  pink: ramp("#8a4fc4", "#c27fdc", "#f6b9e6", "#fbd7ef", "#fff0f8"),
  cloud: ramp("#8fb0f5", "#b9cffc", "#dfe9ff", "#ffffff"),
  cloudPink: ramp("#b98be0", "#e3a9de", "#fbd3ea", "#fff6fb"),
  cloudEmber: ramp("#a52a58", "#ee5f5a", "#f9a27a", "#ffe0c8"),
  rock: ramp("#0a0050", "#24158a", "#4a3bc9", "#8a84f2", "#c9c9ff"),
  rockPlum: ramp("#1b0f2e", "#35203c", "#5d3560", "#94557f", "#d98aa0"),
  rockDay: ramp("#3a4fb8", "#5f7ee0", "#86a8f4", "#b6cdfd", "#e4edff"),
  grass: ramp("#1d3f6e", "#2f7a74", "#6fae4e", "#a9cf3a", "#d2ea47", "#eef79f"),
  sand: ramp("#7a1f52", "#c83a56", "#ed693b", "#f9a27a", "#ffcfae"),
  sun: ramp("#fb3455", "#ed693b", "#ffb07f", "#ffe9cf"),
  moon: ramp("#543fed", "#80aeff", "#cfe0ff", "#ffffff"),
  planet: ramp("#3a1a78", "#a52a78", "#fb3455", "#f58a6a", "#ffd0b8", "#fff3e4"),
  sea: ramp("#0a0050", "#1b0c7a", "#2f1cae", "#543fed", "#80aeff", "#e9efff"),
};
const C = Object.fromEntries(Object.entries({ white: "#ffffff", ink: "#0a0050", indigo: "#543fed", sky: "#80aeff", mist: "#e9efff", lime: "#d2ea47", pink: "#f6b9e6", red: "#fb3455", coral: "#ed693b", plum: "#2d1b30", cream: "#f7f6f3" }).map(([k, v]) => [k, rgb(v)]));

/* ------------------------------------------------------------------ maths */
const { sin, cos, abs, max, min, floor, sqrt, hypot, PI, round, atan2 } = Math;
const TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 58); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y = 0, s = 0) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y = 0, s = 0) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const L = (() => { const v = [-0.55, -0.62, 0.56], m = hypot(...v); return v.map((n) => n / m); })();

/* ----------------------------------------------------------------- canvas */
/** Each stop gets a half-step after it: more tones, so forms turn smoothly and dithering only softens the joins. */
const tones = new WeakMap();
const expand = (r) => { let e = tones.get(r); if (!e) { e = r.length < 3 ? r : r.flatMap((c, i) => (i === r.length - 1 ? [c] : [c, c.map((v, n) => Math.round((v + r[i + 1][n]) / 2))])); tones.set(r, e); } return e; };
/** Drawn in virtual units, `k` per real pixel, starting at `ox`; each pixel samples its own centre, so every size stays on one grid. */
class Cv {
  constructor(W, H, k, ox = 0) { this.W = W; this.H = H; this.k = k; this.ox = ox; this.vw = W * k; this.vh = H * k; this.d = Buffer.alloc(W * H * 4, 255); }
  put(x, y, c) { if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const i = (y * this.W + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; }
  /** A single real pixel at a virtual position. */
  dot(x, y, c, s = 1) { const X = round((x - this.ox) / this.k), Y = round(y / this.k); for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) this.put(X + a, Y + b, c); }
  /** fn(x, y) gives [ramp, value] (dithered along the ramp), [colour, alpha, "veil"] (dithered over what's there) or null. */
  fill(fn, y0 = 0, y1 = this.vh, x0 = -1e4, x1 = 1e4) {
    const X0 = max(0, floor((x0 - this.ox) / this.k)), X1 = min(this.W, (x1 - this.ox) / this.k + 1);
    for (let Y = max(0, floor(y0 / this.k)); Y < min(this.H, y1 / this.k + 1); Y++) for (let X = X0; X < X1; X++) {
      const o = fn((X + 0.5) * this.k + this.ox, (Y + 0.5) * this.k); if (!o) continue;
      const b = BAYER[(Y & 3) * 4 + (X & 3)];
      if (o[2]) { if (o[1] > b) this.put(X, Y, o[0]); continue; }
      const r = expand(o[0]), n = r.length - 1, v = clamp(o[1], 0, 0.9999) * n, i = floor(v), f = clamp((v - i - 0.5) * 1.5 + 0.5); this.put(X, Y, r[min(n, i + (f > b ? 1 : 0))]);
    }
  }
}

/* -------------------------------------------------------------- materials */
const sky = (c, r, h, a = 0, b = 1, warp = 0) => c.fill((x, y) => [r, a + (b - a) * clamp(y / h + (warp ? (fbm(x * 0.012, y * 0.05, 9) - 0.5) * warp + (fbm(x * 0.03 + y * 0.02, y * 0.22, 19) - 0.5) * warp * 0.5 : 0))]);
/** Thin high cloud, drawn out by the wind. */
const wisps = (c, col, y0, y1, a = 0.5, seed = 1) => c.fill((x, y) => { const p = (y - y0) / (y1 - y0), n = fbm(x * 0.018 + y * 0.03, y * 0.16, seed) + (noise(x * 0.12, y * 0.9, seed + 3) - 0.5) * 0.16; return n > 0.56 ? [col, (n - 0.56) * 6 * a * sin(PI * p), "veil"] : null; }, y0, y1);
/** Mist lying between two layers. */
const haze = (c, col, y0, y1, a = 0.6, seed = 1) => c.fill((x, y) => { const p = (y - y0) / (y1 - y0); return [col, a * sin(PI * p) ** 1.4 * (0.55 + 0.9 * (fbm(x * 0.025, y * 0.1, seed) - 0.25)), "veil"]; }, y0, y1);

function stars(c, t, n, h, seed = 1, col = C.white) {
  const N = round(n * 2.2 * (c.vw / 240));
  for (let i = 0; i < N; i++) {
    const x = c.ox + hash(i, seed, 1) * c.vw, y = hash(i, seed, 2) ** 1.25 * h, p = hash(i, seed, 3), tw = sin(TAU * (t + p));
    if (p > 0.95) { c.dot(x, y, col); for (const [q, r, k] of [[-0.3, 1, C.sky], [0.3, 2, C.sky], [0.75, 3, C.indigo]]) if (tw > q) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) c.dot(x + a * c.k, y + b * c.k, k); }
    else if (p > 0.84) c.dot(x, y, tw > -0.5 ? col : C.sky, c.k < 1 ? 2 : 1);
    else c.dot(x, y, p > 0.5 ? (tw > -0.6 ? col : C.sky) : p > 0.25 ? C.sky : C.indigo);
  }
}

function sphere(c, cx, cy, r, rp, { lift = 0, band, edge = 0, rim = 0 } = {}) {
  c.fill((x, y) => { const dx = (x - cx) / r, dy = (y - cy) / r, q = dx * dx + dy * dy; if (q > 1) return null; const z = sqrt(1 - q), l = dx * L[0] + dy * L[1] + z * L[2]; let v = clamp(l) * 0.95 + lift; if (band) v += band(dx, dy, z); if (l > 0.965) v += 0.25; if (edge && q > 0.9) v -= edge; if (rim && q > 0.86 && l < 0.25) v += rim * (q - 0.86) * 7; return [rp, v]; }, cy - r, cy + r, cx - r, cx + r);
}
/** A flat disc of light, brightest at the top. */
const disc = (c, cx, cy, r, rp, a = 1, b = 0) => c.fill((x, y) => (hypot(x - cx, y - cy) > r ? null : [rp, a + (b - a) * clamp((y - cy + r) / (2 * r))]), cy - r, cy + r, cx - r, cx + r);
const halo = (c, cx, cy, r, R2, col, a = 0.5) => c.fill((x, y) => { const d = hypot(x - cx, y - cy); return d < r || d > R2 ? null : [col, a * (1 - (d - r) / (R2 - r)) ** 1.5, "veil"]; }, cy - R2, cy + R2, cx - R2, cx + R2);

/** Cumulus: billows heaped on a flat base. Edges are ragged, tops catch the light, and the underside falls into shade. */
function cloud(c, x0, y0, w, h, rp, seed = 1) {
  const n = max(5, round(w / 9)), P = [], floorless = y0 > c.vh - 26;
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), e = sin(PI * (0.06 + f * 0.88)) ** 0.9, r = h * (0.2 + 0.26 * e * (0.7 + 0.6 * hash(i, seed, 4))); P.push([x0 + (f - 0.5) * w, y0 - r * 0.3, r]);
    for (let k = 0; k < 3; k++) if (e > 0.3 + k * 0.22) P.push([x0 + (f - 0.5) * w * (0.92 - k * 0.16) + (hash(i, seed, 5 + k) - 0.5) * 8, y0 - h * (0.24 + k * 0.2) * (0.6 + 0.6 * e * hash(i, seed, 9 + k)) - r * 0.2, r * (0.92 - k * 0.14)]);
  }
  c.fill((X, Y) => {
    if (Y > y0 + (floorless ? 99 : (noise(X * 0.16, 2, seed) - 0.5) * 2.4)) return null;
    const x = X + (fbm(X * 0.17, Y * 0.17, seed + 3) - 0.5) * 7 + (noise(X * 0.7, Y * 0.7, seed + 4) - 0.5) * 1.6, y = Y + (fbm(X * 0.17 + 30, Y * 0.17, seed + 5) - 0.5) * 7 + (noise(X * 0.7, Y * 0.7, seed + 6) - 0.5) * 1.6;
    let sum = 0, l = 0, inside = floorless && Y > y0 - 2 && abs(X - x0) < w * 0.5;
    for (const [px, py, r] of P) { const dx = (x - px) / r, dy = (y - py) / r, q = dx * dx + dy * dy; if (q >= 1) continue; inside = true; const z = sqrt(1 - q), k = (z * r - (py - y0) * 0.5) ** 4; sum += k; l += k * (dx * L[0] + dy * L[1] * 1.15 + z * L[2]); }
    if (!inside) return null; const up = clamp((y0 - Y) / h);
    return [rp, 0.2 + 0.46 * clamp(sum ? l / sum : 0) + 0.44 * up ** 0.7 + (fbm(X * 0.24, Y * 0.34, seed) - 0.5) * 0.16 - (Y > y0 - h * 0.1 ? 0.1 : 0)];
  }, y0 - h * 1.9, floorless ? c.vh : y0 + 3, x0 - w * 0.5 - h, x0 + w * 0.5 + h);
}

/** One mountain: a lit face, a shaded face, gullies and cracks that follow the slope, and optional snow. */
function peak(c, px, py, sl, sr, rp, { seed = 1, snow = 0, snowRamp = R.cloud, lift = 0, foot = 999, fade = 0 } = {}) {
  c.fill((x, y) => {
    const d = y - py; if (d < 0 || y > foot) return null; const e = (noise(y * 0.22, 3, seed) - 0.5) * min(7, d * 0.3) + (noise(y * 0.8, 5, seed) - 0.5) * min(1.6, d * 0.2);
    if (x < px - d * sl + e || x > px + d * sr + e * 0.8) return null;
    const a = (x - px) / (d + 3), mid = (noise(d * 0.09, 7, seed) - 0.42) * 0.34 + (noise(d * 0.3, 9, seed) - 0.5) * 0.12, spur = noise(a * 5 + 30, d * 0.02, seed + 11), lit = a < mid ? spur > 0.24 : spur > 0.74;
    const gully = noise(a * 9 + 40, d * 0.03, seed + 5) - 0.5, rib = noise(a * (16 + floor(d / 14) * 5) + 60, d * 0.05, seed + 6) - 0.5, grit = noise(x * 0.55, y * 0.55, seed + 7) - 0.5, crack = abs(noise(a * 13 + 90, d * 0.05, seed + 9) - 0.5) < 0.02 ? 0.14 : 0;
    const v = (lit ? 0.74 : 0.27) + gully * 0.46 + rib * 0.34 + grit * 0.16 + lift - d * fade - crack + (lit && a < mid && a > mid - 1.6 / (d + 3) ? 0.16 : 0);
    if (snow) { const line = snow * (0.5 + 0.8 * noise(a * 8 + 20, d * 0.05, seed + 8) + 0.5 * noise(a * 27 + 50, d * 0.14, seed + 4)); if (d < line) return [snowRamp, (lit ? 0.96 : 0.4) + rib * (lit ? 0.3 : 0.5) + gully * 0.25 - (line - d < 1.2 ? 0.25 : 0)]; if (d < line * 1.5 && rib > 0.2) return [snowRamp, lit ? 0.85 : 0.35]; }
    return [rp, v];
  }, py, foot);
}

/** Rolling ground: bright along the crest, darker as it falls away, with fine texture that grows towards you. */
function hill(c, crest, rp, { depth = 60, top = 0.9, tex = 0.12, seed = 1, to = 999, light = 0.9 } = {}) {
  c.fill((x, y) => { const h = crest(x); if (y < h || y > to) return null; const s = crest(x + 3) - crest(x - 3), d = y - h, near = clamp(d / 50 + 0.3); return [rp, top - clamp(d / depth) * top * 0.92 - clamp(s * 0.05 * light, -0.18, 0.3) + (fbm(x * 0.09, y * 0.3, seed) - 0.5) * tex * 2 + (noise(x * 0.5, y * 1.3, seed + 3) - 0.5) * tex * 1.5 * near + (d < 1.2 ? 0.1 : 0)]; });
}

function pines(c, list, rp) {
  for (const [x0, y0, h] of list) { const sd = round(x0 * 3), T = h > 20 ? 7 : 5; c.fill((x, y) => { const d = y - (y0 - h); if (d < 0 || y > y0) return null; const tier = (h * 0.92) / T, u = (d % tier) / tier, w = (d / h) * h * 0.25 + u * h * 0.085 + (noise(y * 1.4, x < x0 ? 1 : 2, sd) - 0.5) * h * 0.07, dx = x - x0; if (d > h * 0.92) return abs(dx) < max(c.k * 0.6, h * 0.03) ? [rp, 0.1] : null; if (abs(dx) > max(w, c.k * 0.5)) return null; return [rp, (dx < 0 ? 0.68 : 0.36) - u * 0.34 - (dx / (w + 0.1)) * 0.12 + (noise(x * 0.9, y * 1.1, sd) - 0.5) * 0.35]; }, y0 - h, y0, x0 - h * 0.45, x0 + h * 0.45); }
}

/** Water that mirrors a light source as broken horizontal strokes. */
function water(c, t, y0, rp, { a = 0.55, b = 0.05, sunX = 0, glint = C.white, spread = 0.22, w0 = 8, power = 1, seed = 3 } = {}) {
  c.fill((x, y) => {
    if (y < y0) return null; const d = y - y0, p = d / 72, row = floor(38 * sqrt(p)), P = (row / 38) ** 2, ph = hash(row, seed, 1), drift = 7 * sin(TAU * (t + ph));
    const wave = noise((x + drift) / (6 + P * 11), row * 1.7, seed) * 0.72 + noise((x - drift * 0.6) / (2.2 + P * 4), row * 2.3, seed + 2) * 0.28;
    if (sunX) { const half = w0 + d * spread, off = abs(x - sunX - 2 * sin(TAU * (t + ph))) / half; if (off < 1.25 && wave > 0.34 + off * 0.36 - 0.08 * power) return [glint, off < 0.5 ? 1 : 0.95 - off * 0.45, "veil"]; }
    return [rp, a + (b - a) * clamp(p) + (wave > 0.64 ? 0.15 : wave < 0.3 ? -0.09 : 0) + (wave > 0.74 ? 0.12 : 0)];
  }, y0);
}
/** Gulls, far off. */
const birds = (c, t, list, col) => { for (const [x, y, s] of list) { const f = sin(TAU * (t * 2 + x * 0.1)) * 0.5; for (let i = -s; i <= s; i += c.k * 0.5) c.dot(x + i, y - abs(sin((i / s) * PI)) * s * (0.5 + f * 0.5) + abs(i) * 0.15, col); } };

/* ----------------------------------------------------------------- scenes */
const SCENES = {
  // A lighthouse: sees the rocks before you hit them.
  "quality-assurance": (c, t) => {
    sky(c, R.night, 150, 0, 0.98, 0.25); stars(c, t, 90, 100, 4); disc(c, 196, 34, 13, R.moon, 1, 0.55); halo(c, 196, 34, 13, 32, R.night[3], 0.55);
    wisps(c, R.night[4], 56, 108, 0.35, 4); cloud(c, 214, 92, 76, 20, R.rock, 3); cloud(c, 92, 110, 64, 15, R.rock, 8); cloud(c, 296, 74, 60, 15, R.rock, 12); cloud(c, 20, 88, 50, 11, R.rock, 5); haze(c, R.night[4], 104, 136, 0.5, 2);
    const lx = 138, ly = 47.5, th = PI + 0.12 * sin(TAU * t);
    for (const [q, far] of [[th, 190], [th + PI, 230]]) c.fill((x, y) => { const d = hypot(x - lx, y - ly); if (d > far || d < 5) return null; let a = atan2(y - ly, x - lx) - q; a = abs(atan2(sin(a), cos(a))); return a < 0.15 ? [a < 0.07 ? C.lime : rgb("#eef79f"), (a < 0.07 ? 0.95 : 0.6) * (1 - d / far), "veil"] : null; });
    water(c, t, 128, R.sea, { a: 0.62, b: 0.08, sunX: 196, w0: 9, spread: 0.18, glint: rgb("#cfe0ff") });
    for (const [x, y, l, r, sd] of [[112, 124, 1.5, 1.2, 4], [172, 126, 1.2, 1.5, 9], [140, 112, 1.9, 1.9, 2]]) c.fill((X, Y) => { const d = Y - y, e = (noise(Y * 0.3, 2, sd) - 0.5) * 5; if (d < 0 || Y > 149 + 5 * noise(X * 0.16, 2, 2) || X < x - 11 - d * l + e || X > x + 9 + d * r + e) return null; const f = floor((X - x) / 11 + noise(Y * 0.12, 3, sd) * 2), g = floor(d / 9 + noise(X * 0.1, 5, sd) * 1.5); return [R.rock, (X < x + 2 ? 0.66 : 0.3) + (hash(f, g, sd) - 0.5) * 0.45 - d * 0.006]; });
    // foam round the rock
    c.fill((x, y) => { const e = abs(x - 142) / 58, yy = 147 + 4 * noise(x * 0.16, 2, 2) + 0.6 * sin(x * 0.3 + TAU * t); return e < 1 && abs(y - yy - 2 * noise(x * 0.5, 1, 4)) < 1.1 && noise(x * 0.35 + 2 * sin(TAU * t), 3, 8) > 0.42 ? [rgb("#a9c8ff"), 0.8, "veil"] : null; }, 140, 158);
    c.fill((x, y) => { if (y < 56 || y > 122) return null; const w = 7 + (y - 56) * 0.095, dx = (x - lx) / w; if (abs(dx) > 1) return null; const red = floor((y - 56) / 13) % 2 === 1, line = (y - 56) % 13 < 0.5 ? 0.25 : 0, brick = (y * 2) % 5 < 0.5 || (floor((y * 2) / 5) % 2 ? x + 2.5 : x) % 5 < 0.5 ? 0.07 : 0; return [red ? R.ember.slice(1, 5) : R.cloud, 1.0 - (dx + 1) * 0.45 - line - brick]; });
    c.fill((x, y) => { const dx = abs(x - lx); if (y >= 53 && y < 56 && dx < 10.5) return [[C.ink], 0]; if (y >= 42 && y < 53 && dx < 6) return dx > 4.6 ? [[C.ink], 0] : [[rgb("#eef79f"), C.white], 0.6 + 0.4 * sin(TAU * t)]; if (y >= 35 && y < 42 && dx < (y - 34) * 1.1) return [R.ember.slice(1, 4), x < lx ? 0.95 : 0.3]; return null; });
    c.fill((x, y) => { const dx = abs(x - lx); if (y > 49.5 && y < 53 && dx < 10.5 && (y < 50.2 || (x - lx + 40) % 2.5 < 0.55)) return [[rgb("#8a84f2")], 0]; if (y > 114 && y < 122 && dx < 2.4) return [[C.ink], 0]; if (y < 35 && y > 30 && dx < 0.4) return [[C.coral], 0]; return null; }, 30, 122, lx - 12, lx + 12);
    // a ship on the horizon
    c.fill((x, y) => { const u = x - 46, v = 129 - y; if (v > 0 && v < 2.5 && u > -7 + (2.5 - v) && u < 7) return [[C.ink], 0]; if (v >= 2.5 && v < 5 && u > -2 && u < 4) return [[v > 3.4 && v < 4.2 && (u + 9) % 2 < 0.9 ? C.lime : R.night[1]], 0]; return null; }, 120, 131);
    c.fill((x, y) => (abs(x - lx) < 1.6 && ((y > 76 && y < 82) || (y > 100 && y < 106)) ? [[C.ink], 0] : null));
  },
  // A ringed planet: worth studying from every side.
  "ux-research": (c, t) => {
    sky(c, R.pink, 210, 0.02, 1.0, 0.55); wisps(c, C.white, 20, 150, 0.5, 6); stars(c, t, 60, 130, 7);
    const cx = 142, cy = 82, r = 47, a = -0.34, ring = (front) => c.fill((x, y) => { const X = (x - cx) * cos(a) + (y - cy) * sin(a), Y = (-(x - cx) * sin(a) + (y - cy) * cos(a)) / 0.25, d = hypot(X, Y); if (d < 60 || d > 91 || (Y > 0) !== front || (d > 74 && d < 77)) return null; if (!front && hypot(x - cx, y - cy) < r) return null; const sh = !front && X > 8 && X < 60; return [d < 74 ? R.night.slice(1) : ramp("#8a7bf5", "#b9a8fb", "#e9efff", "#ffffff"), (sh ? 0.05 : 0.6) + 0.26 * sin(d * 0.9) + 0.2 * sin(d * 2.9) + (noise(d * 2.2, 1, 4) - 0.5) * 0.3 - X * 0.003]; });
    ring(false); sphere(c, cx, cy, r, R.planet, { rim: 0.35, band: (x, y) => { const q = y + x * 0.34 + (fbm(x * 3, y * 7, 5) - 0.5) * 0.12, s = hypot((x - 0.18) * 1.1, (q - 0.3) * 2.6); return (noise(q * 9, x * 0.7, 3) - 0.5) * 0.36 + (noise(q * 26, x * 1.6, 4) - 0.5) * 0.24 + (s < 0.3 ? (s < 0.2 ? 0.16 : -0.16) : 0); } }); ring(true);
    const q = TAU * t; const pits = (n) => (x, y) => { let v = 0; for (let i = 0; i < 9; i++) { const d = hypot(x - hash(i, n, 1) * 1.6 + 0.8, y - hash(i, n, 2) * 1.6 + 0.8) / (0.1 + 0.16 * hash(i, n, 3)); if (d < 1) v = d > 0.75 ? 0.16 : -0.2; } return v; }; sphere(c, 214 + 2 * sin(q), 38, 9, R.moon, { lift: 0.05, rim: 0.3, band: pits(3) }); sphere(c, 72, 128 + 2 * cos(q), 13, R.grass, { lift: 0.05, rim: 0.3, band: (x, y) => (fbm(x * 3.4 + 4, y * 3.4, 2) - 0.5) * 0.9 }); sphere(c, 282, 96, 5, R.ember, { lift: 0.1, rim: 0.3 });
    cloud(c, 40, 196, 130, 34, R.cloudPink, 5); cloud(c, 196, 200, 150, 42, R.cloudPink, 9); cloud(c, 292, 196, 130, 40, R.cloudPink, 14); cloud(c, 120, 206, 110, 30, R.cloudPink, 2);
  },
  // A clear path through the dunes.
  "conversion-optimisation": (c, t) => {
    sky(c, R.ember.slice(1), 128, 0.14, 1, 0.16); disc(c, 150, 76, 31, ramp("#ffb07f", "#ffe9cf", "#fffaf0"), 1, 0.1); halo(c, 150, 76, 31, 64, rgb("#ffe0c8"), 0.55);
    cloud(c, 62, 54, 74, 16, R.cloudEmber, 4); wisps(c, rgb("#ffd9c0"), 26, 92, 0.5, 3); cloud(c, 218, 42, 60, 14, R.cloudEmber, 6); cloud(c, 296, 60, 64, 14, R.cloudEmber, 9); birds(c, t, [[104, 44, 3], [114, 49, 2.4], [96, 52, 2]], R.ember[0]); const mist = ramp("#f58a5c", "#f9a27a", "#ffc4a0", "#ffe0c8"); peak(c, 92, 90, 1.9, 1.7, mist, { seed: 31, foot: 116 }); peak(c, 196, 88, 1.8, 1.9, mist, { seed: 37, foot: 116 });
    peak(c, 40, 78, 1.5, 1.3, R.sand, { seed: 3, lift: 0.1, foot: 130 }); peak(c, 226, 74, 1.3, 1.5, R.sand, { seed: 9, lift: 0.08, foot: 130 }); peak(c, 300, 66, 1.4, 1.4, R.sand, { seed: 19, lift: 0.06, foot: 130 }); haze(c, rgb("#ffe0c8"), 86, 112, 0.75, 4);
    const g1 = (x) => 106 + 4 * sin(x * 0.045 + 1), g2 = (x) => 122 + 9 * sin(x * 0.026 + 3.6), g3 = (x) => 152 + 9 * sin(x * 0.022 + 0.4);
    hill(c, g1, R.sand, { depth: 60, top: 0.98, tex: 0.08 }); hill(c, g2, R.sand, { depth: 74, top: 0.86, tex: 0.1, seed: 5, light: 1.6 }); hill(c, g3, R.sand, { depth: 66, top: 0.62, tex: 0.12, seed: 8 });
    const isRiver = (x, y) => { const p = (y - 105) / 87; return p > 0 && abs(x - (150 - 38 * sin(p * 5.2) * (0.35 + p * 0.9) - 12 * p)) < 3 + p * p * 30 + p * 4; };
    c.fill((x, y) => { if (y < 105) return null; const p = (y - 105) / 87, m = 150 - 38 * sin(p * 5.2) * (0.35 + p * 0.9) - 12 * p, w = 1.3 + p * p * 30 + p * 4, dx = (x - m) / w; if (abs(dx) > 1) return null; const flow = noise(x * 0.12 / (0.4 + p), y * 0.5 - t * 0, 4); return [ramp("#543fed", "#80aeff", "#cfe0ff", "#ffffff"), 0.34 + 0.55 * (1 - p) + (flow > 0.62 + 0.12 * sin(TAU * (t + hash(floor(y), 2))) ? 0.35 : 0) - (dx > 0.78 ? 0.25 : 0)]; });
    // wind ripples
    c.fill((x, y) => { const d = y - g3(x); if (d < 3) return null; const r = sin((y * 1.5 + 7 * sin(x * 0.03) + 3 * noise(x * 0.08, y * 0.05, 3)) * (1.5 - d * 0.012)); return r > 0.93 && noise(x * 0.06, y * 0.2, 5) > 0.45 && !isRiver(x, y) ? [[R.sand[3]], 0] : null; }, 140);
    for (let i = 0; i < 40; i++) { const x = hash(i, 4) * 320, y = 136 + hash(i, 5) * 58, r = 0.7 + hash(i, 6) * 2 * ((y - 120) / 70); if (!isRiver(x, y)) c.fill((X, Y) => { const u = (X - x) / r / 1.4, v = (Y - y) / r; return u * u + v * v < 1 ? [ramp("#5a1f4d", "#a52a58", "#ed693b", "#ffb07f"), 0.5 - (u + v) * 0.45] : null; }, y - r, y + r, x - r * 2, x + r * 2); }
    for (const [x, y, h] of [[206, 166, 30], [222, 172, 20], [44, 160, 22], [280, 158, 26], [84, 142, 9], [188, 138, 8], [250, 142, 11]]) { const q = h / 30; c.fill((X, Y) => { const u = (X - x) / q, v = (y - Y) / q, on = (abs(u) < 3 && v > 0 && v < 30 - u * u * 0.25) || (u > -10 && u < -6 && v > 12 && v < 23) || (u >= -10 && u < 0 && v > 12 && v < 16) || (u > 6 && u < 10 && v > 16 && v < 27) || (u > 0 && u <= 10 && v > 16 && v < 20); if (on) return [ramp("#2d1b30", "#5a1f4d", "#a52a58", "#ed693b"), (abs(u) < 3 ? 0.55 - u * 0.16 : 0.5) + (floor((u + 30) / 1.3) % 2 ? 0.1 : -0.08) + (hash(round(X * 2), round(Y * 2), 3) > 0.93 ? 0.5 : 0)]; return v < 0 && v > -1.6 && u > -2 && u < 16 ? [R.sand[0], 0.7 - u * 0.03, "veil"] : null; }, y - h, y + 3, x - 12 * q, x + 17 * q); }
  },
  // Floating islands: a world you can still change.
  "prototype-testing": (c, t) => {
    sky(c, R.day, 190, 0.05, 1, 0.3); cloud(c, 212, 46, 86, 24, R.cloud, 3); wisps(c, C.white, 10, 110, 0.6, 3); cloud(c, 54, 66, 72, 20, R.cloud, 6); cloud(c, 300, 30, 60, 15, R.cloud, 19); cloud(c, 262, 140, 70, 14, R.cloud, 22); birds(c, t, [[92, 40, 3], [101, 45, 2.3], [84, 48, 2]], R.rockDay[0]);
    const island = (x0, y0, w, h, seed, bob) => { const yy = y0 + 1.6 * sin(TAU * (t + bob)); c.fill((x, y) => { const u = (x - x0) / w; if (abs(u) > 1) return null; const d = y - yy, lip = 5 * sqrt(1 - u * u), bot = h * (1 - abs(u)) ** 0.75 * (0.72 + 0.5 * noise(x * 0.16, 1, seed)) + 3; if (d < -lip || d > bot) return null; if (d < lip * 0.9 + 2.5 * noise(x * 0.35, 4, seed)) return [R.grass, 0.92 - (u + 1) * 0.16 - (d + lip) * 0.035 + (noise(x * 0.5, y * 0.7, seed) - 0.5) * 0.25 + (noise(x * 1.6, y * 0.9, seed + 1) - 0.5) * 0.3 - (d > lip * 0.5 ? 0.2 : 0)]; return [ramp("#3a1a78", "#6a3aa8", "#b9749f", "#f0a88c", "#ffd9c0"), 0.9 - (u + 1) * 0.3 - (d / bot) * 0.3 + (noise(x * 0.2, y * 0.13, seed + 2) - 0.5) * 0.4 + (noise(x * 0.5 + y * 0.12, y * 0.16, seed + 4) - 0.5) * 0.34 + (sin(d * 0.8 + 9 * noise(x * 0.07, y * 0.05, seed)) > 0.93 ? -0.13 : 0)]; }, yy - 8, yy + h * 1.4); return yy; };
    island(210, 84, 24, 26, 5, 0.3); island(70, 112, 22, 24, 8, 0.6);
    island(272, 112, 26, 30, 11, 0.8); island(104, 62, 9, 10, 13, 0.2); island(250, 40, 11, 12, 15, 0.5);
    const y = island(144, 104, 54, 60, 2, 0);
    // vines
    for (const [x, l] of [[104, 16], [112, 9], [122, 20], [176, 12], [184, 17], [192, 8]]) for (let i = 0; i < l; i += c.k) c.dot(x + sin(i * 0.5 + TAU * t) * 0.8, y + 4 + i, R.grass[floor(i) % 3 ? 2 : 3]);
    c.fill((x, Y) => { const w = 5.5 + (Y - y) * 0.03; if (Y < y + 1 || abs(x - 166) > w) return null; const fade = (Y - y) / 88; if (fade > 1) return null; return [Math.sin((Y - y) * 0.55 - TAU * t * 2 + floor(x) * 1.9) > 0.35 ? C.white : C.sky, 1.15 - fade, "veil"]; }, y, y + 90);
    pines(c, [[112, y + 1, 30], [126, y - 1, 42], [140, y + 2, 27], [204, 83 + 1.6 * sin(TAU * (t + 0.3)), 20], [64, 111 + 1.6 * sin(TAU * (t + 0.6)), 18]], R.grass.slice(0, 4));
    pines(c, [[272, 111 + 1.6 * sin(TAU * (t + 0.8)), 24], [262, 112 + 1.6 * sin(TAU * (t + 0.8)), 15], [153, y + 2, 16]], R.grass.slice(0, 4)); for (const [x, r] of [[179, 3], [184, 2.2], [102, 2.4], [159, 2.6]]) sphere(c, x, y - 1.5, r, R.grass.slice(0, 5), { lift: 0.1, band: (u, v) => (noise(u * 5, v * 5, 3) - 0.5) * 0.6 }); for (let i = 0; i < 22; i++) { const x = 100 + hash(i, 3) * 86; if (abs(x - 166) > 9) c.dot(x, y - 2 + hash(i, 4) * 5, [C.pink, C.white, C.red][i % 3], c.k < 1 ? 2 : 1); }
    // a cabin with its door open
    c.fill((x, Y) => { const u = x - 187, v = y - 1 - Y; if (v < 0) return null; if (v < 8 && abs(u) < 6) return abs(u + 1) < 1.5 && v < 5 ? [[C.ink], 0] : abs(u - 3.4) < 1.2 && v > 3 && v < 5.6 ? [[rgb("#fff3e4")], 0] : [R.sand, u < 2 ? 0.95 - (v % 2 < 0.5 ? 0.18 : 0) : 0.6]; if (v >= 8 && v < 14 && abs(u) < 8 - (v - 8) * 1.25) return [R.planet, 0.62 - u * 0.05 - (v % 1.6 < 0.5 ? 0.16 : 0)]; return null; }, y - 18, y); cloud(c, 60, 194, 130, 30, R.cloud, 9); cloud(c, 190, 200, 140, 36, R.cloud, 12); cloud(c, 296, 202, 130, 32, R.cloud, 21);
  },
  // Star trails: many signals, one fixed point.
  "ai-assistant-readiness": (c, t) => {
    sky(c, R.night, 190, 0.02, 0.95, 0.2); const px = 146, py = 70;
    c.fill((x, y) => { const d = hypot(x - px, y - py), i = floor(d / 2.5); if (i < 1 || d / 2.5 - i > 0.34) return null; const th = (atan2(y - py, x - px) / TAU + 1) % 1; for (let k = 0; k < 4; k++) { const s = hash(i, k, 3), len = 0.05 + 0.13 * hash(i, k, 4) + 0.02 * sin(TAU * (t + s)), q = (th - s + 1) % 1; if (q < len) { const col = [C.white, C.sky, C.pink, C.lime, C.sky][floor(hash(i, k, 5) * 5)]; return [col, 0.3 + 0.9 * (q / len), "veil"]; } } return null; }, 0, 160);
    stars(c, t, 30, 130, 21); c.dot(px, py, C.white, 2); halo(c, px, py, 1, 9, C.white, 0.5);
    peak(c, 60, 122, 1.6, 1.5, R.rock, { seed: 4, lift: -0.18 }); peak(c, 208, 112, 1.5, 1.4, R.rock, { seed: 6, lift: -0.14 }); peak(c, 292, 120, 1.5, 1.4, R.rock, { seed: 16, lift: -0.16 }); peak(c, 134, 134, 1.7, 1.6, R.rock, { seed: 26, lift: -0.22 }); haze(c, R.night[4], 136, 168, 0.55, 5);
    const g = (x) => 158 + 9 * sin(x * 0.024 + 1.2); hill(c, g, ramp("#0a0050", "#150868", "#2f1cae", "#543fed"), { depth: 26, top: 0.7 });
    pines(c, Array.from({ length: 62 }, (_, i) => { const x = i * 5.4 + 5 * hash(i, 1); return [x, g(x) + 5 + 14 * hash(i, 4), 11 + 24 * hash(i, 2) ** 1.5]; }).sort((a, b) => a[1] - b[1]), ramp("#0a0050", "#1b0c7a", "#3a28c4"));
  },
  // A meadow in full flower.
  ecommerce: (c, t) => {
    sky(c, R.lime, 110, 0, 1, 0.2); disc(c, 196, 34, 15, ramp("#f4f9cf", "#ffffff"), 1, 0.3); halo(c, 196, 34, 15, 38, C.white, 0.5);
    cloud(c, 150, 66, 92, 30, R.cloud, 3); cloud(c, 52, 50, 66, 20, R.cloud, 7); wisps(c, C.white, 14, 90, 0.55, 8); cloud(c, 226, 82, 64, 18, R.cloud, 5); cloud(c, 294, 52, 70, 20, R.cloud, 13); birds(c, t, [[96, 30, 3], [106, 35, 2.4]], R.rockDay[0]); peak(c, 262, 64, 1.8, 1.6, ramp("#a9c8ff", "#c5dcff", "#dcebfb", "#f4f9ff"), { seed: 4, snow: 12 }); peak(c, 92, 72, 1.9, 1.8, ramp("#a9c8ff", "#c5dcff", "#dcebfb", "#f4f9ff"), { seed: 8, snow: 9 }); haze(c, rgb("#f4f9cf"), 78, 104, 0.7, 2);
    hill(c, (x) => 90 + 8 * sin(x * 0.03 + 2), R.rockDay, { depth: 70, top: 0.9 }); hill(c, (x) => 102 + 10 * sin(x * 0.022 + 5), ramp("#2f7a74", "#5f9f86", "#8cc49a", "#cfe6c8"), { depth: 60, top: 0.9 });
    const g = (x) => 118 + 8 * sin(x * 0.02 + 0.6); hill(c, g, R.grass, { depth: 120, top: 0.94, tex: 0.2 });
    pines(c, [[30, 112, 20], [40, 113, 26], [214, 110, 24], [226, 112, 18], ...Array.from({ length: 26 }, (_, i) => [hash(i, 8) * 320, 107 + 10 * sin(hash(i, 8) * 7 + 5) + 4, 6 + 6 * hash(i, 9)])], R.grass.slice(0, 4));
    // blades of grass
    for (let i = 0; i < 900; i++) { const q = hash(i, 31), x = hash(i, 32) * 322, y = 120 + q * q * 80 + 6 * sin(x * 0.02 + 0.6), l = 0.8 + q * 4; for (let j = 0; j < l; j += c.k) c.dot(x + j * 0.2 * sin(i + TAU * t), y - j, R.grass[i % 3 ? 4 : 5]); }
    for (let row = 0; row < 24; row++) { const p = row / 23, y0 = 121 + p * p * 78, gap = 4 + p * 13; for (let i = -1; i < 330 / gap; i++) { const h1 = hash(i, row, 2); if (h1 < 0.3) continue; const x = (i + (row % 2) * 0.5 + (h1 - 0.5) * 0.7) * gap + p * 1.6 * sin(TAU * (t + h1)), y = y0 + 6 * sin(x * 0.02 + 0.6) + (h1 - 0.5) * 5, r = 0.45 + p * 2.9, [a, b] = [[C.pink, C.red], [C.white, C.coral], [C.red, C.cream], [C.indigo, C.lime], [C.pink, C.white]][floor(hash(i, row, 7) * 5)]; c.fill((X, Y) => { const dx = X - x, dy = Y - y; if (p > 0.25 && abs(dx) < 0.4 + p * 0.25 && dy > r * 0.8 && dy < r * 3) return [[R.grass[0]], 0]; const q = hypot(dx, dy) / r, petal = 0.72 + 0.3 * cos(atan2(dy, dx) * 5 + h1 * 6); if (p > 0.45 && q > 1 && abs(dy - r * 2) < 0.5 + abs(dx) * 0.1 && dx > 0 && dx < r * 0.8) return [[R.grass[2]], 0]; if (q > (p > 0.25 ? petal : 0.9)) return null; if (q < 0.3) return [[b], 0]; return [[a.map((v) => v * 0.74), a, a.map((v) => min(255, v * 1.06 + 12))], p > 0.25 ? 0.62 - (dx + dy) / r * 0.42 : 0.5]; }, y - r - 1, y + r * 3 + 1, x - r - 1, x + r + 1); } }
  },
  // Peaks at first light.
  saas: (c, t) => {
    sky(c, R.dawn, 150, 0, 1, 0.22); stars(c, t, 34, 50, 3); disc(c, 84, 96, 20, R.sun, 1, 0.5); halo(c, 84, 96, 20, 46, rgb("#fff3e4"), 0.6);
    cloud(c, 40, 78, 70, 15, R.cloudPink, 4); wisps(c, rgb("#ffdccf"), 30, 96, 0.55, 4); cloud(c, 218, 46, 62, 15, R.cloudPink, 9); cloud(c, 292, 62, 60, 16, R.cloudPink, 12); birds(c, t, [[108, 46, 2.6], [116, 50, 2]], R.night[2]);
    const far = ramp("#8a7bf5", "#a99bf9", "#cdb8fb", "#fbd7ef"); peak(c, 56, 92, 1.3, 1.4, far, { seed: 2 }); peak(c, 232, 78, 1.3, 1.2, far, { seed: 7 }); peak(c, 112, 88, 1, 1, far, { seed: 12 }); peak(c, 290, 92, 1.3, 1.2, far, { seed: 14 }); haze(c, rgb("#fff3e4"), 104, 146, 0.7, 6); peak(c, 268, 96, 1.1, 1.1, R.rock, { seed: 44, snow: 18, snowRamp: R.cloudPink });
    peak(c, 204, 72, 1.05, 1.1, R.rock, { seed: 21, snow: 26, snowRamp: R.cloudPink }); peak(c, 148, 28, 0.82, 0.86, R.rock, { seed: 33, snow: 50, snowRamp: R.cloudPink }); peak(c, 92, 96, 1.1, 1, R.rock, { seed: 15, snow: 16, snowRamp: R.cloudPink, lift: -0.05 });
    cloud(c, 64, 158, 120, 24, R.cloudPink, 3); cloud(c, 196, 160, 120, 26, R.cloudPink, 8); cloud(c, 296, 160, 100, 24, R.cloudPink, 15);
    const g = (x) => 158 + 5 * sin(x * 0.03 + 2); hill(c, g, R.night.slice(0, 4), { depth: 40, top: 0.7 });
    pines(c, Array.from({ length: 64 }, (_, i) => { const x = i * 5.2 + 5 * hash(i, 3); return [x, g(x) + 5 + 18 * hash(i, 6), 9 + 20 * hash(i, 5) ** 1.4]; }).sort((a, b) => a[1] - b[1]), ramp("#0a0050", "#1b0c7a", "#3a28c4"));
  },
  // A lake so still it shows everything.
  "financial-services": (c, t) => {
    const H = 104, land = (k) => { sky(k, R.day, 104, 0.08, 1, 0.25); disc(k, 188, 32, 12, ramp("#f7f6f3", "#ffffff"), 1, 0); cloud(k, 72, 44, 84, 22, R.cloud, 5); wisps(k, C.white, 8, 80, 0.7, 7); cloud(k, 214, 62, 64, 15, R.cloud, 2); cloud(k, 292, 42, 70, 18, R.cloud, 9); const f = ramp("#a9c8ff", "#bdd4ff", "#d4e2ff", "#f1f5ff"); peak(k, 30, 60, 1.3, 1.4, f, { seed: 3, foot: H }); peak(k, 232, 56, 1.3, 1.4, f, { seed: 8, foot: H }); peak(k, 300, 60, 1.3, 1.4, f, { seed: 11, foot: H }); haze(k, C.white, 70, 102, 0.6, 3); peak(k, 262, 66, 1.2, 1.2, R.rockDay, { seed: 29, snow: 14, foot: H }); peak(k, 178, 48, 1.1, 1.2, R.rockDay, { seed: 24, snow: 22, foot: H }); peak(k, 124, 24, 0.95, 0.95, R.rockDay, { seed: 41, snow: 38, foot: H }); peak(k, 72, 66, 1.3, 1.2, R.rockDay, { seed: 17, snow: 12, foot: H }); pines(k, Array.from({ length: 84 }, (_, i) => [i * 3.9 + 3 * hash(i, 2), H, 5 + 13 * hash(i, 1) ** 1.3 * (0.45 + abs(i - 34) / 34)]), ramp("#1d3f6e", "#2f5f8a", "#5f93a8")); };
    land(c); const src = Buffer.from(c.d), y0 = round(H / c.k);
    for (let Y = y0; Y < c.H; Y++) { const d = Y - y0, p = d / (c.H - y0), sh = round((3.2 * p * sin((d * c.k * 0.9) / (0.6 + p) + TAU * t)) / c.k), sy = y0 - 1 - floor(d * 1.14); for (let X = 0; X < c.W; X++) { if (sy < 0) continue; const sx = min(c.W - 1, max(0, X + sh)), i = (sy * c.W + sx) * 4, o = [src[i], src[i + 1], src[i + 2]], b = BAYER[(Y & 3) * 4 + (X & 3)]; c.put(X, Y, 0.04 + p * 0.5 > b ? R.rockDay[max(0, 3 - floor(p * 2.6))] : o); } }
    c.fill((x, y) => { const d = y - H, row = floor(d / 2.6), n = noise((x + 6 * sin(TAU * (t + hash(row, 1)))) / 11, row * 3.1, 5); return d > 1.5 && d % 2.6 < 0.55 && n > 0.74 ? [[C.white], 0] : null; }, H);
    hill(c, (x) => 176 + 15 * sin(x * 0.018 + 3.9), R.grass, { depth: 46, top: 0.8, tex: 0.25 });
    // a rowing boat and its reflection
    c.fill((x, y) => { const u = (x - 176) / 13, v = y - 143 - 0.5 * sin(TAU * t); if (abs(u) > 1) return null; if (v > -3.4 + u * u * -1.6 && v < 2.2 * (1 - u ** 4)) return [R.sand, 0.85 - (v + 4) * 0.1 - (abs(v + 1.6) < 0.35 ? 0.3 : 0) - (v < -2.6 ? 0.45 : 0)]; return v >= 2.2 * (1 - u ** 4) && v < 6 - u * u * 3 && floor(v * 1.1) % 2 === 0 ? [R.sand[1], 0.5, "veil"] : null; }, 136, 152, 162, 190);
    for (let i = 0; i < 260; i++) { const x = hash(i, 41) * 320, g = 176 + 15 * sin(x * 0.018 + 3.9), y = g + hash(i, 42) * 20, l = 1 + hash(i, 43) * 3.4; for (let j = 0; j < l; j += c.k) c.dot(x + j * 0.25 * sin(i), y - j, R.grass[3 + (i % 3)]); if (i % 7 === 0) c.dot(x, y - l, i % 2 ? C.white : C.pink, c.k < 1 ? 2 : 1); }
  },
  // An aurora: the part clients remember.
  agencies: (c, t) => {
    sky(c, ramp("#1b0f2e", "#2d1b30", "#3c2450", "#54327a"), 150, 0, 1, 0.15); stars(c, t, 80, 110, 11);
    for (const [y0, a, f, o, h, cols] of [[66, 14, 0.026, 0.6, 62, [C.pink, rgb("#b36ae0"), C.indigo]], [98, 17, 0.023, 3.1, 84, [C.lime, rgb("#7fd6b0"), C.sky, C.indigo]]]) c.fill((x, y) => { const q = 0.3 * sin(TAU * t + o), yb = y0 + a * sin(x * f + o + q) + 5 * sin(x * f * 2.6 + o * 2), d = yb - y; if (d < -9 || d > h) return null; const ray = 0.42 + 0.4 * noise(x * 0.16 + o * 9 + q * 2, 0, 3) + 0.24 * noise(x * 0.62 + o * 5 + q * 3, 0, 5), p = d / (h * ray); if (p > 1) return null; if (d < 0) return [cols[0], 0.7 * (1 + d / 9), "veil"]; const k = p * (cols.length - 0.4) + (hash(round(x / c.k), round(y / c.k), 2) - 0.5) * 0.7; return [cols[clamp(floor(k), 0, cols.length - 1)], 1.02 - p * 0.85, "veil"]; }, 0, 130);
    peak(c, 90, 126, 2, 2, ramp("#3c2450", "#54327a", "#7a4a9a"), { seed: 51 }); peak(c, 176, 122, 2, 2, ramp("#3c2450", "#54327a", "#7a4a9a"), { seed: 53 }); peak(c, 290, 112, 1.5, 1.5, R.rockPlum, { seed: 19, snow: 11, snowRamp: ramp("#7a3f6d", "#b9a8fb", "#e9efff") }); haze(c, rgb("#7fd6b0"), 116, 142, 0.35, 4);
    peak(c, 42, 112, 1.5, 1.4, R.rockPlum, { seed: 5, snow: 9, snowRamp: ramp("#7a3f6d", "#b9a8fb", "#e9efff") }); peak(c, 212, 104, 1.4, 1.4, R.rockPlum, { seed: 9, snow: 12, snowRamp: ramp("#7a3f6d", "#b9a8fb", "#e9efff") }); peak(c, 130, 118, 1.5, 1.6, R.rockPlum, { seed: 13, snow: 8, snowRamp: ramp("#7a3f6d", "#b9a8fb", "#e9efff"), lift: -0.05 });
    water(c, t, 152, ramp("#1b0f2e", "#2d1b30", "#3c2450", "#54327a", "#7fd6b0"), { a: 0.72, b: 0.1, sunX: 138, w0: 40, spread: 0.2, glint: rgb("#7fd6b0"), power: -1 });
    pines(c, [[16, 160, 30], [30, 164, 38], [46, 160, 24], [204, 162, 28], [218, 166, 42], [234, 162, 32], [250, 164, 40], [268, 160, 30], [286, 165, 44], [304, 161, 34], [6, 163, 36], [56, 163, 17], [210, 165, 20], [194, 160, 15]], ramp("#120821", "#1b0f2e", "#35203c")); c.fill((x, y) => { const h = 160 + (x < 120 ? (x - 30) * 0.4 : max(-8, (225 - x) * 0.45)) + 3 * sin(x * 0.2); return y > h ? [ramp("#120821", "#1b0f2e", "#35203c"), 0.7 - (y - h) * 0.05 + (noise(x * 0.6, y * 0.9, 3) - 0.5) * 0.4] : null; });
    // a cabin with the lights on
    c.fill((x, y) => { const u = x - 66, v = 164 - y; if (v < 0) return null; if (v < 9 && abs(u) < 9) return v > 3 && v < 7 && (abs(u + 4) < 1.8 || abs(u - 4) < 1.8) ? [[abs(u + 4) < 0.3 || abs(u - 4) < 0.3 ? C.coral : rgb("#ffe0a0")], 0] : abs(u) < 1.4 && v < 6 ? [[R.plum[0]], 0] : [R.rockPlum, 0.5 - u * 0.02 - (v % 1.8 < 0.5 ? 0.2 : 0)]; if (v >= 9 && v < 17 && abs(u) < 12 - (v - 9) * 1.45) return [ramp("#35203c", "#7a3f6d", "#b9a8fb", "#e9efff"), 0.85 - (u + 12) * 0.025]; if (u > 4 && u < 7 && v >= 9 && v < 18) return [[R.plum[1]], 0]; return null; }, 140, 166, 50, 82);
    for (let i = 0; i < 9; i++) { const q = (i / 9 + t) % 1; sphere(c, 71.5 + sin(q * 7) * 2 + q * 5, 145 - q * 22, 1 + q * 2, ramp("#54327a", "#8a6ab0", "#b9a8fb"), { lift: 0.2 - q * 0.2 }); }
  },
  // A sun going down on the sea.
  company: (c, t) => {
    sky(c, ramp("#543fed", "#8a5fe0", "#d77fc0", "#f6a5a0", "#f9a27a", "#ffd9c0"), 118, 0, 1, 0.16); disc(c, 146, 88, 42, R.sun, 1, 0.05); halo(c, 146, 88, 42, 74, rgb("#ffe0c8"), 0.5);
    cloud(c, 66, 60, 96, 28, R.cloudEmber, 3); cloud(c, 214, 52, 78, 22, R.cloudEmber, 8); cloud(c, 190, 104, 90, 13, R.cloudEmber, 5); wisps(c, rgb("#ffd9c0"), 16, 100, 0.6, 5); cloud(c, 88, 112, 84, 11, R.cloudEmber, 6); cloud(c, 300, 74, 80, 22, R.cloudEmber, 11); birds(c, t, [[108, 36, 3.4], [119, 41, 2.8], [100, 45, 2.4], [186, 34, 2.6]], R.night[1]);
    water(c, t, 116, ramp("#2a1470", "#543fed", "#a05fd0", "#f07a8a", "#f9a27a"), { a: 0.86, b: 0.05, sunX: 146, w0: 38, spread: 0.1, glint: rgb("#ffe9cf") });
    peak(c, 18, 92, 1.5, 1.5, ramp("#2a1470", "#543fed", "#8a5fe0", "#d77fc0"), { seed: 3, foot: 118 }); peak(c, 236, 98, 1.6, 1.5, ramp("#2a1470", "#543fed", "#8a5fe0", "#d77fc0"), { seed: 5, foot: 118 }); peak(c, 296, 90, 1.5, 1.5, ramp("#2a1470", "#543fed", "#8a5fe0", "#d77fc0"), { seed: 15, foot: 118 }); peak(c, 52, 104, 1.7, 1.9, ramp("#2a1470", "#543fed", "#8a5fe0", "#d77fc0"), { seed: 25, foot: 118 }); haze(c, rgb("#ffd9c0"), 106, 122, 0.6, 3);
    for (const [x0, y0, s] of [[176, 140, 1], [104, 128, 0.6]]) { const y1 = y0 + s * sin(TAU * t); c.fill((x, y) => { const u = (x - x0) / s, v = (y1 - y) / s; if (v < 0 && v > -4 && abs(u) < 11 + v) return [[C.ink], 0]; if (v >= 1 && v < 26 && u > 0.8 && u < (26 - v) * 0.44) return [ramp("#d77fc0", "#f6b9e6", "#ffffff"), 1 - u * 0.05 - (v % 5 < 0.6 ? 0.25 : 0)]; if (v >= 1 && v < 22 && u < -0.6 && u > -(22 - v) * 0.36) return [[C.red, C.coral], 0.6]; if (abs(u) < max(0.8, (c.k * 0.5) / s) && v >= 0 && v < 27) return [[C.ink], 0]; return null; }); }
  },
  // Balloons above the clouds.
  contact: (c, t) => {
    sky(c, R.day, 200, 0, 0.95, 0.3); cloud(c, 212, 48, 84, 22, R.cloud, 4); wisps(c, C.white, 8, 120, 0.65, 5); cloud(c, 40, 58, 72, 19, R.cloud, 7); cloud(c, 298, 78, 70, 17, R.cloud, 10); birds(c, t, [[176, 30, 3], [186, 35, 2.4]], R.rockDay[0]);
    const balloon = (x0, y0, r, a, b, o) => { const y1 = y0 + 2.4 * sin(TAU * (t + o)); c.fill((x, y) => { const dy = (y - y1) / r, taper = dy > 0 ? 1 - dy * dy * 0.34 : 1, dx = (x - x0) / r; const q = (dx / taper) ** 2 + (dy / 1.12) ** 2; if (q > 1) return null; const lon = Math.asin(clamp(dx / taper / max(0.05, sqrt(1 - (dy / 1.12) ** 2)), -1, 1)), g = floor((lon / PI + 0.5) * 6.99) % 2, v = clamp(dx * L[0] + dy * L[1] + sqrt(max(0, 1 - q)) * L[2]); const seam = abs(((lon / PI + 0.5) * 6.99) % 1 - 0.5) > 0.47 ? 0.16 : 0, belt = abs(dy - 0.12) < 0.1 && r > 20 ? (floor((lon + 9) * 7 + floor((dy + 2) * 20)) % 2 ? 0.2 : -0.2) : 0; return [g ? a : b, 0.1 + 0.92 * v - seam + belt]; }, y1 - r * 1.2, y1 + r * 1.2); c.fill((x, y) => { const d = y - y1 - r * 1.08, dx = abs(x - x0); if (d < 0) return null; if (d < r * 0.34) return abs(dx - r * (0.3 - d / r * 0.3)) < c.k * 0.55 ? [[C.ink], 0] : null; if (d < r * 0.62 && dx < r * 0.2) return [ramp("#5a1f4d", "#ed693b", "#f9a27a"), (x < x0 ? 0.85 : 0.4) + ((floor(x / 1.1) + floor(y / 1.1)) % 2 ? 0.12 : -0.12)]; return null; }, y1 + r, y1 + r * 1.8); };
    balloon(208, 92, 15, ramp("#1b0c7a", "#543fed", "#80aeff", "#e9efff"), ramp("#a8b83a", "#d2ea47", "#f4f9cf"), 0.5);
    cloud(c, 196, 146, 104, 30, R.cloud, 9); balloon(122, 70, 36, ramp("#8a1f4d", "#fb3455", "#f98a7a", "#ffd9c0"), ramp("#c27fdc", "#f6b9e6", "#fff0f8", "#ffffff"), 0);
    balloon(50, 118, 12, ramp("#a52a58", "#ed693b", "#ffb07f", "#ffe9cf"), ramp("#8fb0f5", "#dfe9ff", "#ffffff"), 0.25);
    balloon(252, 40, 8, ramp("#5a2fb0", "#a09dff", "#e9efff"), ramp("#a52a58", "#f6b9e6", "#fff0f8"), 0.7); balloon(88, 32, 5, ramp("#a52a58", "#fb3455", "#ffd9c0"), ramp("#8fb0f5", "#ffffff", "#ffffff"), 0.4); balloon(284, 122, 10, ramp("#0a0050", "#543fed", "#a9c8ff"), ramp("#ed693b", "#ffb07f", "#ffe9cf"), 0.1);
    cloud(c, 292, 192, 130, 44, R.cloud, 23); cloud(c, 48, 176, 130, 36, R.cloud, 12); cloud(c, 176, 190, 170, 48, R.cloud, 15); cloud(c, 90, 204, 130, 34, R.cloud, 18);
  },
};

/* ----------------------------------------------------------------- covers */
/** Quieter pictures for posts and papers: one idea each, no two alike. */
const COVERS = [
  (c) => { sky(c, R.day, 150, 0.1, 1); for (let i = 0; i < 5; i++) hill(c, (x) => 62 + i * 25 + 13 * sin(x * 0.028 + i * 1.7), [R.rockDay, R.rock, R.night, R.rock, R.night][i], { depth: 50, top: 0.95, light: 1.5, seed: i }); },
  (c) => { sky(c, R.night, 190, 0, 0.9, 0.3); stars(c, 0, 60, 150, 5); sphere(c, 126, 88, 52, ramp("#2f7a74", "#6fae4e", "#d2ea47", "#eef79f", "#ffffff"), { band: (x, y) => (fbm(x * 3 + 5, y * 3, 2) - 0.5) * 0.7 }); sphere(c, 204, 40, 10, R.pink, { lift: 0.1 }); },
  (c) => { sky(c, R.ember.slice(1), 130, 0.3, 1); disc(c, 82, 74, 34, R.sun, 1, 0.3); for (const [x, y, s] of [[40, 60, 4], [200, 44, 8], [126, 66, 14]]) peak(c, x, y, 0.9, 0.9, R.sand, { seed: s, lift: 0.04 }); hill(c, (x) => 148 + 7 * sin(x * 0.04), R.ember.slice(0, 3), { depth: 40, top: 0.8 }); },
  (c) => { sky(c, R.day, 170, 0, 0.9, 0.2); cloud(c, 168, 78, 120, 46, R.cloud, 4); cloud(c, 48, 62, 76, 24, R.cloud, 8); cloud(c, 70, 176, 170, 62, R.cloud, 11); cloud(c, 210, 184, 130, 48, R.cloud, 2); },
  (c) => { sky(c, R.plum, 150, 0.1, 1); stars(c, 0, 50, 80, 8); disc(c, 168, 70, 30, ramp("#ed693b", "#f6b9e6", "#fff0f8"), 1, 0); halo(c, 168, 70, 30, 52, C.pink, 0.4); water(c, 0.2, 112, ramp("#1b0f2e", "#4b2b50", "#b5567f", "#f6b9e6"), { a: 0.6, b: 0.05, sunX: 168, w0: 24, glint: C.pink }); },
  (c) => { sky(c, R.lime, 130, 0.2, 1); for (let i = 0; i < 4; i++) { const g = (x) => 86 + i * 24 + 9 * sin(x * 0.03 + i * 2.2); hill(c, g, R.grass, { depth: 70, top: 1 - i * 0.16, seed: i }); pines(c, Array.from({ length: 9 }, (_, k) => { const x = k * 29 + 20 * hash(k, i, 5); return [x, g(x) + 2, 12 + i * 6 + 8 * hash(k, i)]; }), R.grass.slice(0, 4)); } },
  (c) => { sky(c, R.pink, 150, 0.1, 1, 0.2); disc(c, 178, 46, 18, ramp("#fbd7ef", "#ffffff"), 1, 0.2); const r = ramp("#8a4fc4", "#b56fd6", "#dba0e2", "#fbd7ef"); peak(c, 70, 52, 1, 1, r, { seed: 9, snow: 24 }); peak(c, 196, 84, 1.2, 1.2, r, { seed: 14, snow: 12 }); peak(c, 130, 76, 1, 1.1, ramp("#5a1f4d", "#a52a78", "#fb3455", "#f58a8a"), { seed: 23, snow: 18, snowRamp: R.cloudPink }); cloud(c, 54, 168, 150, 36, R.cloudPink, 4); cloud(c, 196, 176, 150, 40, R.cloudPink, 9); },
  (c) => { sky(c, R.night, 200, 0, 1); for (let i = 0; i < 9; i++) c.fill((x, y) => { const d = hypot((x - 130) / 1.0, (y - 196) / 0.9) - 24 - i * 20; return d > 0 && d < 9 ? [[R.night, R.moon, R.pink][i % 3], 0.95 - d * 0.08 - (x / 240) * 0.35] : null; }); },
  (c) => { sky(c, R.dawn, 150, 0.2, 1); for (const [x, y, w, h, s] of [[40, 190, 26, 96, 1], [84, 190, 20, 134, 2], [128, 190, 28, 88, 3], [176, 190, 22, 150, 4], [214, 190, 22, 108, 5]]) c.fill((X, Y) => { const u = (X - x) / w, top = y - h + abs(u) * 26; if (abs(u) > 1 || Y < top) return null; return [[R.rock, R.planet, R.rock, R.pink, R.rock][s - 1], (u < -0.1 ? 0.92 : u < 0.45 ? 0.55 : 0.22) - ((Y - top) / h) * 0.3]; }); },
  (c) => { sky(c, R.grass.slice(2), 200, 1, 0.3); c.fill((x, y) => { const X = x - 20, Y = y * 2, a = floor((X + Y) / 44), b = floor((Y - X) / 44), h = hash(a, b, 2); if (h < 0.38) return null; const f = ((X + Y) / 44 + 99) % 1; return [h > 0.72 ? R.night : h > 0.55 ? R.cloud : R.moon, 0.95 - f * 0.7]; }); },
  (c) => { sky(c, ramp("#f9a27a", "#ffd9c0", "#fff3e4"), 190, 0, 1); for (const [x, y, r, p] of [[78, 100, 46, R.planet], [140, 74, 32, R.night], [176, 126, 42, R.pink], [112, 146, 22, R.grass]]) sphere(c, x, y, r, p, { lift: 0.06 }); },
  (c) => { sky(c, R.sea, 190, 0.1, 0.62); for (let i = 0; i < 6; i++) { const g = (x) => 54 + i * 25 + 7 * abs(sin(x * 0.045 + i * 1.3)) * (i % 2 ? 1 : -1); hill(c, g, [R.night, R.sea, R.rockDay, R.sea, R.day, R.night][i], { depth: 34, top: 1, seed: i }); } },
];

/* -------------------------------------------------------------- backdrops */
const PRODUCT = fine(ramp("#e9efff", "#f6dcd8", "#f3c3b8", "#f39a78", "#ed693b", "#fb3f58"), 3);
const BACKDROPS = {
  hero: [1280, 600, (c) => {
    sky(c, fine(ramp("#543fed", "#6a64f4", "#80aeff", "#a9c8ff", "#cfe0ff", "#e9efff"), 5), 292, 0, 1.02); wisps(c, C.white, 120, 250, 0.4, 6);
    const r = ramp("#7f9ff8", "#a3c0ff", "#cfe0ff", "#f4f8ff"); cloud(c, 22, 82, 104, 30, r, 3); cloud(c, 346, 70, 112, 32, r, 8); cloud(c, -4, 150, 120, 40, R.cloud, 5); cloud(c, 366, 158, 130, 44, R.cloud, 11); cloud(c, -110, 110, 120, 36, r, 21); cloud(c, 470, 116, 120, 36, r, 24); cloud(c, -130, 210, 150, 46, R.cloud, 27); cloud(c, 490, 220, 150, 46, R.cloud, 29); cloud(c, 54, 268, 180, 54, R.cloud, 13); cloud(c, 304, 274, 190, 58, R.cloud, 17);
  }],
  product: [1280, 560, (c) => c.fill((x, y) => [PRODUCT, clamp(y / 260 + x / 1500 - 0.16)])],
  platform: [1280, 640, (c) => { const r = fine(ramp("#f7f6f3", "#f3d3cf", "#f2b09a", "#ee8a62"), 3); c.fill((x, y) => [r, y < 258 ? y / 258 : 1 - (y - 258) / 56]); }],
  corner: [1280, 400, (c) => { const r = fine(ramp("#f7f6f3", "#e9efff", "#b9d2ff", "#80aeff", "#543fed"), 3); c.fill((x, y) => [r, (x / 360) * 0.78 + (y / 200) * 0.5 - 0.48]); }],
  cta: [1280, 400, (c) => {
    const P = R.cloudPink, far = ramp("#8a7bf5", "#a99bf9", "#c8bcff", "#efeaff");
    sky(c, fine(ramp("#543fed", "#7b74f7", "#a99bf9", "#cfc6ff", "#efeaff"), 3), 158, 0.2, 1.05); c.fill((x, y) => [R.night[3], clamp((hypot((x - 180) / 210, (y - 104) / 130) - 0.74) * 1.2), "veil"]); stars(c, 0, 20, 60, 5);
    for (const [x, y, sd] of [[108, 124, 3], [254, 120, 6], [-60, 84, 9], [424, 80, 12]]) peak(c, x, y, 1.3, 1.3, far, { seed: sd, snow: 10 }); haze(c, rgb("#efeaff"), 124, 176, 0.7, 2);
    for (const [x, y, sd, sn] of [[-84, 92, 41, 18], [444, 88, 47, 18], [18, 82, 5, 26], [336, 70, 12, 32], [74, 126, 18, 12], [284, 122, 31, 13]]) peak(c, x, y, 1.18, 1.18, R.rock, { seed: sd, snow: sn, snowRamp: P });
    cloud(c, 40, 176, 130, 30, P, 3); cloud(c, 326, 172, 130, 32, P, 7); cloud(c, -80, 176, 120, 30, P, 11); cloud(c, 446, 176, 120, 30, P, 14);
    const g = (x) => 186 - 34 * clamp((abs(x - 180) - 84) / 96) ** 1.5; hill(c, g, R.night.slice(0, 4), { depth: 40, top: 0.75 });
    pines(c, Array.from({ length: 130 }, (_, i) => { const x = -140 + i * 4.95 + 4 * hash(i, 3); return [x, g(x) + 5 + 14 * hash(i, 6), (7 + 19 * hash(i, 5) ** 1.4) * (0.5 + min(1, abs(x - 180) / 200))]; }).sort((a, b) => a[1] - b[1]), ramp("#0a0050", "#1b0c7a", "#3a28c4", "#6a5cf0"));
  }],
};

/* ------------------------------------------------------------------- save */
mkdirSync(OUT, { recursive: true });
const raw = (d, W, H) => sharp(d, { raw: { width: W, height: H, channels: 4 } });
const want = (n) => !only.length || only.includes(n);
const jobs = [];
const still = (c, f) => jobs.push(raw(c.d, c.W, c.H).webp({ lossless: true, effort: 6 }).toFile(`${OUT}/${f}.webp`));
// Every picture is shown at exactly 2 CSS pixels per pixel, so sizes here are half the size on the page.
for (const [name, draw] of Object.entries(SCENES)) if (want(name)) for (const [tag, W, H, k] of [["", 640, 400, 0.5], ["-sm", 240, 192, 1]]) {
  const frames = Array.from({ length: FRAMES }, (_, f) => { const c = new Cv(W, H, k); draw(c, f / FRAMES); return c; });
  still(frames[0], `${name}${tag}-still`);
  jobs.push(sharp(Buffer.concat(frames.map((c) => c.d)), { raw: { width: W, height: H * FRAMES, channels: 4, pageHeight: H } }).webp({ lossless: true, effort: 6, loop: 0, delay: Array(FRAMES).fill(DELAY) }).toFile(`${OUT}/${name}${tag}.webp`));
}
if (want("covers")) COVERS.forEach((draw, i) => { for (const [tag, ...size] of [["", 480, 360, 0.5], ["-sm", 360, 180, 1, -60]]) { const c = new Cv(...size); draw(c); still(c, `cover-${i}${tag}`); } });
if (want("backdrops")) {
  for (const [n, [W, H, draw]] of Object.entries(BACKDROPS)) { const c = new Cv(W, H, 0.5, 180 - W / 4); draw(c); still(c, `bg-${n}`); }
  // Page-coloured pixels that thin out, so a picture breaks up into the page instead of fading.
  for (const [n, W, H, at] of [["left", 640, 400, (x) => 1.1 - x / 150], ["down", 4, 48, (x, y) => y / 42]]) { const d = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; d[i] = C.cream[0]; d[i + 1] = C.cream[1]; d[i + 2] = C.cream[2]; d[i + 3] = at(x, y) > BAYER[(y & 3) * 4 + (x & 3)] ? 255 : 0; } jobs.push(raw(d, W, H).webp({ lossless: true }).toFile(`${OUT}/dissolve-${n}.webp`)); }
}
await Promise.all(jobs);
