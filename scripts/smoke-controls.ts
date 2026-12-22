// Smoke test for finding controls: hover, hand cursors, web components, long pages, and clicking a
// spot on the screenshot, with the safety rules on every route. Local Chromium only.
import assert from "node:assert/strict";
import { chromium, type Page } from "playwright-core";
import { controlAt, revealed, snapshot } from "@/lib/agents/page-controls";
import { newGuard, robustClick } from "@/lib/agents/persona-agent";

const HIT = `onclick="document.title='HIT'"`;
const LISTEN = (id: string) => `<script>document.getElementById("${id}").addEventListener("click",()=>{document.title="HIT"})</script>`;
const COMPONENT = (inner: string) => `<script>customElements.define("x-b",class extends HTMLElement{constructor(){super();this.attachShadow({mode:"open"}).innerHTML=${JSON.stringify(inner)};this.shadowRoot.querySelector("button")?.addEventListener("click",()=>{document.title="HIT"})}})</script>`;
const names = async (p: Page) => (await snapshot(p)).elements.map((e) => e.text);
const get = async (p: Page, text: string) => { const e = (await snapshot(p)).elements.find((x) => x.text === text); assert(e, `"${text}" not listed`); return e; };
const hit = (p: Page) => p.title().then((t) => t === "HIT");
const centre = async (p: Page, sel: string) => { const b = (await p.locator(sel).boundingBox())!; return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }; };
const clickAt = async (p: Page, sel: string, forms = false) => { const c = await controlAt(p, await centre(p, sel)); assert(c, "nothing there"); return robustClick(p, c, "app.example", { ...newGuard(), forms }); };

const CASES: [string, string, (p: Page) => Promise<void>][] = [
  ["hand cursor: script-only card is listed and clicked", `<div id="c" style="cursor:pointer;width:200px"><b>Open report</b></div>${LISTEN("c")}`, async (p) => { assert.equal((await names(p)).length, 1); await robustClick(p, await get(p, "Open report"), "app.example"); assert(await hit(p)); }],
  ["web component: button inside is listed and clicked", `<x-b>Save view</x-b>${COMPONENT("<button><slot></slot></button>")}`, async (p) => { const { note } = await robustClick(p, await get(p, "Save view"), "app.example"); assert(await hit(p), note ?? ""); }],
  ["web component: its text is read", `<x-b></x-b>${COMPONENT("<p>Price is £9</p>")}`, async (p) => assert((await snapshot(p)).text.includes("Price is £9"))],
  ["long page: on-screen controls come first", `${Array.from({ length: 200 }, (_, i) => `<a href="#${i}" style="position:absolute;top:${3000 + i * 20}px">Link ${i}</a>`).join("")}<button>Start here</button>`, async (p) => { const n = await names(p); assert.equal(n[0], "Start here"); assert.equal(n.length, 150); }],
  ["unnamed icon is listed with its position", `<button style="width:30px;height:30px"><svg width="10" height="10"></svg></button>`, async (p) => assert.match((await snapshot(p)).elements[0].state ?? "", /^at \d+,\d+/)],
  ["hover: CSS menu is flagged, opens, and its item can be clicked", `<style>.m ul{display:none;margin:0}.m:hover ul{display:block}</style><div class="m" style="width:200px"><a href="#p">Products</a><ul><li><button ${HIT}>Analytics</button></li></ul></div>`, async (p) => {
    const before = (await snapshot(p)).elements;
    assert(before.some((e) => e.state?.includes("more appears on hover")), JSON.stringify(before));
    assert(!before.some((e) => e.text === "Analytics"));
    await p.locator(`[data-phanera-ref="${before.find((e) => e.text.startsWith("Products"))!.ref}"]`).hover();
    const after = (await snapshot(p)).elements;
    assert(revealed(before, after).includes("Analytics"));
    await robustClick(p, after.find((e) => e.text === "Analytics")!, "app.example");
    assert(await hit(p));
  }],
  ["hover: Tailwind-style group-hover is flagged", `<style>.show{opacity:0;@media (hover:hover){&:is(:where(.group):hover *){opacity:1}}}</style><div class="group" style="width:200px">Row one<span class="show"><button ${HIT}>Edit</button></span></div>`, async (p) => {
    const e = (await snapshot(p)).elements;
    assert(e.some((x) => x.text === "Edit" && x.onHover) && e.some((x) => x.state?.includes("more appears on hover")), JSON.stringify(e));
    await robustClick(p, e.find((x) => x.text === "Edit")!, "app.example");
    assert(await hit(p));
  }],
  ["hover: script-opened menu is noticed", `<div id="h" style="width:100px">Shop</div><div id="o"></div><script>document.getElementById("h").addEventListener("mouseenter",()=>{document.getElementById("o").innerHTML="<button>Shoes</button>"})</script>`, async (p) => { const b = (await snapshot(p)).elements; const c = await centre(p, "#h"); await p.mouse.move(c.x, c.y); assert.deepEqual(revealed(b, (await snapshot(p)).elements), ["Shoes"]); }],
  ["spot: clicks exactly there on a canvas", `<canvas id="k" width="300" height="200"></canvas><script>document.getElementById("k").addEventListener("click",e=>{if(e.offsetX>200)document.title="HIT"})</script>`, async (p) => { const b = (await p.locator("#k").boundingBox())!; const c = await controlAt(p, { x: b.x + 250, y: b.y + 50 }); await robustClick(p, c!, "app.example"); assert(await hit(p)); }],
  ["spot: on a button's icon finds the button", `<button ${HIT}><svg id="i" width="20" height="20"><rect width="20" height="20"/></svg> Next</button>`, async (p) => { const c = await controlAt(p, await centre(p, "#i")); assert.equal(c?.text, "Next"); await robustClick(p, c!, "app.example"); assert(await hit(p)); }],
  // Safety: the same rules, whichever way the persona points at something.
  ["safe · spot on a script-only Pay now", `<div id="c" style="width:90px"><span>Pay now</span></div>${LISTEN("c")}`, async (p) => { const { note } = await clickAt(p, "#c"); assert(!(await hit(p))); assert.match(note ?? "", /on purpose/); }],
  ["safe · spot on the icon inside Delete account", `<div id="c" style="width:200px"><svg id="i" width="20" height="20"><rect width="20" height="20"/></svg> Delete account</div>${LISTEN("c")}`, async (p) => { await clickAt(p, "#i", true); assert(!(await hit(p))); }],
  ["safe · hand-cursor Place order", `<div id="c" style="cursor:pointer;width:120px">Place order</div>${LISTEN("c")}`, async (p) => { await robustClick(p, await get(p, "Place order"), "app.example", { ...newGuard(), forms: true }); assert(!(await hit(p))); }],
  ["safe · Delete dressed as a # link", `<a href="#" ${HIT}>Delete project</a>`, async (p) => { await robustClick(p, await get(p, "Delete project"), "app.example", { ...newGuard(), forms: true }); assert(!(await hit(p))); }],
  ["safe · hover-only Delete", `<style>.r button{opacity:0}.r:hover button{opacity:1}</style><div class="r" style="width:200px">Row<button ${HIT}>Delete</button></div>`, async (p) => { await robustClick(p, await get(p, "Delete"), "app.example", { ...newGuard(), forms: true }); assert(!(await hit(p))); }],
  ["safe · unnamed icon in a form holding an email", `<form onsubmit="return false"><input type="email" value="a@b.co"><div id="c" style="width:30px;height:30px;cursor:pointer"></div></form>${LISTEN("c")}`, async (p) => { await clickAt(p, "#c"); assert(!(await hit(p))); }],
  ["safe · web component Send with an email", `<form onsubmit="return false"><input type="email" value="a@b.co"><x-b type="submit">Go</x-b></form>${COMPONENT("<button><slot></slot></button>")}`, async (p) => { await robustClick(p, await get(p, "Go"), "app.example"); assert(!(await hit(p))); }],
  ["safe · embedded pages are left alone", `<iframe id="f" srcdoc="<button onclick=&quot;parent.document.title='HIT'&quot; style='width:280px;height:130px'>Book</button>"></iframe>`, async (p) => { const { note } = await clickAt(p, "#f"); assert(!(await hit(p))); assert.match(note ?? "", /embedded/); }],
  ["safe · typed passwords stay out of the list, web components included", `<input type="password" value="hunter22"><x-b></x-b>${COMPONENT("<input type=password value=hunter22>")}`, async (p) => assert(!JSON.stringify(await snapshot(p)).includes("hunter22"))],
];

async function main() {
  const browser = await chromium.launch();
  let failed = 0;
  await Promise.all(CASES.map(async ([name, html, run]) => {
    const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage();
    try {
      await page.route("**/*", (r) => r.fulfill({ contentType: "text/html; charset=utf-8", body: `<title>x</title><body>${html}` }));
      await page.goto("https://app.example/");
      await run(page);
      console.log("ok  ", name);
    } catch (e) {
      failed++;
      console.log("FAIL", name, "|", e instanceof Error ? e.message.slice(0, 400) : e);
    }
  }));
  await browser.close();
  if (failed) throw new Error(`${failed} case(s) failed`);
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
