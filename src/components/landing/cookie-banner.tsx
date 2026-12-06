"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readConsent, saveConsent, type Consent } from "@/lib/consent";

/** Small analytics-cookie prompt, shown on the home page until the visitor chooses. */
export function CookieBanner() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // localStorage is only readable after mount; showing it from the server would flash for returning visitors.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(readConsent() === null);
  }, []);

  if (!open) return null;

  const choose = (consent: Consent) => {
    saveConsent(consent);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie choice"
      className="fixed bottom-4 left-4 z-50 max-w-[19rem] rounded-xl border bg-background p-3 text-xs shadow-lg"
    >
      <p className="text-muted-foreground">
        We use analytics cookies to see how people find and use this site.{" "}
        <Link href="/privacy#cookies" className="underline underline-offset-2 hover:text-foreground">
          Privacy
        </Link>
      </p>
      <div className="mt-2.5 flex gap-2">
        <Button size="xs" onClick={() => choose("granted")}>
          Accept
        </Button>
        <Button size="xs" variant="outline" onClick={() => choose("denied")}>
          Decline
        </Button>
      </div>
    </div>
  );
}
