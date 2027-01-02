import {
  CircleDotIcon, ExternalLinkIcon, FileTextIcon, GaugeIcon, GlobeIcon, ImageIcon, ListChecksIcon, ShieldCheckIcon,
  TagIcon, UsersIcon, WrenchIcon,
} from "lucide-react";
import { SheetDescription } from "@/components/ui/sheet";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { cn } from "@/lib/utils";

export type Ticket = {
  id: string;
  severity: "critical" | "high" | "medium" | "low";
  title: string;
  description: string;
  category: string;
  confidence: "confirmed" | "likely" | "hypothesis";
  personas: string[];
  pageUrl: string | null;
  recommendation: string;
  evidence: { persona: string; step: number | null; note: string }[];
  shot: { url: string; caption: string } | null;
  /** Rebuilt from the recorded steps that led to the first evidence step. */
  reproduce?: string[];
};

export type PersonaRef = { name: string; role: string };

export const SEVERITY = {
  critical: { label: "Critical", cls: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  high: { label: "High", cls: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  medium: { label: "Medium", cls: "bg-warning/10 text-warning", dot: "bg-warning" },
  low: { label: "Low", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground/50" },
};
const CONFIDENCE = {
  confirmed: { label: "Confirmed", hint: "Seen in a recorded step or screenshot", cls: "text-success" },
  likely: { label: "Likely", hint: "Strongly implied by the session", cls: "text-warning" },
  hypothesis: { label: "Hypothesis", hint: "Plausible, not directly observed", cls: "text-muted-foreground" },
};
/** Display names for finding categories (stored values stay unchanged). */
const CATEGORY: Record<string, string> = { agent_readiness: "AI accessibility" };
export const words = (c: string) => CATEGORY[c] ?? c.replace(/_/g, " ");
/** "Priya (Head of Operations)" → "Priya" */
export const shortName = (p: string) => p.replace(/\s*\(.*$/, "").trim();

/** The persona's avatar elsewhere in the report is seeded with name + role, so match that. */
export function avatarSeed(persona: string, personas: PersonaRef[]) {
  const match = personas.find((x) => shortName(persona) === x.name);
  return match ? match.name + match.role : persona;
}

/** Everything a test recorded about one finding. Used inside a sheet, by the report and the board. */
export function FindingDetails({ ticket, personas }: { ticket: Ticket; personas: PersonaRef[] }) {
  const seed = (p: string) => avatarSeed(p, personas);
  return (
    <>
      {/* Properties, Notion-style */}
      <dl className="grid gap-y-1 text-sm">
        <Prop icon={<GaugeIcon />} label="Severity">
          <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium", SEVERITY[ticket.severity].cls)}>
            <span className={cn("size-1.5 rounded-full", SEVERITY[ticket.severity].dot)} />{SEVERITY[ticket.severity].label}
          </span>
        </Prop>
        <Prop icon={<TagIcon />} label="Category">
          <span className="rounded-md bg-muted px-2 py-0.5 text-xs capitalize">{words(ticket.category)}</span>
        </Prop>
        <Prop icon={<ShieldCheckIcon />} label="Confidence">
          <span className={cn("text-sm", CONFIDENCE[ticket.confidence].cls)}>{CONFIDENCE[ticket.confidence].label}</span>
          <span className="ml-2 text-xs text-muted-foreground max-sm:hidden">{CONFIDENCE[ticket.confidence].hint}</span>
        </Prop>
        <Prop icon={<UsersIcon />} label="Affected">
          <span className="flex flex-wrap gap-1.5">
            {ticket.personas.length ? ticket.personas.map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5 rounded-full border border-border py-0.5 pr-2 pl-0.5 text-xs" title={p}>
                <AntAvatar seed={seed(p)} size={18} />{shortName(p)}
              </span>
            )) : <span className="text-muted-foreground">General</span>}
          </span>
        </Prop>
        {ticket.pageUrl && (
          <Prop icon={<GlobeIcon />} label="Page">
            <a href={ticket.pageUrl} target="_blank" rel="noreferrer noopener" className="inline-flex max-w-full min-w-0 items-center gap-1 font-mono text-xs hover:underline">
              <span className="truncate">{ticket.pageUrl.replace(/^https?:\/\/(www\.)?/, "")}</span><ExternalLinkIcon className="size-3 shrink-0" />
            </a>
          </Prop>
        )}
      </dl>

      <Block icon={<FileTextIcon />} title="Description">
        <SheetDescription className="text-[15px] leading-relaxed text-foreground">{ticket.description}</SheetDescription>
      </Block>

      {ticket.reproduce && ticket.reproduce.length > 0 && (
        <Block icon={<ListChecksIcon />} title="Steps to reproduce">
          <ol className="grid list-decimal gap-1.5 pl-5 text-[15px] leading-relaxed marker:text-muted-foreground">
            {ticket.reproduce.map((s, i) => (
              <li key={i} className="pl-1 [overflow-wrap:anywhere]">{s}</li>
            ))}
          </ol>
        </Block>
      )}

      <Block icon={<WrenchIcon />} title="Recommended fix">
        <p className="text-[15px] leading-relaxed text-foreground">{ticket.recommendation}</p>
      </Block>

      {ticket.shot && (
        <Block icon={<ImageIcon />} title="Attachment">
          <a href={ticket.shot.url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
            <img src={ticket.shot.url} alt={`Evidence: ${ticket.shot.caption}`} className="block w-full transition-opacity group-hover:opacity-90" />
            <span className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
              <span className="font-mono">{ticket.shot.caption}</span><ExternalLinkIcon className="size-3" />
            </span>
          </a>
        </Block>
      )}

      {ticket.evidence.length > 0 && (
        <Block icon={<CircleDotIcon />} title={`Evidence · ${ticket.evidence.length}`}>
          <ol className="relative grid gap-4 before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-px before:bg-border">
            {ticket.evidence.map((e, i) => (
              <li key={i} className="relative flex gap-3">
                <span className="relative z-10 h-fit rounded-full bg-white ring-4 ring-white"><AntAvatar seed={seed(e.persona)} size={22} /></span>
                <div className="grid min-w-0 gap-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-foreground">{shortName(e.persona)}</span>
                    {e.step != null && <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-muted-foreground">step {e.step}</span>}
                  </div>
                  <p className="text-sm leading-relaxed [overflow-wrap:anywhere]">{e.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </Block>
      )}
    </>
  );
}

export function Prop({ icon, label, children }: { icon: React.ReactNode; label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 rounded-md py-1.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="flex items-center gap-2 text-muted-foreground [&_svg]:size-4">{icon}{label}</dt>
      <dd className="flex min-w-0 items-center">{children}</dd>
    </div>
  );
}

export function Block({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-border pt-6">
      <h3 className="flex items-center gap-2 text-sm font-medium text-muted-foreground [&_svg]:size-4">{icon}{title}</h3>
      {children}
    </section>
  );
}

export function IconBtn({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
      className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-4">
      {children}
    </button>
  );
}
