"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CONSENT_EVENT, readConsent, saveConsent, type Consent } from "@/lib/consent";

/** Lets a visitor change their analytics-cookie choice from the privacy policy. */
export function AnalyticsCookieSetting() {
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined);

  useEffect(() => {
    const sync = () => setConsent(readConsent());
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  if (consent === undefined) return null;
  const on = consent === "granted";

  return (
    <p className="not-prose flex flex-wrap items-center gap-3 text-sm">
      <span>Analytics cookies are {on ? "on" : "off"} in this browser.</span>
      <Button size="sm" variant="outline" onClick={() => saveConsent(on ? "denied" : "granted")}>
        {on ? "Turn off" : "Turn on"}
      </Button>
    </p>
  );
}
