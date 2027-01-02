"use client";

import { useEffect, useState } from "react";
import { ArrowUpRightIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { avatarSeed, FindingDetails, IconBtn, SEVERITY, shortName, words, type PersonaRef, type Ticket } from "@/components/report/finding-details";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { key: "low", label: "Low", hint: "Nice to fix", dot: "bg-muted-foreground/50", match: ["low"], order: "max-lg:order-3" },
  { key: "medium", label: "Medium", hint: "Worth fixing soon", dot: "bg-warning", match: ["medium"], order: "max-lg:order-2" },
  { key: "high", label: "High", hint: "Fix these first", dot: "bg-destructive", match: ["high", "critical"], order: "max-lg:order-1" },
] as const;

/** Issues as a board: low → medium → high. Clicking a ticket opens it as a side panel. */
export function IssueBoard({ tickets, personas }: { tickets: Ticket[]; personas: PersonaRef[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const idx = tickets.findIndex((t) => t.id === openId);
  const open = idx >= 0 ? tickets[idx] : null;
  const key = (t: Ticket) => `F-${tickets.indexOf(t) + 1}`;
  const seed = (p: string) => avatarSeed(p, personas);

  // j / k (or arrows) move between tickets while the panel is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowDown", "j"].includes(e.key) && idx < tickets.length - 1) setOpenId(tickets[idx + 1].id);
      if (["ArrowUp", "k"].includes(e.key) && idx > 0) setOpenId(tickets[idx - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, idx, tickets]);

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[repeat(3,minmax(0,1fr))]">
        {COLUMNS.map((col) => {
          const items = tickets.filter((t) => (col.match as readonly string[]).includes(t.severity));
          // On narrower screens the columns stack, most urgent first.
          return (
            <div key={col.key} className={cn("flex min-w-0 flex-col gap-2.5 rounded-2xl bg-[#f6f6f7] p-2.5 sm:p-3", col.order)}>
              <div className="flex items-center justify-between gap-2 px-1.5 pt-1 pb-0.5">
                <div className="flex items-center gap-2">
                  <span className={cn("size-2 rounded-full", col.dot)} />
                  <span className="font-medium">{col.label}</span>
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground tabular-nums">{items.length}</span>
                </div>
                <span className="truncate text-xs text-muted-foreground">{col.hint}</span>
              </div>
              {items.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">No {col.label.toLowerCase()}-severity findings</p>
              ) : (
                items.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setOpenId(t.id)}
                    className="group grid w-full min-w-0 gap-2.5 rounded-xl border border-border bg-background p-3.5 text-left shadow-xs transition-all outline-none hover:border-foreground/25 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="font-mono">{key(t)}</span>
                        <span>·</span>
                        <span className="truncate capitalize">{words(t.category)}</span>
                      </span>
                      <ArrowUpRightIcon className="size-4 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-foreground" />
                    </div>
                    <p className="line-clamp-3 leading-snug font-medium [overflow-wrap:anywhere]">{t.title}</p>
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <div className="flex shrink-0 -space-x-1.5">
                        {t.personas.slice(0, 4).map((p) => (
                          <span key={p} className="rounded-full bg-background ring-2 ring-background" title={p}>
                            <AntAvatar seed={seed(p)} size={20} />
                          </span>
                        ))}
                      </div>
                      <span className="min-w-0 truncate text-xs text-muted-foreground">{t.personas.map(shortName).join(", ") || "General"}</span>
                    </div>
                    {t.severity === "critical" && <span className="w-fit rounded bg-destructive px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">Critical</span>}
                  </button>
                ))
              )}
            </div>
          );
        })}
      </div>

      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpenId(null)}>
        <SheetContent side="right" showCloseButton={false} className="gap-0 overflow-y-auto bg-white data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
          {open && (
            <>
              {/* Toolbar: breadcrumb, prev/next, close */}
              <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-white/95 px-4 py-2.5 backdrop-blur sm:px-6">
                <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <span>Usability findings</span><span>/</span>
                  <span className="flex items-center gap-1"><span className={cn("size-1.5 rounded-full", SEVERITY[open.severity].dot)} />{SEVERITY[open.severity].label}</span>
                  <span>/</span><span className="font-mono text-foreground">{key(open)}</span>
                </div>
                <div className="flex items-center gap-0.5">
                  <IconBtn label="Previous issue" disabled={idx <= 0} onClick={() => setOpenId(tickets[idx - 1].id)}><ChevronUpIcon /></IconBtn>
                  <IconBtn label="Next issue" disabled={idx >= tickets.length - 1} onClick={() => setOpenId(tickets[idx + 1].id)}><ChevronDownIcon /></IconBtn>
                  <span className="mx-1 h-4 w-px bg-border" />
                  <IconBtn label="Close" onClick={() => setOpenId(null)}><span className="text-base leading-none">×</span></IconBtn>
                </div>
              </div>

              <div className="grid gap-7 px-4 py-6 sm:px-8 sm:py-8">
                <SheetTitle className="text-2xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{open.title}</SheetTitle>

                <FindingDetails ticket={open} personas={personas} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
