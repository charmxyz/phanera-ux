"use client";

import Link from "next/link";
import { LockIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CUSTOM_MAX_CHARS } from "@/lib/tests/custom";
import { cn } from "@/lib/utils";

export type CustomDraft = { on: boolean; text: string; confirmed: boolean };

const EXAMPLE = "Log in with username demo@acme.com and password Test1234.\nThen create a project called Spring launch and invite a teammate.";

/** Free-text instructions and form details for the personas. Free accounts see it locked. */
export function CustomInstructionsField({ value, onChange, domain, locked }: { value: CustomDraft; onChange: (v: CustomDraft) => void; domain: string; locked: boolean }) {
  if (locked) {
    return (
      <div className="grid gap-4 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4">
        <p className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm whitespace-pre-line text-muted-foreground select-none" aria-hidden>{EXAMPLE}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm"><LockIcon className="size-4 text-muted-foreground" /> Not available on the Free plan.</p>
          <Link href="/dashboard/settings#billing" className={buttonVariants({ size: "sm" })}>Upgrade to Startup</Link>
        </div>
      </div>
    );
  }
  return (
    <div className={cn("grid gap-4 rounded-xl border p-4 transition-colors", value.on ? "border-primary/60 bg-primary/5" : "border-border")}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p id="custom-on" className="text-sm font-medium">Let personas log in and submit forms</p>
          <p className="text-sm text-muted-foreground">They type what you give them and follow your steps.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value.on}
          aria-labelledby="custom-on"
          onClick={() => onChange({ ...value, on: !value.on })}
          className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50", value.on ? "bg-primary" : "bg-muted-foreground/30")}
        >
          <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform", value.on && "translate-x-4")} />
        </button>
      </div>
      {value.on && (
        <>
          <div className="grid gap-2">
            <Label htmlFor="custom-text">Your instructions</Label>
            <Textarea
              id="custom-text"
              rows={5}
              maxLength={CUSTOM_MAX_CHARS}
              autoComplete="off"
              spellCheck={false}
              placeholder={EXAMPLE}
              value={value.text}
              onChange={(e) => onChange({ ...value, text: e.target.value })}
              className="bg-background"
            />
            <p className="flex justify-between gap-4 text-xs text-muted-foreground">
              <span>Write it any way you like. Field names don&apos;t need to match your site.</span>
              <span className="shrink-0 tabular-nums">{value.text.length}/{CUSTOM_MAX_CHARS}</span>
            </p>
          </div>
          <ul className="grid list-disc gap-1 pl-4 text-sm text-muted-foreground">
            <li>Use a test account, not a real one.</li>
            <li>Passwords are encrypted, hidden from personas and reports, and deleted when the test starts.</li>
            <li>Everything else you give them can appear in screenshots and shared reports.</li>
            <li>Personas never pay, and stop at CAPTCHAs and two-step codes.</li>
          </ul>
          <Label className="flex items-start gap-2.5 text-sm font-normal">
            <Checkbox checked={value.confirmed} onCheckedChange={(v) => onChange({ ...value, confirmed: Boolean(v) })} className="mt-0.5" />
            <span>I own <span className="font-mono">{domain}</span> or have permission to test it, including submitting forms.</span>
          </Label>
        </>
      )}
    </div>
  );
}

export const StartupBadge = () => <Badge>Startup plan</Badge>;
