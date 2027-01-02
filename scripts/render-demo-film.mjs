// Renders the home page demo film to MP4 from /promo/demo-film (run the dev server first).
//   node scripts/render-demo-film.mjs http://localhost:3100 out.mp4 [fps=60]
//   node scripts/render-demo-film.mjs http://localhost:3100 stills/ 2 7 20     (seconds)
// Frames depend only on the time they're asked for, so segments render in parallel browsers.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const [base, out, ...rest] = process.argv.slice(2);
if (!base || !out) throw new Error("Usage: render-demo-film.mjs <base url> <out.mp4 | stills/> [fps | seconds…]");
const WORKERS = 4;

const run = (args, stdin = "ignore") => {
  const p = spawn("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: [stdin, "inherit", "inherit"] });
  return { p, done: new Promise((res, rej) => p.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`))))) };
};

const browser = await chromium.launch({ channel: "chrome" });
async function open() {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(`${base}/promo/demo-film`, { waitUntil: "load" });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.waitForFunction(() => window.__film);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });
  return page;
}
const seek = (page, t) => page.evaluate((x) => window.__film.seek(x), t);

try {
  if (!out.endsWith(".mp4")) {
    mkdirSync(out, { recursive: true });
    const pages = await Promise.all(Array.from({ length: Math.min(WORKERS, rest.length) }, open));
    await Promise.all(pages.map(async (page, w) => {
      for (let i = w; i < rest.length; i += pages.length) {
        await seek(page, Number(rest[i]) * 1000);
        await page.screenshot({ path: join(out, `${String(rest[i]).padStart(5, "0")}.jpg`), type: "jpeg", quality: 85 });
      }
    }));
  } else {
    const fps = Number(rest[0] ?? 60);
    const dir = mkdtempSync(join(tmpdir(), "demo-film-"));
    const pages = await Promise.all(Array.from({ length: WORKERS }, open));
    const total = Math.round(((await pages[0].evaluate(() => window.__film.duration)) / 1000) * fps);
    const parts = await Promise.all(pages.map(async (page, w) => {
      const [from, to] = [w, w + 1].map((x) => Math.round((x * total) / WORKERS));
      const file = join(dir, `${w}.mp4`);
      const { p, done } = run(["-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", file], "pipe");
      for (let f = from; f < to; f++) {
        await seek(page, (f * 1000) / fps);
        if (!p.stdin.write(await page.screenshot({ type: "jpeg", quality: 95 }))) await new Promise((r) => p.stdin.once("drain", r));
      }
      p.stdin.end();
      await done;
      return file;
    }));
    writeFileSync(join(dir, "list.txt"), parts.map((f) => `file '${f}'`).join("\n"));
    await run(["-f", "concat", "-safe", "0", "-i", join(dir, "list.txt"), "-c", "copy", "-movflags", "+faststart", out]).done;
    rmSync(dir, { recursive: true });
    console.log(`${out}: ${total} frames at ${fps} fps`);
  }
} finally {
  await browser.close();
}
