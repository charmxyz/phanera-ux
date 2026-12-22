import type { Locator } from "playwright-core";

/**
 * What a persona may set off by clicking. Personas click freely, but the site must be left as
 * it was found: no orders, accounts, messages or deletions. Classic form posts are let through
 * only when recognisably harmless; anything unknown is held back (and never reported as broken).
 */

/** Buttons that complete something irreversible. Never clicked, however the site implements them. */
const FINAL_ACTION =
  /^\s*(pay(\s+now|\s+securely|\s+with\b.*|\s*[£$€]?\s*\d.*)?|(place|submit|confirm|complete)\s+(my\s+|your\s+|the\s+)?(order|purchase|payment|booking|reservation|application)|(delete|close)\s+(my\s+|your\s+)?account)\s*$/i;

export const isFinalAction = (label: string) => FINAL_ACTION.test(label);

/** Labels of form buttons that only open, show or arrange something for this visitor. */
const HARMLESS =
  /\b(demo|preview|sandbox|playground|as (a )?guest|search|filters?|sort|language|currency|cookies?|add to (cart|bag|basket)|view (cart|bag|basket))\b/i;

/** Overrides HARMLESS: "Book a demo" sends a request, "Delete demo" deletes. Checked on label and address. */
const CHANGES_DATA =
  /(^|[^a-z])(book|request|schedule|send|submit|contact|apply|register|sign[\s_-]?up|subscribe|join|buy|pay|payment|purchase|order|checkout|donate|delete|remove|destroy|cancel|clear|reset|save|publish|post|vote|invite|log[\s_-]?out|sign[\s_-]?out)([^a-z]|$)/i;

export type FormPost = {
  label: string;
  action: string;
  newTab: boolean;
  /** Fields a person types into, other than search boxes and quantities. */
  textFields: number;
  searchFields: number;
  /** Method override used by some frameworks (`_method=delete`). */
  override: string;
};

export function isHarmlessPost(f: FormPost): boolean {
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

/** Describes the form this control would post, or null if it doesn't submit a non-GET form. */
export const readFormPost = (loc: Locator): Promise<FormPost | null> =>
  loc
    .evaluate((n) => {
      const btn = n as HTMLButtonElement;
      if (!/^(BUTTON|INPUT)$/.test(btn.tagName) || !/^(submit|image)$/.test(btn.type) || !btn.form) return null;
      // Attributes, not form.action: a field named "action" would shadow the property.
      // No named functions in here: tsx wraps them in a helper that doesn't exist in the page.
      const [method, action, target] = ["method", "action", "target"].map(
        (name) => btn.getAttribute(`form${name}`) ?? Element.prototype.getAttribute.call(btn.form, name) ?? "",
      );
      if (!/^post$/i.test(method)) return null;
      let textFields = 0;
      let searchFields = 0;
      let override = "";
      for (const f of Array.from(document.querySelectorAll<HTMLInputElement>("input, textarea"))) {
        if (f.form !== btn.form) continue;
        if (f.name === "_method") override = f.value;
        if (/^(hidden|submit|image|button|reset|checkbox|radio|range|number|color)$/.test(f.type)) continue;
        if (f.type === "search" || (f.type === "text" && /^(q|s|query|search|keywords?)$/i.test(f.name))) searchFields++;
        else textFields++;
      }
      return {
        label: [btn.getAttribute("aria-label"), btn.innerText, btn.value, btn.title].filter(Boolean).join(" ").replace(/\s+/g, " ").trim(),
        action: new URL(action || location.href, document.baseURI).href,
        newTab: /^_blank$/i.test(target),
        textFields,
        searchFields,
        override,
      };
    }, undefined, { timeout: 3000 })
    .catch(() => null);
