// Smoke test for what personas may click (local Chromium and a local fake site, no Claude/Daytona).
// Requires: npx playwright install chromium
import { chromium } from "playwright-core";
import { snapshot, guardContext, robustClick } from "@/lib/agents/persona-agent";

const form = (action: string, label: string, fields = "", attrs = "") =>
  `<form method="post" action="${action}" ${attrs}><input type="hidden" name="csrf" value="x">${fields}<button>${label}</button></form>`;

const HOME = [
  form("/demo", "Try a demo resort"),
  form("/slow-demo", "Slow demo"),
  form("/cart/add", "Add to cart", `<input type="number" name="qty" value="1">`),
  form("/find", "Go", `<input type="search" name="q" value="ski">`),
  form("/go-offsite", "Demo via partner"),
  form("/demo-request", "Book a demo"),
  form("/register", "Open demo", `<input type="email" name="email" value="a@b.co">`),
  form("/items/1", "Preview", `<input type="hidden" name="_method" value="delete">`),
  form("/x", "Weiter"),
  form("/tab", "Demo in tab", "", `target="_blank"`),
  `<button onclick="fetch('/api/order',{method:'POST'})">Place order</button>`,
  `<button onclick="location.href='https://other.example/'">Partner site</button>`,
  `<button onclick="document.body.append('changed')">Plain button</button>`,
].join("\n");

/** Every common way sites build a checkbox: each must be listed by its label, and clicking must tick it. */
const TICKS: [kind: string, html: string][] = [
  ["native", `<input type="checkbox" id="t"><label for="t">I agree to the <a href="/terms">Terms</a></label>`],
  ["wrapped", `<label><input type="checkbox">I agree to the <a href="/terms">Terms</a></label>`],
  ["hidden behind a styled box", `<label><input type="checkbox" style="position:absolute;opacity:0;width:0;height:0"><i style="display:inline-block;width:16px;height:16px;border:1px solid"></i>I agree to the <a href="/terms">Terms</a></label>`],
  ["role=checkbox with a hidden input", `<span role="checkbox" tabindex="0" aria-checked="false" style="display:inline-block;width:16px;height:16px;border:1px solid" onclick="this.setAttribute('aria-checked', this.getAttribute('aria-checked') !== 'true')"></span><input id="t" type="checkbox" aria-hidden="true" style="position:fixed;width:1px;height:1px"><label for="t">I agree to the Terms</label>`],
  ["role=switch", `<button role="switch" aria-checked="false" aria-label="I agree to the Terms" onclick="this.setAttribute('aria-checked','true')"></button>`],
];

const CASES: [label: string, sent: string | null, endsAt: string, note: RegExp | null][] = [
  ["Try a demo resort", "/demo", "/done", null],
  ["Slow demo", "/slow-demo", "/done", null],
  ["Add to cart", "/cart/add", "/done", null],
  ["Go", "/find", "/done", null],
  ["Demo via partner", "/go-offsite", "/", /another site/],
  ["Book a demo", null, "/", /held it back/],
  ["Open demo", null, "/", /held it back/],
  ["Preview", null, "/", /held it back/],
  ["Weiter", null, "/", /held it back/],
  ["Demo in tab", null, "/", /held it back/],
  ["Place order", null, "/", /on purpose/],
  ["Partner site", null, "/", /another site/],
  ["Plain button", null, "/", null],
];

async function main() {
  const { createServer } = await import("node:http");
  // Each case gets its own hostname, so they can all run at once.
  const posts: Record<string, string[]> = {};
  const server = createServer((req, res) => {
    const path = req.url ?? "/";
    // Acts as the browser's proxy for http://, so any hostname reaches it.
    const { pathname, hostname } = new URL(path, "http://unknown.example");
    if (req.method === "POST") {
      (posts[hostname] ??= []).push(pathname);
      const to = pathname === "/go-offsite" ? "http://other.example/" : "/done";
      setTimeout(() => res.writeHead(303, { location: to }).end(), pathname === "/slow-demo" ? 3000 : 0);
      return;
    }
    res.writeHead(200, { "content-type": "text/html" }).end(hostname.startsWith("shop") && pathname === "/" ? HOME : `<p>${hostname}${pathname}</p>`);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  const browser = await chromium.launch({ proxy: { server: `http://127.0.0.1:${port}` } });
  let failed = 0;
  await Promise.all(CASES.map(async ([label, sent, endsAt, note], i) => {
    const domain = `shop${i}.example`;
    const site = `http://${domain}`;
    const context = await browser.newContext();
    const guard = await guardContext(context, domain);
    const page = await context.newPage();
    await page.goto(site);
    const el = (await snapshot(page)).elements.find((e) => e.text === label);
    const got = el ? await robustClick(page, el, domain, guard) : { note: "NOT LISTED" };
    const seen = (posts[domain] ?? []).join();
    const ok = (seen || null) === sent && page.url() === `${site}${endsAt}` && (note ? note.test(got.note ?? "") : got.note === null) && guard.allowPost === null;
    if (!ok) failed++;
    console.log(ok ? "ok  " : "FAIL", label, "| sent:", seen || "-", "| at:", page.url(), "|", got.note ?? "-");
    await context.close();
  }));
  await Promise.all(TICKS.map(async ([kind, html]) => {
    const page = await (await browser.newContext()).newPage();
    await page.setContent(`${html}<label for="n">Full name</label><input id="n" required>`);
    const find = async () => (await snapshot(page)).elements.filter((e) => e.text.startsWith("I agree to the Terms"));
    const before = await find();
    const name = (await snapshot(page)).elements.find((e) => e.text === "Full name");
    const { note } = before[0] ? await robustClick(page, before[0], "shop.example") : { note: "NOT LISTED" };
    const after = await find();
    const ok = before.length === 1 && before[0].state === "not checked" && after[0]?.state === "checked" && note === null && name?.state === "required";
    if (!ok) failed++;
    console.log(ok ? "ok  " : "FAIL", "checkbox:", kind, "|", before.map((e) => e.state).join(), "→", after.map((e) => e.state).join(), "|", note ?? "-");
  }));
  await browser.close();
  server.close();
  if (failed) throw new Error(`${failed} case(s) failed`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
