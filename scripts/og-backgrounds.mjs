// Crops the pixel scenes in public/pixel into 1200x630 share-image backgrounds (assets/og), at exactly 2px per pixel.
// Run after scripts/pixel-art.mjs changes a scene: node scripts/og-backgrounds.mjs
import { createRequire } from "node:module";
import { mkdir, readdir } from "node:fs/promises";
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");

const OUT = "assets/og";
await mkdir(OUT, { recursive: true });
const scenes = (await readdir("public/pixel")).filter((f) => f.endsWith("-still.webp") && !f.endsWith("-sm-still.webp")).map((f) => [f, f.replace("-still.webp", "")]);
await Promise.all([["bg-hero.webp", "default"], ...scenes].map(async ([file, name]) => {
  const src = sharp(`public/pixel/${file}`);
  const { width, height } = await src.metadata();
  const crop = await src.extract({ left: Math.round((width - 600) / 2), top: name === "default" ? 0 : Math.round((height - 315) / 2), width: 600, height: 315 }).flatten({ background: "#80aeff" }).png().toBuffer();
  await sharp(crop).resize(1200, 630, { kernel: "nearest" }).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}.png`);
}));
