// Renders every voxel sculpture to public/art/<name>.webp (transparent).
//   pnpm dev            (the /promo routes only exist in development)
//   node scripts/render-art.mjs http://localhost:3000 [name ...]
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3000";
const only = process.argv.slice(3);
// Keep in step with SCULPTURES in src/components/voxel/sculptures.ts.
const ALL = [
  "knot", "shell", "butterfly", "bonsai", "orbit", "cairn", "crystal", "ripple", "dandelion",
  "cinquefoil", "borromean", "mobius", "helix", "slinky", "tower", "scallop", "succulent", "pinecone", "mushroom", "cactus", "coral", "fern",
  "ginkgo", "jellyfish", "wave", "honeycomb", "geodesic", "arch", "mountain", "stair", "acorn", "conifer", "balloon", "lens", "rocket", "key",
  "labyrinth", "flock", "scales", "pawn", "hourglass",
];
const NAMES = ALL.filter((n) => !only.length || only.includes(n));

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1.5 });
const page = await ctx.newPage();
for (const name of NAMES) {
    await page.goto(`${base}/promo/art/${name}`, { waitUntil: "load" });
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.waitForSelector("#art[data-ready]", { timeout: 60000 });
    await page.waitForTimeout(2500);
    const png = await page.screenshot({ omitBackground: true, type: "png" });
    // Chromium encodes WebP with alpha; round-trip the PNG through a canvas.
    const webp = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", 0.86).split(",")[1];
    }, png.toString("base64"));
    await writeFile(`public/art/${name}.webp`, Buffer.from(webp, "base64"));
    console.log(`saved public/art/${name}.webp`);
  }
await browser.close();
