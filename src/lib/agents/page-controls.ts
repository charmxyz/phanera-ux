import type { Page } from "playwright-core";

/**
 * What a persona can act on. A page's controls are listed and numbered, on-screen ones first:
 * standard controls, ARIA roles, anything showing a hand cursor, and areas that reveal something
 * on hover, including inside open web components. No list catches everything (canvas, script-only
 * controls), so `controlAt` works out what is under a point the persona picked on the screenshot,
 * described the same way so the same safety checks apply to it.
 */
export type Element = {
  ref: number; tag: string; role: string; text: string; href: string | null; newTab: boolean; type: string | null; inView: boolean;
  /** What the control is set to: "checked", "required", "contains …", "more appears on hover". */
  state?: string;
  /** A real checkbox or radio hidden behind a styled one; clicked through the page, not the mouse. */
  concealed?: boolean;
  /** Invisible until the pointer is over it (row actions, image buttons). */
  onHover?: boolean;
  /** Set for a spot picked on the screenshot that isn't a recognised control. */
  at?: { x: number; y: number };
  /** Short texts around that spot, so "Pay now" is recognised from its icon or padding too. */
  around?: string[];
  /** The spot is inside an embedded page. */
  embedded?: boolean;
};

type Read = { elements: Element[]; text: string; title: string };

const MAX_ELEMENTS = 150;

/** Tags visible interactive elements with data-phanera-ref and returns a compact list. */
export const snapshot = (page: Page): Promise<Read> => read(page, null);

/** Describes and tags whatever is at a point of the visible page, or null if nothing is. */
export const controlAt = async (page: Page, at: { x: number; y: number }): Promise<Element | null> => (await read(page, at)).elements[0] ?? null;

function read(page: Page, point: { x: number; y: number } | null): Promise<Read> {
  // No named functions in here (or arrow functions kept in variables): tsx wraps them in a
  // helper that doesn't exist in the page.
  return page.evaluate(({ point, max }) => {
    const sel =
      'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=checkbox], [role=radio], [role=switch], [role=combobox], [role=option], [role=textbox], [role=searchbox], [role=slider], [role=spinbutton], [contenteditable=true], [contenteditable=""], [onclick]';
    const W = window.innerWidth;
    const H = window.innerHeight;

    // Everything on the page, including inside open web components.
    const all: HTMLElement[] = [];
    const roots: (Document | ShadowRoot)[] = [document];
    for (let i = 0; i < roots.length && all.length < 8000; i++) {
      for (const el of Array.from(roots[i].querySelectorAll<HTMLElement>("*"))) {
        if (all.length >= 8000) break;
        all.push(el);
        if (el.shadowRoot) roots.push(el.shadowRoot);
        el.removeAttribute("data-phanera-ref");
      }
    }

    // Areas whose CSS reveals something on hover: find `:hover` rules that show or hide things,
    // then keep the areas that really have something hidden in or next to them right now.
    const hoverAreas = new Set<HTMLElement>();
    if (!point) {
      const bases = new Set<string>();
      const queue: { rules: CSSRuleList | null; hover: string }[] = [];
      for (const sheet of [...Array.from(document.styleSheets), ...(document.adoptedStyleSheets ?? [])]) {
        try {
          queue.push({ rules: sheet.cssRules, hover: "" });
        } catch {
          /* another site's stylesheet: unreadable */
        }
      }
      let seen = 0;
      while (queue.length && seen < 20000) {
        const { rules, hover } = queue.pop()!;
        for (const rule of Array.from(rules ?? [])) {
          if (++seen > 20000) break;
          const own = (rule as CSSStyleRule).selectorText ?? "";
          const active = own.includes(":hover") ? own : hover;
          const style = (rule as CSSStyleRule).style;
          if (active && style && (style.display || style.visibility || style.opacity || style.maxHeight || style.pointerEvents)) {
            const tailwind = /:where\(([^()]+)\):hover/.exec(active);
            if (tailwind) bases.add(tailwind[1]);
            else
              for (const part of active.split(",")) {
                const k = part.indexOf(":hover");
                // Only "A:hover B": a control changing its own look reveals nothing.
                if (k > 0 && /^[^\s>+~]*[\s>+~]+\S/.test(part.slice(k + 6))) bases.add(part.slice(0, k).trim());
              }
          }
          const inner = (rule as CSSGroupingRule).cssRules;
          if (inner?.length) queue.push({ rules: inner, hover: active });
        }
      }
      for (const base of Array.from(bases).slice(0, 300)) {
        if (hoverAreas.size >= 40) break;
        let found: HTMLElement[] = [];
        try {
          found = Array.from(document.querySelectorAll<HTMLElement>(base)).slice(0, 40);
        } catch {
          continue; // a selector we cut in the wrong place
        }
        for (const el of found) {
          if (el === document.body || el === document.documentElement || hoverAreas.size >= 40) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.width * r.height > W * H * 0.6) continue;
          const inside = Array.from(el.querySelectorAll<HTMLElement>("*")).slice(0, 80);
          if (el.nextElementSibling instanceof HTMLElement) inside.push(el.nextElementSibling);
          const hides = inside.some((c) => {
            if (/^(SCRIPT|STYLE|TEMPLATE|INPUT|BR)$/.test(c.tagName) || !(c.textContent ?? "").trim() && !c.querySelector("svg, img")) return false;
            const s = getComputedStyle(c);
            return s.display === "none" || s.visibility === "hidden" || s.opacity === "0";
          });
          if (hides) hoverAreas.add(el);
        }
      }
    }

    // Which elements to describe.
    let picked: { el: HTMLElement; generic: boolean }[] = [];
    let embedded = false;
    const around: string[] = [];
    if (point) {
      let leaf = document.elementFromPoint(point.x, point.y);
      while (leaf?.shadowRoot) {
        const deeper: globalThis.Element | null = leaf.shadowRoot.elementFromPoint(point.x, point.y);
        if (!deeper || deeper === leaf) break;
        leaf = deeper;
      }
      if (leaf) {
        embedded = /^(IFRAME|FRAME|EMBED|OBJECT)$/.test(leaf.tagName);
        let control: globalThis.Element | null = null;
        for (let n: globalThis.Element | null = leaf; n; n = n.parentElement ?? ((n.getRootNode() as ShadowRoot).host || null)) {
          const words = ((n as HTMLElement).innerText ?? n.textContent ?? "").replace(/\s+/g, " ").trim();
          for (const w of [words, n.getAttribute("aria-label"), n.getAttribute("title")]) if (w && w.length <= 60) around.push(w);
          if (!control && n.matches(sel)) control = n;
          if (!control && n instanceof HTMLLabelElement && n.control) control = n.control;
        }
        picked = [{ el: (control ?? leaf) as HTMLElement, generic: !control }];
      }
    } else {
      for (const el of all) {
        if (el.matches(sel)) picked.push({ el, generic: false });
        else if (hoverAreas.has(el)) picked.push({ el, generic: true });
        else {
          // A hand cursor that starts here (children inherit it) marks something clickable.
          if (el.tagName === "LABEL" || el.closest(sel) || getComputedStyle(el).cursor !== "pointer") continue;
          const parent = el.parentElement ?? ((el.getRootNode() as ShadowRoot).host as HTMLElement | undefined);
          if (parent && getComputedStyle(parent).cursor === "pointer") continue;
          const r = el.getBoundingClientRect();
          if (r.width * r.height > W * H * 0.6 || el.querySelector(sel)) continue;
          picked.push({ el, generic: true });
        }
      }
      // On-screen first, so a long menu or page can't push them past the limit.
      const visible = picked.map((p) => {
        const r = p.el.getBoundingClientRect();
        return { p, on: r.bottom > 0 && r.top < H && r.right > 0 && r.left < W };
      });
      picked = [...visible.filter((v) => v.on), ...visible.filter((v) => !v.on)].map((v) => v.p);
    }

    const out: Element[] = [];
    for (const { el, generic } of picked) {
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
      let clear = false;
      if (!concealed) for (let n: HTMLElement | null = el, k = 0; n && k < 5; n = n.parentElement, k++) if (getComputedStyle(n).opacity === "0") clear = true;
      const root = el.getRootNode() as Document | ShadowRoot;
      const host = root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
      // A custom checkbox can leave its label pointing at the hidden input next to it.
      const near = [el.previousElementSibling, el.nextElementSibling].flatMap((s) => (s instanceof HTMLInputElement ? Array.from(s.labels ?? []) : []));
      const role = el.getAttribute("role") || "";
      const label = (labels.length ? labels : /^(checkbox|radio|switch)$/.test(role) ? near : []).map((l) => l.innerText).join(" ").trim();
      // Image-only links and buttons (store badges, logos, icons) have no innerText: name them
      // the way a screen reader would, or they vanish from the list and get reported as unclickable.
      const labelledBy = (el.getAttribute("aria-labelledby") || "")
        .split(/\s+/)
        .map((id) => (id ? root.getElementById(id)?.innerText : ""))
        .join(" ");
      const imageName = Array.from(el.querySelectorAll("img[alt], [role=img][aria-label], svg title"))
        .map((n) => n.getAttribute("alt") || n.getAttribute("aria-label") || n.textContent || "")
        .join(" ");
      const fromHost = host ? host.getAttribute("aria-label") || host.getAttribute("label") || host.innerText || host.getAttribute("placeholder") || "" : "";
      const text = (el.getAttribute("aria-label") || labelledBy.trim() || label || el.innerText || imageName || input.placeholder || el.getAttribute("title") || (el.getAttribute("type") === "password" ? "" : input.value) || fromHost || "")
        .toString()
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 80);
      const inView = r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;
      const state: string[] = [];
      if (!text && !native && !el.isContentEditable && !point) {
        // Unnamed icons are only useful with a position to match against the screenshot.
        if (!inView || r.width < 8 || r.height < 8) continue;
        state.push(`at ${Math.round(r.left + r.width / 2)},${Math.round(r.top + r.height / 2)}`);
      }
      const on = tick ? String(input.checked) : el.getAttribute("aria-checked");
      if (on) state.push(on === "true" ? "checked" : on === "mixed" ? "partly checked" : "not checked");
      if ((native && input.required) || el.getAttribute("aria-required") === "true") state.push("required");
      if (el.tagName === "SELECT") state.push(`selected: ${((el as unknown as HTMLSelectElement).selectedOptions[0]?.text ?? "").slice(0, 40)}`);
      else if (native && !tick && !/^(submit|button|reset|image|file)$/.test(input.type) && input.value) state.push(input.type === "password" ? "filled in" : `contains: ${input.value.slice(0, 40)}`);
      if ((native && input.disabled) || el.getAttribute("aria-disabled") === "true") state.push("disabled");
      const popup = el.getAttribute("aria-haspopup");
      if (popup && popup !== "false" && el.getAttribute("aria-expanded") !== "true") state.push("opens a menu");
      if (clear) state.push("only visible on hover");
      else if (hoverAreas.has(el) || (el.parentElement && !generic && hoverAreas.has(el.parentElement) && el.parentElement.firstElementChild === el)) state.push("more appears on hover");
      const ref = out.length + 1;
      el.setAttribute("data-phanera-ref", String(ref));
      out.push({
        ref,
        tag: el.tagName.toLowerCase(),
        role,
        text,
        state: state.join(", ") || undefined,
        concealed: concealed || undefined,
        onHover: clear || undefined,
        href: el instanceof HTMLAnchorElement ? el.href : null,
        newTab: el instanceof HTMLAnchorElement && el.target === "_blank",
        type: el.getAttribute("type"),
        inView,
        ...(point ? { at: generic ? point : undefined, around, embedded } : {}),
      });
      if (out.length >= max) break;
    }
    // innerText leaves out web components, so add their text.
    const text = [document.body.innerText, ...roots.slice(1).flatMap((s) => Array.from(s.children).map((c) => (/^(STYLE|SCRIPT)$/.test(c.tagName) ? "" : ((c as HTMLElement).innerText ?? ""))))].join(" ");
    return { elements: out, text: text.replace(/\s+/g, " ").trim().slice(0, 3500), title: document.title };
  }, { point, max: MAX_ELEMENTS });
}

/** What hovering brought up: controls that are new, or that were invisible before. */
export function revealed(before: Element[], after: Element[]): string[] {
  const had = new Set(before.filter((e) => e.inView && !e.onHover).map((e) => `${e.tag}|${e.text}`));
  return [...new Set(after.filter((e) => e.inView && !e.onHover && e.text && !had.has(`${e.tag}|${e.text}`)).map((e) => e.text))];
}
