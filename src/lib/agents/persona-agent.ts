import "server-only";
import type { Browser, BrowserContext, Locator, Page } from "playwright-core";
import { isIP } from "node:net";
import type Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateStructured } from "@/lib/claude/client";
import { browserAgentPrompt } from "@/lib/claude/prompts";
import { AgentStepSchema, type Persona } from "@/lib/claude/schemas";
import { isSameSite } from "@/lib/validation/url";
import { assertPublicUrl, isInternalHostname, isPrivateAddress } from "@/lib/validation/network";
import { isDestructiveUrl, isFinalAction, judgeForm, MAX_SUBMISSIONS, readField, readForm } from "@/lib/agents/click-safety";
import { fillPlaceholders, redactor, type CustomInstructions } from "@/lib/agents/custom-instructions";
import { env } from "@/lib/env";
import type { TestMode } from "@/lib/tests/mode";

export type AgentRunConfig = {
  sessionId: string;
  userId: string;
  startUrl: string;
  allowedDomain: string;
  persona: Persona;
  testGoal: string;
  mode?: TestMode;
  maxActions: number;
  maxDurationMs: number;
  screenshots: "key" | "all";
  /** The owner's own instructions and form details; also what allows personas to send forms. */
  custom?: CustomInstructions | null;
  /** Aborted when the user stops the test. */
  signal?: AbortSignal;
};

export type RecordedStep = {
  step: number;
  action: string;
  target: string | null;
  url: string;
  result: string;
  reasoning: string | null;
  /** What the agent saw on the page before acting (shown in the journey graph). */
  observation?: string | null;
  screenshotPath: string | null;
  error: string | null;
};

export type AgentRunResult = {
  /** "interrupted": the worker died mid-session; the run was rebuilt from its recorded steps. */
  ending: "finished" | "gave_up" | "action_limit" | "time_limit" | "stopped" | "interrupted" | "error";
  finalReport: string | null;
  steps: RecordedStep[];
  durationMs: number;
  screenshots: { step: number; path: string; jpeg: Buffer }[];
};

type Element = { ref: number; tag: string; role: string; text: string; href: string | null; newTab: boolean; type: string | null; inView: boolean;
  /** What the control is set to: "checked", "not checked", "required", "contains …". */
  state?: string;
  /** A real checkbox or radio hidden behind a styled one; clicked through the page, not the mouse. */
  concealed?: boolean };

const DEVICES = {
  desktop: { viewport: { width: 1366, height: 860 }, isMobile: false, hasTouch: false, userAgent: undefined },
  mobile: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  },
} as const;

/** Tags visible interactive elements with data-phanera-ref and returns a compact list. */
export async function snapshot(page: Page): Promise<{ elements: Element[]; text: string; title: string }> {
  return page.evaluate(() => {
    document.querySelectorAll("[data-phanera-ref]").forEach((el) => el.removeAttribute("data-phanera-ref"));
    const sel =
      'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=checkbox], [role=radio], [role=switch], [role=combobox], [role=option], [role=textbox], [role=searchbox], [role=slider], [role=spinbutton], [contenteditable=true], [contenteditable=""], [onclick]';
    const out: Element[] = [];
    let ref = 1;
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      let r = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      const input = el as HTMLInputElement;
      const native = /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
      const labels = Array.from(input.labels ?? []);
      const tick = el.tagName === "INPUT" && /^(checkbox|radio)$/.test(input.type);
      let concealed = false;
      if (r.width < 2 || r.height < 2 || style.visibility === "hidden" || style.display === "none" || (tick && style.opacity === "0")) {
        // Styled checkboxes hide the real one and draw their own: list it if its label is visible.
        // aria-hidden means a proper role=checkbox stands in for it, and that is listed instead.
        const shown = tick && el.getAttribute("aria-hidden") !== "true" ? labels.find((l) => l.getBoundingClientRect().height > 2 && getComputedStyle(l).visibility !== "hidden") : undefined;
        if (!shown) continue;
        r = shown.getBoundingClientRect();
        concealed = true;
      }
      // A custom checkbox can leave its label pointing at the hidden input next to it.
      const near = [el.previousElementSibling, el.nextElementSibling].flatMap((s) => (s instanceof HTMLInputElement ? Array.from(s.labels ?? []) : []));
      const label = (labels.length ? labels : /^(checkbox|radio|switch)$/.test(el.getAttribute("role") || "") ? near : []).map((l) => l.innerText).join(" ").trim();
      // Image-only links and buttons (store badges, logos, icons) have no innerText: name them
      // the way a screen reader would, or they vanish from the list and get reported as unclickable.
      const labelledBy = (el.getAttribute("aria-labelledby") || "")
        .split(/\s+/)
        .map((id) => (id ? document.getElementById(id)?.innerText : ""))
        .join(" ");
      const imageName = Array.from(el.querySelectorAll("img[alt], [role=img][aria-label], svg title"))
        .map((n) => n.getAttribute("alt") || n.getAttribute("aria-label") || n.textContent || "")
        .join(" ");
      const text = (el.getAttribute("aria-label") || labelledBy.trim() || label || el.innerText || imageName || (el as HTMLInputElement).placeholder || el.getAttribute("title") || (el.getAttribute("type") === "password" ? "" : (el as HTMLInputElement).value) || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80);
      const role = el.getAttribute("role") || "";
      if (!text && !native && !/^(checkbox|radio|switch|combobox|textbox|searchbox|slider|spinbutton)$/.test(role) && !el.isContentEditable) continue;
      const state: string[] = [];
      const on = tick ? String(input.checked) : el.getAttribute("aria-checked");
      if (on) state.push(on === "true" ? "checked" : on === "mixed" ? "partly checked" : "not checked");
      if ((native && input.required) || el.getAttribute("aria-required") === "true") state.push("required");
      if (el.tagName === "SELECT") state.push(`selected: ${((el as unknown as HTMLSelectElement).selectedOptions[0]?.text ?? "").slice(0, 40)}`);
      else if (native && !tick && !/^(submit|button|reset|image|file)$/.test(input.type) && input.value) state.push(input.type === "password" ? "filled in" : `contains: ${input.value.slice(0, 40)}`);
      if ((native && input.disabled) || el.getAttribute("aria-disabled") === "true") state.push("disabled");
      el.setAttribute("data-phanera-ref", String(ref));
      out.push({
        ref,
        tag: el.tagName.toLowerCase(),
        role,
        text,
        state: state.join(", ") || undefined,
        concealed: concealed || undefined,
        href: el instanceof HTMLAnchorElement ? el.href : null,
        newTab: el instanceof HTMLAnchorElement && el.target === "_blank",
        type: el.getAttribute("type"),
        inView: r.bottom > 0 && r.top < window.innerHeight,
      });
      ref++;
      if (ref > 150) break;
    }
    return { elements: out, text: document.body.innerText.replace(/\s+/g, " ").slice(0, 3500), title: document.title };
  });
}

/** Message used when our browser automation (not the website) fails to act on an element. */
export const TOOLING_PREFIX = "Agent tooling:";

/**
 * Finds the element the agent chose. The ref attribute can vanish if the site re-renders
 * between our snapshot and the action (common with React and similar), so fall back to
 * the element's role and accessible name.
 */
async function resolve(page: Page, el: Element): Promise<Locator | null> {
  const byRef = page.locator(`[data-phanera-ref="${el.ref}"]`).first();
  if (await byRef.count().catch(() => 0)) return byRef;
  const name = el.text.slice(0, 60);
  if (!name) return null;
  const role = el.role || (el.tag === "a" ? "link" : el.tag === "button" || el.tag === "summary" ? "button" : "");
  const candidates = [
    role ? page.getByRole(role as Parameters<Page["getByRole"]>[0], { name, exact: false }) : null,
    page.getByText(name, { exact: false }),
  ].filter((l): l is Locator => l !== null);
  for (const l of candidates) if (await l.first().count().catch(() => 0)) return l.first();
  return null;
}

/** Changes whenever the visible page does: URL, visible text (hashed, so a carousel's "2/136" → "3/136" counts), height, open widgets. */
const pageFingerprint = (page: Page) =>
  page
    .evaluate(() => {
      const text = document.body.innerText;
      let h = 0;
      for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
      return `${location.href}|${h}|${document.body.scrollHeight}|${document.querySelectorAll("[aria-expanded=true],[open]").length}|${document.querySelectorAll(":checked,[aria-checked=true],[aria-selected=true],[aria-pressed=true]").length}`;
    })
    .catch(() => "");

/**
 * True if hovering the element changes the page (a hover menu or dropdown). Clicking such a
 * control often toggles it straight back closed, which otherwise looks like "nothing changed".
 * Leaves the pointer over the element, so the opened menu is visible for the next step.
 */
async function opensOnHover(page: Page, loc: Locator) {
  await page.mouse.move(0, 0).catch(() => {});
  await page.waitForTimeout(400);
  const before = await pageFingerprint(page);
  await loc.hover({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(700);
  const after = await pageFingerprint(page);
  return Boolean(before && after && before !== after);
}

/** If something else sits on top of the element's centre (banner, overlay), describe it. */
const coveredBy = (loc: Locator) =>
  loc
    .evaluate((n) => {
      const r = n.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!top || n.contains(top) || top.contains(n)) return null;
      const id = top.id ? `#${top.id}` : "";
      const cls = typeof top.className === "string" && top.className.trim() ? `.${top.className.trim().split(/\s+/).slice(0, 2).join(".")}` : "";
      const text = (top as HTMLElement).innerText?.replace(/\s+/g, " ").trim().slice(0, 60);
      return `<${top.tagName.toLowerCase()}${id}${cls}>${text ? ` "${text}"` : ""}`;
    }, undefined, { timeout: 3000 })
    .catch(() => null);

/**
 * Clicks like a person would, but tolerant of automation quirks. A normal click first; if
 * that fails, either another element covers the control (reported, since a person would hit
 * the cover too) or it is still animating (forced click). A DOM click and, for links, opening
 * the href come last. Only if all fail is it reported, and as a tooling problem.
 * Also notes when a click "worked" but nothing on the page changed: a real UX signal.
 */
export async function robustClick(page: Page, el: Element, allowedDomain: string, guard: Guard = newGuard()): Promise<{ note: string | null }> {
  // Links to other sites can't be followed (the test is locked to one site) and new tabs aren't
  // watched, so both used to look like "nothing changed" and got reported as dead links.
  if (el.href && /^https?:/.test(el.href)) {
    if (!isSameSite(el.href, allowedDomain)) {
      return { note: `This link goes to another site (${new URL(el.href).hostname}). The link works, but the test stays on ${allowedDomain}, so it was not followed.` };
    }
    if (el.newTab) {
      await page.goto(el.href, { waitUntil: "domcontentloaded", timeout: 20_000 });
      return { note: "This link opens in a new tab; it was followed here instead." };
    }
  }
  const loc = await resolve(page, el);
  if (!loc) throw new Error(`${TOOLING_PREFIX} the element "${el.text}" could not be found again (the page re-rendered). This is not evidence of a website problem.`);
  if (guard.forms && el.href && isDestructiveUrl(el.href)) return { note: blockedNote({ kind: "form" }, allowedDomain) };
  if (!el.href && isFinalAction(el.text, guard.forms)) {
    return { note: `${TOOLING_PREFIX} "${el.text}" completes a real order or deletes something, so the test stopped here on purpose without pressing it. The control is not broken.` };
  }
  const startUrl = page.url();
  guard.blocked = null;
  guard.allowPost = null;
  let verdict: ReturnType<typeof judgeForm>;
  let form: Awaited<ReturnType<typeof readForm>> = null;
  try {
    form = await readForm(loc);
    verdict = judgeForm(form, guard.forms);
  } catch {
    verdict = el.href ? "ok" : "hold"; // can't tell what it would send
  }
  if (verdict === "hold") return { note: blockedNote({ kind: "form" }, allowedDomain) };
  if (guard.forms && (verdict === "post" || verdict === "send") && ++guard.submissions > MAX_SUBMISSIONS) {
    return { note: `${TOOLING_PREFIX} this persona already sent ${MAX_SUBMISSIONS} forms, the most one persona may send in a test. The control is not broken.` };
  }
  if (verdict === "post") guard.allowPost = withoutHash(form!.action);
  // Listen before clicking: the form's page can take a while to come back.
  const posted = guard.allowPost ? page.waitForEvent("framenavigated", { predicate: (f) => f === page.mainFrame(), timeout: 15_000 }).catch(() => null) : null;
  await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
  const before = await pageFingerprint(page);
  const domClick = () => loc.evaluate((n) => (n as HTMLElement).click(), undefined, { timeout: 3000 });

  let used: string | null = null;
  let cover: string | null = null;
  let popup: Page | null = null;
  const onPopup = (p: Page) => (popup = p);
  page.on("popup", onPopup);
  try {
    if (el.concealed) await domClick();
    else await loc.click({ timeout: 4000 });
    used = "click";
  } catch {
    cover = await coveredBy(loc);
    // Covered: a forced mouse click would just hit the cover, so click the control directly.
    const fallbacks: [string, () => Promise<unknown>][] = cover
      ? [["DOM click", domClick]]
      : [["forced click", () => loc.click({ timeout: 3000, force: true })], ["DOM click", domClick]];
    for (const [label, act] of fallbacks) {
      try {
        await act();
        used = label;
        break;
      } catch {
        /* try the next strategy */
      }
    }
  }
  if (!used && el.href && el.href.startsWith("http")) {
    await page.goto(el.href, { waitUntil: "domcontentloaded", timeout: 20_000 });
    used = "opened link";
  }
  if (!used) {
    page.off("popup", onPopup);
    guard.allowPost = null;
    throw new Error(`${TOOLING_PREFIX} could not click "${el.text}" (automation timed out). This is not evidence of a website problem.`);
  }
  await page.waitForTimeout(800);
  page.off("popup", onPopup);
  // The guard clears the permit when it lets the form through, so null here means it was sent.
  if (posted && guard.allowPost === null) {
    await posted;
    await page.waitForLoadState("domcontentloaded", { timeout: 8000 }).catch(() => {});
  }
  guard.allowPost = null;
  const opened = popup as Page | null;
  if (opened) {
    const url = opened.url();
    await opened.close().catch(() => {});
    if (guard.blocked) return { note: blockedNote(guard.blocked, allowedDomain) };
    if (/^https?:/.test(url) && isSameSite(url, allowedDomain)) {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20_000 });
      return { note: "This control opened a new tab; it was followed here instead." };
    }
    return { note: "This control opened a new tab (another site or a blank page); the test stays on this site, so it was not followed. That is not a broken control." };
  }
  if (guard.blocked) return { note: blockedNote(guard.blocked, allowedDomain) };
  // A server redirect can still land on another site (the guard only sees the first address).
  const landed = page.url();
  if (/^https?:/.test(landed) && !isSameSite(landed, allowedDomain) && isSameSite(startUrl, allowedDomain)) {
    await page.goto(startUrl, { waitUntil: "domcontentloaded", timeout: 20_000 });
    return { note: blockedNote({ kind: "offsite", host: new URL(landed).hostname }, allowedDomain) };
  }
  const after = await pageFingerprint(page);
  const unchanged = before && after && before === after;
  if (cover) return { note: `The control was covered by another element ${cover}; a visitor clicking it would hit that instead.${unchanged ? " Clicking it directly also changed nothing." : ""}` };
  if (unchanged && (await opensOnHover(page, loc))) return { note: "This control opens on hover rather than click; hovering it showed its content (now open)." };
  if (unchanged) return { note: "Clicked, but nothing on the page visibly changed." };
  return { note: null };
}

/** Shared between the route guard and the click: one permitted form post, and what was last held back. */
export type Guard = {
  /** Address one harmless form may post to; used up by the first post. */
  allowPost: string | null;
  blocked: { kind: "offsite"; host: string } | { kind: "form" } | null;
  /** True when the owner's instructions allow sending forms. */
  forms: boolean;
  submissions: number;
};

export const newGuard = (): Guard => ({ allowPost: null, blocked: null, forms: false, submissions: 0 });

const withoutHash = (url: string) => url.split("#")[0];

/** Marked as tooling, so the reviewer and the report never call the control broken. */
const blockedNote = (b: NonNullable<Guard["blocked"]>, domain: string) =>
  b.kind === "offsite"
    ? `${TOOLING_PREFIX} this goes to another site (${b.host}). The test stays on ${domain}, so it was not followed. The control is not broken.`
    : `${TOOLING_PREFIX} this submits a form that could change data on the site, so the test held it back on purpose. The control is not broken; what happens after it was not tested.`;

export async function guardContext(context: BrowserContext, domain: string): Promise<Guard> {
  const guard = newGuard();
  // An error thrown in a route handler escapes Playwright and crashes the whole worker
  // process (every test running in it), so this handler must never throw.
  await context.route("**/*", async (route) => {
    try {
      const req = route.request();
      let u: URL;
      try {
        u = new URL(req.url());
      } catch {
        return await route.abort();
      }
      if (!/^(https?|data|blob):$/.test(u.protocol)) return await route.abort();
      if (req.isNavigationRequest()) {
        // req.frame() throws when the navigation starts before its frame exists: a link
        // opening a new tab (target=_blank, window.open). That is a top-level page too.
        let frame: ReturnType<typeof req.frame> | null = null;
        try {
          frame = req.frame();
        } catch {
          /* new tab: treat as a main-document navigation */
        }
        // Main-document navigations must stay on the target site and be read-only, apart from
        // the one harmless form the click just permitted. "aborted" keeps the current page;
        // "blockedbyclient" would replace it with a browser error page the site gets blamed for.
        if (!frame || frame.parentFrame() === null) {
          if (!isSameSite(u.toString(), domain)) {
            guard.blocked = { kind: "offsite", host: u.hostname };
            return await route.abort("aborted");
          }
          if (req.method() !== "GET") {
            const permitted = frame !== null && req.method() === "POST" && guard.allowPost === withoutHash(u.toString());
            if (!permitted) {
              guard.blocked = { kind: "form" };
              return await route.abort("aborted");
            }
            guard.allowPost = null;
          }
        }
      }
      // Requests the page makes itself (images, fetch, iframes) may go to other sites, but never
      // to private or internal addresses. Names that resolve inside are refused by the egress
      // proxy the local browser runs behind; loopback names skip that proxy, so check here too.
      const host = u.hostname.replace(/^\[|\]$/g, "");
      if (isInternalHostname(host) || (isIP(host) && isPrivateAddress(host))) return await route.abort("blockedbyclient");
      return await route.continue();
    } catch {
      // Page closed mid-request, or the route was already handled: nothing to do.
      await route.abort().catch(() => {});
    }
  });
  return guard;
}

function describeElements(elements: Element[]) {
  const inView = elements.filter((e) => e.inView);
  const rest = elements.filter((e) => !e.inView).slice(0, 60);
  const fmt = (e: Element) =>
    `[${e.ref}] <${e.tag}${e.type ? ` type=${e.type}` : ""}${e.role ? ` role=${e.role}` : ""}> ${e.text || "(no label)"}${e.state ? ` (${e.state})` : ""}${e.href ? ` → ${e.href}` : ""}${e.newTab ? " (new tab)" : ""}`;
  return `In viewport:\n${inView.map(fmt).join("\n") || "(none)"}\n\nElsewhere on page:\n${rest.map(fmt).join("\n") || "(none)"}`;
}

class StepTimeoutError extends Error {}

/** Rejects if `p` takes longer than `ms`, so one hung call can't freeze the whole session. */
function within<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([
    p.finally(() => clearTimeout(t)),
    new Promise<never>((_, reject) => {
      t = setTimeout(() => reject(new StepTimeoutError(`${what} took longer than ${Math.round(ms / 1000)}s`)), ms);
    }),
  ]);
}

/** Time limits for each kind of slow operation. */
const LIMIT = { snapshot: 15_000, screenshot: 10_000, record: 20_000, decide: 75_000 };

export async function runPersonaAgent(browser: Browser, cfg: AgentRunConfig): Promise<AgentRunResult> {
  const db = createAdminClient();
  const started = Date.now();
  const device = DEVICES[cfg.persona.device] ?? DEVICES.desktop;
  const context = await browser.newContext({
    viewport: device.viewport,
    isMobile: device.isMobile,
    hasTouch: device.hasTouch,
    userAgent: device.userAgent,
    acceptDownloads: false,
    javaScriptEnabled: true,
    serviceWorkers: "block",
  });
  const guard = await guardContext(context, cfg.allowedDomain);
  const fields = cfg.custom?.fields ?? [];
  const secrets = fields.filter((f) => f.secret).map((f) => f.value);
  guard.forms = Boolean(cfg.custom);
  /** Everything saved, logged or shown to the model goes through this, in case the site echoes a password. */
  const redact = redactor(fields);
  let typedSecret = false;
  const page = await context.newPage();
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  // Last line of defence: if the session overruns its budget (or the user stops the test),
  // close the tab so any in-flight browser call fails instead of hanging forever.
  let killed: "time" | "stopped" | null = null;
  const kill = (why: "time" | "stopped") => {
    killed ??= why;
    context.close().catch(() => {});
  };
  const watchdog = setTimeout(() => kill("time"), cfg.maxDurationMs + 60_000);
  const onAbort = () => kill("stopped");
  cfg.signal?.addEventListener("abort", onAbort, { once: true });
  const shoot = async () => {
    // "Show password" turns the box into plain text, and a site can print the password: cover both.
    if (typedSecret) {
      const marked = await page
        .evaluate((values) => {
          for (const i of Array.from(document.querySelectorAll<HTMLInputElement>("input, textarea")))
            i.toggleAttribute("data-phanera-secret", i.type !== "password" && values.some((v) => i.value.includes(v)));
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let t = walker.nextNode(); t; t = walker.nextNode())
            if (values.some((v) => t!.nodeValue!.includes(v))) t.parentElement?.setAttribute("data-phanera-secret", "");
          return true;
        }, secrets)
        .catch(() => false);
      if (!marked) return null;
    }
    return takeShot();
  };
  const takeShot = () => within(page.screenshot({ type: "jpeg", quality: 60, timeout: LIMIT.screenshot, mask: [page.locator("[data-phanera-secret]")], maskColor: "#888888" }), LIMIT.screenshot + 2000, "Screenshot").catch(() => null);

  const steps: RecordedStep[] = [];
  const screenshots: AgentRunResult["screenshots"] = [];
  let ending: AgentRunResult["ending"] = "action_limit";
  let finalReport: string | null = null;
  let lastUrl = "";

  const record = async (raw: Omit<RecordedStep, "screenshotPath">, jpeg: Buffer | null, forceShot = false) => {
    const clean = (v: string | null | undefined) => (v ? redact(v) : v ?? null);
    const s = { ...raw, target: clean(raw.target), url: redact(raw.url), result: redact(raw.result), reasoning: clean(raw.reasoning), observation: clean(raw.observation), error: clean(raw.error) };
    let screenshotPath: string | null = null;
    const keyStep = s.step === 0 || s.url !== lastUrl || s.error || forceShot;
    if (jpeg && (cfg.screenshots === "all" || keyStep)) {
      screenshotPath = `${cfg.userId}/${cfg.sessionId}/${String(s.step).padStart(3, "0")}.jpg`;
      const { error } = await db.storage.from("evidence").upload(screenshotPath, jpeg, { contentType: "image/jpeg", upsert: true });
      if (error) screenshotPath = null;
      else screenshots.push({ step: s.step, path: screenshotPath, jpeg });
    }
    lastUrl = s.url;
    const full = { ...s, screenshotPath };
    steps.push(full);
    const row = {
      session_id: cfg.sessionId,
      user_id: cfg.userId,
      step: s.step,
      action: s.action,
      target: s.target,
      url: s.url,
      result: s.result,
      reasoning: s.reasoning,
      screenshot_path: screenshotPath,
      error: s.error,
    };
    const { error: insertError } = await db.from("session_events").insert({ ...row, observation: s.observation ?? null });
    // Databases without the observation column (migration not yet applied) still record the step.
    if (insertError && /observation/i.test(insertError.message)) await db.from("session_events").insert(row);
  };

  const recordSafely = (s: Omit<RecordedStep, "screenshotPath">, jpeg: Buffer | null, forceShot = false) =>
    within(record(s, jpeg, forceShot), LIMIT.record, "Saving the step");

  // One line per step in the worker logs, so slow phases are easy to spot.
  const tag = `[agent ${cfg.sessionId.slice(0, 8)} ${cfg.persona.name}]`;
  const timer = () => {
    const t0 = Date.now();
    return () => Date.now() - t0;
  };

  const setActivity = (current_activity: string, action_count: number) =>
    db.from("sessions").update({ current_activity: redact(current_activity), action_count }).eq("id", cfg.sessionId);

  try {
    await assertPublicUrl(cfg.startUrl);
    await setActivity(`Opening ${cfg.startUrl}`, 0);
    let navError: string | null = null;
    const openTime = timer();
    try {
      const res = await page.goto(cfg.startUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
      if (res && res.status() >= 400) navError = `HTTP ${res.status()}`;
      await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    } catch (e) {
      navError = e instanceof Error ? e.message.split("\n")[0] : "Navigation failed";
    }
    const loadMs = openTime();
    const firstShot = await shoot();
    console.log(`${tag} opened ${cfg.startUrl} in ${loadMs}ms (+${openTime() - loadMs}ms screenshot)${navError ? ` · ${navError}` : ""}`);
    await recordSafely({ step: 0, action: "open", target: cfg.startUrl, url: page.url(), result: navError ? "error" : "loaded", reasoning: null, error: navError }, firstShot, true);
    if (navError && (page.url() === "about:blank" || page.url().startsWith("chrome-error:"))) {
      ending = "error";
      finalReport = `Could not load the starting page: ${navError}`;
      return { ending, finalReport, steps, durationMs: Date.now() - started, screenshots };
    }

    const history: string[] = [];
    const system = browserAgentPrompt.system({
      persona: cfg.persona,
      testGoal: cfg.testGoal,
      mode: cfg.mode,
      allowedDomain: cfg.allowedDomain,
      maxActions: cfg.maxActions,
      custom: cfg.custom ? { instructions: cfg.custom.instructions, fields: cfg.custom.fields.map((f) => ({ name: f.name, value: f.secret ? null : f.value })) } : null,
    });

    for (let i = 1; i <= cfg.maxActions; i++) {
      if (cfg.signal?.aborted) {
        ending = "stopped";
        break;
      }
      if (Date.now() - started > cfg.maxDurationMs) {
        ending = "time_limit";
        break;
      }
      const stepTime = timer();
      const snap = await within(snapshot(page), LIMIT.snapshot, "Reading the page").catch(() => ({ elements: [] as Element[], text: "", title: "" }));
      const shot = await shoot();
      const lookMs = stepTime();
      await setActivity(i === 1 ? "Reading the page" : `Thinking about step ${i}`, i - 1);
      // Logged before the slow phases (not only after), so a hang shows which phase it is in.
      console.log(`${tag} step ${i} deciding · looked in ${lookMs}ms`);

      const content: Anthropic.Beta.BetaContentBlockParam[] = [];
      if (shot) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: shot.toString("base64") } });
      content.push({
        type: "text",
        text: redact([
          `Action ${i} of ${cfg.maxActions}. Current URL: ${page.url()}  Title: ${snap.title}`,
          history.length ? `Your previous actions:\n${history.join("\n")}` : "This is your first action.",
          `<website_content>\nVisible text (truncated): ${snap.text}\n\nInteractive elements:\n${describeElements(snap.elements)}\n</website_content>`,
          "Choose your next action.",
        ].join("\n\n")),
      });

      const decision = await generateStructured({
        schema: AgentStepSchema,
        system,
        content,
        model: env.anthropicAgentModel(),
        effort: "low",
        maxTokens: 4000,
        // A step decision should take seconds; fail fast and retry once rather than wait minutes.
        timeoutMs: LIMIT.decide,
        maxRetries: 1,
        signal: cfg.signal,
      });
      const decideMs = stepTime() - lookMs;
      await setActivity(decision.progress_note, i);

      if (decision.action === "finish" || decision.action === "give_up") {
        ending = decision.action === "finish" ? "finished" : "gave_up";
        finalReport = redact(decision.final_report ?? decision.reasoning);
        await recordSafely({ step: i, action: decision.action, target: null, url: page.url(), result: finalReport ?? "", reasoning: decision.reasoning, observation: decision.observation, error: null }, shot, true);
        break;
      }

      const el = decision.element_ref != null ? snap.elements.find((e) => e.ref === decision.element_ref) : undefined;
      const locate = async () => {
        const l = el ? await resolve(page, el) : null;
        if (!l) throw new Error(el ? `${TOOLING_PREFIX} the element "${el.text}" could not be found again. This is not evidence of a website problem.` : "No element selected");
        return l;
      };
      const targetDesc = el ? `${el.tag} "${el.text}"` : decision.value;
      console.log(`${tag} step ${i} ${decision.action}${targetDesc ? ` ${String(targetDesc).slice(0, 60)}` : ""} · decided in ${decideMs}ms`);
      let result = "ok";
      let error: string | null = null;
      guard.blocked = null;
      try {
        switch (decision.action) {
          case "click": {
            if (!el) throw new Error("No element selected");
            const { note } = await robustClick(page, el, cfg.allowedDomain, guard);
            if (note) result = note;
            break;
          }
          case "hover": {
            const locator = await locate();
            await locator.hover({ timeout: 4000 });
            await page.waitForTimeout(600);
            break;
          }
          case "type": {
            const locator = await locate();
            const field = await readField(locator);
            if (field.card) throw new Error(`${TOOLING_PREFIX} payment details are never typed. This is not evidence of a website problem.`);
            const { value, secret, unknown } = fillPlaceholders((decision.value ?? "").slice(0, 200), fields);
            if (unknown) throw new Error(`${TOOLING_PREFIX} there is no detail called {{${unknown}}}. This is not evidence of a website problem.`);
            // A page could ask for the password in a comment or search box; it only ever goes in a password box here.
            if (secret && !(field.password && page.url().startsWith("https:") && isSameSite(page.url(), cfg.allowedDomain))) {
              throw new Error(`${TOOLING_PREFIX} passwords are only typed into password boxes on ${cfg.allowedDomain}. This is not evidence of a website problem.`);
            }
            typedSecret ||= secret;
            await locator.fill(value, { timeout: 6000 });
            break;
          }
          case "select": {
            const locator = await locate();
            await locator.selectOption({ label: decision.value ?? "" }, { timeout: 6000 }).catch(() => locator.selectOption(decision.value ?? "", { timeout: 6000 }));
            break;
          }
          case "scroll_down":
            await page.mouse.wheel(0, device.viewport.height * 0.8);
            break;
          case "scroll_up":
            await page.mouse.wheel(0, -device.viewport.height * 0.8);
            break;
          case "go_back":
            await page.goBack({ timeout: 15_000, waitUntil: "domcontentloaded" });
            break;
          case "navigate": {
            const target = new URL(decision.value ?? "", page.url()).toString();
            if (!isSameSite(target, cfg.allowedDomain)) throw new Error("Blocked: navigation outside the allowed domain");
            if (guard.forms && isDestructiveUrl(target)) throw new Error(`${TOOLING_PREFIX} addresses that delete or pay for something are never opened directly. This is not evidence of a website problem.`);
            await page.goto(target, { waitUntil: "domcontentloaded", timeout: 20_000 });
            break;
          }
        }
        await page.waitForLoadState("domcontentloaded", { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(700);
        // Also covers a dropdown that submits its form, or a page that redirects itself.
        if (guard.blocked && result === "ok") result = blockedNote(guard.blocked, cfg.allowedDomain);
      } catch (e) {
        error = e instanceof Error ? e.message.split("\n")[0].slice(0, 300) : "Action failed";
        result = "error";
      }

      const after = await shoot();
      await recordSafely({ step: i, action: decision.action, target: targetDesc ?? null, url: page.url(), result, reasoning: decision.reasoning, observation: decision.observation, error }, after);
      console.log(`${tag} step ${i} ${decision.action}${error ? " (error)" : ""} · look ${lookMs}ms · decide ${decideMs}ms · act ${stepTime() - lookMs - decideMs}ms`);
      // The note is the persona's only memory of what earlier pages showed (stages, prices,
      // names). Without it, a task like "open X, read its stages, go back" loops forever.
      const saw = decision.observation?.trim() ? ` (you noted: ${decision.observation.trim().slice(0, 400)})` : "";
      history.push(`${i}.${saw} ${decision.action}${targetDesc ? ` ${targetDesc}` : ""} → ${error ? `ERROR: ${error}` : `${result !== "ok" ? `${result} ` : ""}now at ${page.url()}`}`);
    }
  } catch (e) {
    if (killed === "stopped" || cfg.signal?.aborted) {
      ending = "stopped";
      finalReport = "Stopped by the user.";
    } else {
      ending = killed === "time" ? "time_limit" : "error";
      finalReport = killed === "time" ? "The session ran out of time while the browser was unresponsive." : e instanceof Error ? redact(e.message) : "Agent crashed";
      const shot = killed ? null : await shoot();
      await recordSafely({ step: steps.length, action: "error", target: null, url: page.url(), result: "error", reasoning: null, error: finalReport }, shot, true).catch(() => {});
    }
  } finally {
    clearTimeout(watchdog);
    cfg.signal?.removeEventListener("abort", onAbort);
    await context.close().catch(() => {});
  }

  return { ending, finalReport, steps, durationMs: Date.now() - started, screenshots };
}
