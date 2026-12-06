// The visitor's choice about analytics cookies, kept in localStorage (not a cookie).
// The inline script in src/app/layout.tsx reads the same key to set Google consent mode
// before Google Tag Manager loads, so keep the key in step with it.

export const CONSENT_KEY = "phanera-analytics-consent";
export const CONSENT_EVENT = "phanera-consent-change";

export type Consent = "granted" | "denied";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function readConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function saveConsent(consent: Consent) {
  try {
    window.localStorage.setItem(CONSENT_KEY, consent);
  } catch {
    // Private mode or storage blocked: the choice still applies to this page view.
  }
  window.gtag?.("consent", "update", { analytics_storage: consent });
  if (consent === "denied") deleteAnalyticsCookies();
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** Removes Google Analytics cookies (_ga, _ga_*) set before the visitor said no. */
function deleteAnalyticsCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host.replace(/^www\./, "")}`];
  for (const part of document.cookie.split(";")) {
    const name = part.split("=")[0]?.trim();
    if (!name || !name.startsWith("_ga")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}
