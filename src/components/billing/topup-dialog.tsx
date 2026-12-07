"use client";

import { useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { startTopupCheckout } from "@/app/actions/billing";
import { CREDIT_PACKS, type CreditPackId } from "@/lib/usage/plans";
import { SubmitButton } from "./submit-button";

/** "Top up" trigger plus the pack comparison popup (cards styled like the home page pricing). */
export function TopupDialog({
  packs, label = "Top up", className, defaultOpen,
}: {
  /** Packs whose Stripe Price is configured. */
  packs: CreditPackId[];
  label?: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  const heading = useRef<HTMLDivElement>(null);
  if (!packs.length) return null;
  return (
    <Dialog defaultOpen={defaultOpen}>
      <DialogTrigger className={className}>{label}</DialogTrigger>
      {/* Keyboard opens focus the first Buy button; mouse/touch opens focus the heading, so no ring flashes on a button. */}
      <DialogContent className="gap-6 p-6 sm:max-w-2xl" initialFocus={(type) => (type === "keyboard" ? true : heading.current)}>
        <DialogHeader ref={heading} tabIndex={-1} className="outline-none">
          <DialogTitle>Top up credits</DialogTitle>
          <DialogDescription>One-off payment by card. Used after your monthly tests run out.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
          {CREDIT_PACKS.filter((p) => packs.includes(p.id)).map((p) => (
            <form
              key={p.id}
              action={startTopupCheckout}
              className={cn(
                "relative isolate grid gap-5 overflow-hidden rounded-xl border border-border bg-card p-5",
                p.best && "shadow-xl ring-2 ring-primary sm:-my-2 sm:py-7",
              )}
            >
              {p.best && <div aria-hidden className="bg-studio absolute inset-0 -z-10" />}
              <input type="hidden" name="pack" value={p.id} />
              <div className="flex items-center justify-between">
                <p className={cn("font-medium", p.best && "text-lg")}>{p.credits} credits</p>
                {p.best && <Badge>Best value</Badge>}
              </div>
              <div className="grid gap-1">
                <p className="flex items-baseline gap-2">
                  {p.was && <span className="text-xl text-muted-foreground line-through">{p.was}</span>}
                  <span className={cn("font-semibold tracking-tight", p.best ? "text-5xl" : "text-4xl")}>{p.label}</span>
                  <span className="text-muted-foreground">one time</span>
                </p>
                <p className="text-sm text-muted-foreground">{p.perTest} per test · no expiry</p>
              </div>
              <SubmitButton
                className={cn("w-full", p.best ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-secondary text-secondary-foreground hover:bg-secondary/80")}
              >
                Buy {p.credits} credits
              </SubmitButton>
            </form>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
