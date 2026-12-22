import type { Locator } from "playwright-core";

/**
 * What a persona may set off by clicking. By default the site must be left as it was found:
 * classic form posts go through only when recognisably harmless, and forms holding someone's
 * details are held back. When the owner's custom instructions allow forms, sign-ups, logins
 * and messages go through too. Payments and deletions never do.
 */

/** Buttons that complete something irreversible. Never clicked, however the site implements them. */
const FINAL_ACTION =
  /^\s*(pay(\s+now|\s+securely|\s+with\b.*|\s*[£$€]?\s*\d.*)?|(place|submit|confirm|complete)\s+(my\s+|your\s+|the\s+)?(order|purchase|payment)|(yes,?\s*)?(permanently\s+)?(delete|destroy|deactivate|erase|wipe)\b.*|(close|cancel)\s+(my\s+|your\s+)?(account|plan|subscription|membership)|(transfer|withdraw)\s+(funds|money))\s*$/i;

/** Final too, unless the owner's instructions allow sending forms. */
const FINAL_REQUEST = /^\s*(submit|confirm|complete)\s+(my\s+|your\s+|the\s+)?(booking|reservation|application)\s*$/i;

export const isFinalAction = (label: string, formsAllowed = false) => FINAL_ACTION.test(label) || (!formsAllowed && FINAL_REQUEST.test(label));

/** Addresses that delete or cancel something just by being opened. */
const DESTRUCTIVE_PATH = /(^|[/?&=_-])(delete|destroy|deactivate|erase|cancel|pay|payment|purchase)([/?&=_-]|$)/i;

export function isDestructiveUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return DESTRUCTIVE_PATH.test(decodeURIComponent(u.pathname + u.search));
  } catch {
    return true;
  }
}

/** Labels of form buttons that only open, show or arrange something for this visitor. */
const HARMLESS =
  /\b(demo|preview|sandbox|playground|as (a )?guest|search|filters?|sort|language|currency|cookies?|add to (cart|bag|basket)|view (cart|bag|basket))\b/i;

/** Overrides HARMLESS: "Book a demo" sends a request, "Delete demo" deletes. Checked on label and address. */
const CHANGES_DATA =
  /(^|[^a-z])(book|request|schedule|send|submit|contact|apply|register|sign[\s_-]?up|subscribe|join|buy|pay|payment|purchase|order|checkout|donate|delete|remove|destroy|cancel|clear|reset|save|publish|post|vote|invite|log[\s_-]?out|sign[\s_-]?out)([^a-z]|$)/i;

/** Buttons that send a form even when the page doesn't mark them up as submit buttons. */
const SENDS = "^\\s*(submit|send|sign\\s?up|sign\\s?in|log\\s?in|register|join|subscribe|create (an |my |your )?account|get started|request|book|apply|continue|next|save)\\b";

/** How many forms one persona may send in a test. Also stops password guessing. */
export const MAX_SUBMISSIONS = 5;

export type FormInfo = {
  label: string;
  /** An unnamed or unrecognised control inside a form: it may or may not send it. */
  unsure: boolean;
  /** "get", "post", or "script" when the page's own code sends it. */
  method: "get" | "post" | "script";
  action: string;
  newTab: boolean;
  /** Fields a person types into, other than search boxes and quantities. */
  textFields: number;
  searchFields: number;
  /** Filled-in fields that hold someone's details (email, phone, password, name, address). */
  filledPersonal: number;
  cardFields: number;
  /** Method override used by some frameworks (`_method=delete`). */
  override: string;
};

function isHarmlessPost(f: FormInfo): boolean {
  if (f.newTab || f.textFields > 0) return false;
  if (f.override && !/^post$/i.test(f.override)) return false;
  // "Apply filters" is a filter, not an application.
  const label = f.label.replace(/\bapply\b(?=.*\b(filters?|sort)\b)/gi, "");
  let path: string;
  try {
    const u = new URL(f.action);
    path = decodeURIComponent(u.pathname + u.search);
  } catch {
    return false;
  }
  if (CHANGES_DATA.test(label) || CHANGES_DATA.test(path)) return false;
  return HARMLESS.test(label) || f.searchFields > 0;
}

/**
 * "ok": nothing to guard. "send": the page's code will send a form with details in it.
 * "post": a classic form post the guard must let through. "hold": don't click.
 */
export function judgeForm(f: FormInfo | null, formsAllowed: boolean): "ok" | "send" | "post" | "hold" {
  if (!f) return "ok";
  if (f.unsure) return f.filledPersonal > 0 && !formsAllowed ? "hold" : "ok";
  if (f.cardFields > 0) return "hold";
  if (f.method === "get") return "ok";
  if (!formsAllowed) {
    if (f.method === "post") return isHarmlessPost(f) ? "post" : "hold";
    return f.filledPersonal > 0 ? "hold" : "ok";
  }
  if (/^delete$/i.test(f.override)) return "hold";
  if (f.method === "script") return f.filledPersonal > 0 ? "send" : "ok";
  return f.newTab || isDestructiveUrl(f.action) ? "hold" : "post";
}

/** Describes the form this control would send, or null if it isn't a sending control. */
export const readForm = (loc: Locator): Promise<FormInfo | null> =>
  loc.evaluate((n, sends): FormInfo | null => {
    // No named functions in here: tsx wraps them in a helper that doesn't exist in the page.
    const btn = n as HTMLButtonElement;
    const isButton = /^(BUTTON|INPUT)$/.test(btn.tagName);
    // In a web component the form, the type and the wording can all belong to the element around it.
    const root = btn.getRootNode();
    const host = root instanceof ShadowRoot ? (root.host as HTMLElement) : null;
    const label = [btn.getAttribute("aria-label"), btn.innerText, isButton ? btn.value : "", btn.title, host?.innerText, host?.getAttribute("label")].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
    let form = (isButton && btn.form) || btn.closest("form");
    for (let h = host; h && !form; h = (h.getRootNode() as ShadowRoot).host as HTMLElement | null) form = h.closest("form");
    const submits = Boolean(form) && ((isButton && /^(submit|image)$/.test(btn.type)) || /^submit$/i.test(host?.getAttribute("type") ?? ""));
    const words = !submits && btn.tagName !== "A" && new RegExp(sends, "i").test(label);
    // An icon with no name in a form could be its send button. Boxes to fill in never are.
    const unsure = !submits && !words && !label && Boolean(form) && !/^(A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY)$/.test(btn.tagName);
    if (!submits && !words && !unsure) return null;
    // Attributes, not form.action: a field named "action" would shadow the property.
    const [method, action, target] = ["method", "action", "target"].map(
      (name) => (submits ? btn.getAttribute(`form${name}`) : null) ?? (form ? Element.prototype.getAttribute.call(form, name) : null) ?? "",
    );
    const info: FormInfo = {
      label,
      unsure,
      method: /^post$/i.test(method) ? "post" : /^get$/i.test(method) ? "get" : "script",
      action: new URL(action || location.href, document.baseURI).href,
      newTab: /^_blank$/i.test(target),
      textFields: 0,
      searchFields: 0,
      filledPersonal: 0,
      cardFields: 0,
      override: "",
    };
    const roots: (Document | ShadowRoot)[] = [document];
    const boxes: HTMLInputElement[] = [];
    for (let i = 0; i < roots.length && i < 500; i++) {
      boxes.push(...Array.from(roots[i].querySelectorAll<HTMLInputElement>("input, textarea")));
      for (const el of Array.from(roots[i].querySelectorAll("*"))) if (el.shadowRoot) roots.push(el.shadowRoot);
    }
    for (const f of boxes) {
      const outer = f.getRootNode() instanceof ShadowRoot ? ((f.getRootNode() as ShadowRoot).host as HTMLElement) : null;
      if (form) {
        let owner = f.form ?? f.closest("form");
        for (let h = outer; h && !owner; h = (h.getRootNode() as ShadowRoot).host as HTMLElement | null) owner = h.closest("form");
        if (owner !== form) continue;
      }
      if (f.name === "_method") info.override = f.value;
      if (/^(hidden|submit|image|button|reset|checkbox|radio|range|number|color)$/.test(f.type)) continue;
      const about = [f.name, f.id, f.placeholder, f.getAttribute("aria-label"), f.autocomplete, outer?.getAttribute("name"), outer?.getAttribute("label"), outer?.getAttribute("type"), outer?.getAttribute("autocomplete")].join(" ");
      if (/\bcc-|card.?(num|no\b)|\bcvv|\bcvc|\biban\b|sort.?code/i.test(about)) info.cardFields++;
      if (f.type === "search" || (f.type === "text" && /^(q|s|query|search|keywords?)$/i.test(f.name))) {
        info.searchFields++;
        continue;
      }
      info.textFields++;
      const personal = /^(email|password|tel)$/.test(f.type) || /e-?mail|phone|pass|(first|last|full|your|user).?name|address/i.test(about);
      if (personal && f.value.trim()) info.filledPersonal++;
    }
    return info;
  }, SENDS, { timeout: 3000 });

/** The kind of box a persona is about to type in. */
export const readField = (loc: Locator) =>
  loc.evaluate((n) => {
    const f = n as HTMLInputElement;
    const outer = f.getRootNode() instanceof ShadowRoot ? (f.getRootNode() as ShadowRoot).host : null;
    const about = [f.name, f.id, f.placeholder, f.getAttribute("aria-label"), f.getAttribute("autocomplete"), outer?.getAttribute("name"), outer?.getAttribute("label"), outer?.getAttribute("autocomplete")].join(" ");
    return { password: f.tagName === "INPUT" && f.type === "password", card: /\bcc-|card.?(num|no\b)|\bcvv|\bcvc|\biban\b|sort.?code/i.test(about) };
  }, undefined, { timeout: 3000 });
