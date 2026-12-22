"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BotIcon, CompassIcon, Loader2Icon, MonitorIcon, PencilIcon, PlusIcon, RefreshCwIcon, ShieldCheckIcon, SmartphoneIcon, TargetIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { PersonaEditor } from "@/components/personas/persona-editor";
import { createTest, generateExtraPersona, regeneratePersonas } from "@/app/actions/dashboard";
import { CustomInstructionsField, StartupBadge, type CustomDraft } from "@/components/dashboard/custom-instructions";
import type { Persona } from "@/lib/claude/schemas";
import { EXPLORE_MAX_ACTIONS, TEST_CREDITS, type TestMode } from "@/lib/tests/mode";
import { cn } from "@/lib/utils";

type Props = {
  website: { id: string; url: string; domain: string; name: string; description: string; type: string; pageCount: number };
  suggestedGoals: string[];
  suggestedPersonas: Persona[];
  limits: { personasPerTest: number; pagesPerScan: number; maxActionsPerPersona: number; maxDurationMin: number; planLabel: string };
  usage: { remaining: number; allowance: number; period: "lifetime" | "month" };
};

type Item = { persona: Persona; selected: boolean; key: string };

let keySeq = 0;
const toItems = (ps: Persona[], max: number): Item[] => ps.map((p, i) => ({ persona: p, selected: i < max, key: `p${keySeq++}` }));

export function TestWizard({ website, suggestedGoals, suggestedPersonas, limits, usage }: Props) {
  const router = useRouter();
  // Explore is the default, unless the user can't afford it.
  const [mode, setMode] = useState<TestMode>(usage.remaining >= TEST_CREDITS.explore ? "explore" : "goal");
  const [goalChoice, setGoalChoice] = useState<string>(suggestedGoals[0] ?? "__custom");
  const [customGoal, setCustomGoal] = useState("");
  const [items, setItems] = useState<Item[]>(() => toItems(suggestedPersonas, limits.personasPerTest));
  const [editing, setEditing] = useState<{ key: string | null; persona: Persona | null } | null>(null);
  const [custom, setCustom] = useState<CustomDraft>({ on: false, text: "", confirmed: false });
  const [regenPending, startRegen] = useTransition();
  const [startPending, startStart] = useTransition();

  const exploring = mode === "explore";
  const goal = exploring ? "" : goalChoice === "__custom" ? customGoal.trim() : goalChoice;
  const credits = TEST_CREDITS[mode];
  const selected = items.filter((i) => i.selected);
  const overLimit = selected.length > limits.personasPerTest;
  const outOfUsage = usage.remaining <= 0;
  const notEnoughCredits = !outOfUsage && usage.remaining < credits;
  const customLocked = limits.planLabel === "Free";
  const useCustom = custom.on && !customLocked;
  const customReady = !useCustom || (custom.text.trim().length >= 5 && custom.confirmed);
  const canStart = customReady && (exploring || goal.length >= 5) && selected.length > 0 && !overLimit && !outOfUsage && !notEnoughCredits;

  const regenerate = () =>
    startRegen(async () => {
      const res = await regeneratePersonas(website.id, goal);
      if (res.ok) setItems(toItems(res.personas, limits.personasPerTest));
      else toast.error(res.error);
    });

  const start = () =>
    startStart(async () => {
      const extra = useCustom ? { custom: { text: custom.text, confirmed: true as const } } : {};
      const res = await createTest(
        exploring
          ? { mode: "explore", websiteId: website.id, personas: selected.map((s) => s.persona), ...extra }
          : { mode: "goal", websiteId: website.id, goal, personas: selected.map((s) => s.persona), ...extra },
      );
      if (res.ok) router.push(`/dashboard/tests/${res.testId}`);
      else toast.error(res.error);
    });

  return (
    <div className="grid gap-6">
      {/* Step 1 */}
      <Step n={1} title="Website">
        <div className="flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://www.google.com/s2/favicons?domain=${website.domain}&sz=64`} alt="" className="mt-0.5 size-5 rounded-sm" />
          <div className="grid gap-1">
            <p className="font-medium">{website.name} <span className="ml-1 font-mono text-xs text-muted-foreground">{website.url}</span></p>
            <p className="text-sm text-muted-foreground">{website.description}</p>
            <p className="text-xs text-muted-foreground">{website.type} · {website.pageCount} pages analysed</p>
          </div>
        </div>
      </Step>

      {/* Step 2 */}
      <Step n={2} title="Goal" description="Let the agents explore the whole site on their own, or give them a specific task.">
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Goal">
          <ModeOption
            checked={exploring}
            onSelect={() => setMode("explore")}
            icon={<CompassIcon className="size-4" />}
            title="Let agent explore"
            credits={TEST_CREDITS.explore}
            badge="Recommended"
            disabled={usage.remaining < TEST_CREDITS.explore}
          >
            Agents roam the site freely and hunt for broken links, errors, dead ends and confusing content. Each persona uses all of its {Math.min(limits.maxActionsPerPersona, EXPLORE_MAX_ACTIONS)} actions, so it costs more credits.
          </ModeOption>
          <ModeOption
            checked={!exploring}
            onSelect={() => setMode("goal")}
            icon={<TargetIcon className="size-4" />}
            title="Set a goal"
            credits={TEST_CREDITS.goal}
          >
            Every persona attempts one task you choose, like finding pricing or signing up, and you learn whether they could do it.
          </ModeOption>
        </div>
        {usage.remaining < TEST_CREDITS.explore && usage.remaining > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Exploring needs {TEST_CREDITS.explore} credits and you have {usage.remaining} left.
          </p>
        )}

        {!exploring && (
          <div className="mt-4 grid gap-2" role="radiogroup" aria-label="User task">
            <p className="text-sm text-muted-foreground">Pick a suggested task or describe what users should try to do.</p>
            {suggestedGoals.map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={goalChoice === g}
                onClick={() => setGoalChoice(g)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  goalChoice === g ? "border-primary/60 bg-primary/5" : "border-border hover:bg-accent/50",
                )}
              >
                <span className={cn("size-3.5 shrink-0 rounded-full border", goalChoice === g ? "border-[4px] border-primary" : "border-muted-foreground/50")} />
                {g}
              </button>
            ))}
            <div className={cn("grid gap-2 rounded-lg border px-3 py-2.5", goalChoice === "__custom" ? "border-primary/60 bg-primary/5" : "border-border")}>
              <Label htmlFor="custom-goal" className="text-sm font-normal">What should users try to do?</Label>
              <Textarea
                id="custom-goal"
                rows={2}
                maxLength={500}
                placeholder="e.g. Can a small agency owner figure out whether the Startup plan includes white-label reports?"
                value={customGoal}
                onFocus={() => setGoalChoice("__custom")}
                onChange={(e) => {
                  setGoalChoice("__custom");
                  setCustomGoal(e.target.value);
                }}
              />
            </div>
          </div>
        )}
      </Step>

      {/* Step 3 */}
      <Step
        n={3}
        title="Personas"
        description={`${exploring ? "Every AI persona explores the same site." : "Every AI persona attempts the same user task above."} What differs is what drives them and how that shapes the way they browse. Select up to ${limits.personasPerTest} on the ${limits.planLabel} plan.`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={regenerate} disabled={regenPending}>
              {regenPending ? <Loader2Icon className="animate-spin" /> : <RefreshCwIcon />} Regenerate
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing({ key: null, persona: null })}>
              <PlusIcon /> Add persona
            </Button>
          </div>
        }
      >
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <div
              key={it.key}
              className={cn("flex min-w-0 flex-col gap-3 rounded-xl border p-4 transition-colors", it.selected ? "border-primary/50 bg-primary/5" : "border-border")}
            >
              <div className="flex items-start gap-3">
                <Checkbox
                  checked={it.selected}
                  onCheckedChange={(v) => setItems((xs) => xs.map((x) => (x.key === it.key ? { ...x, selected: Boolean(v) } : x)))}
                  aria-label={`Include ${it.persona.name}`}
                  className="mt-1"
                />
                <AntAvatar seed={it.persona.name + it.persona.role} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{it.persona.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{it.persona.role}</p>
                </div>
                <span className="shrink-0 text-muted-foreground" title={it.persona.kind === "ai_agent" ? "AI assistant" : it.persona.device}>
                  {it.persona.kind === "ai_agent" ? <BotIcon className="size-4" /> : it.persona.device === "mobile" ? <SmartphoneIcon className="size-4" /> : <MonitorIcon className="size-4" />}
                </span>
              </div>
              <p className="line-clamp-4 text-sm break-words" title={it.persona.goal}><span className="text-muted-foreground">Motivation: </span>{it.persona.goal}</p>
              {it.persona.behaviour && <p className="line-clamp-2 text-xs break-words text-muted-foreground" title={it.persona.behaviour}>{it.persona.behaviour}</p>}
              <div className="mt-auto flex gap-1">
                <Button variant="ghost" size="xs" onClick={() => setEditing({ key: it.key, persona: it.persona })}><PencilIcon /> Edit</Button>
                <Button variant="ghost" size="xs" onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}><Trash2Icon /> Remove</Button>
              </div>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">No personas. Regenerate suggestions or add a persona.</p>}
        </div>
        {overLimit && <p className="mt-3 text-sm text-destructive">Select at most {limits.personasPerTest} personas.</p>}
      </Step>

      {/* Step 4 */}
      <Step n={4} title="Custom instructions" description="Give personas a login, form details or exact steps to follow." action={<StartupBadge />}>
        <CustomInstructionsField value={custom} onChange={setCustom} domain={website.domain} locked={customLocked} />
      </Step>

      {/* Step 5 */}
      <Step n={5} title="Review">
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <Row label="Website"><span className="font-mono">{website.domain}</span></Row>
          <Row label="Goal">{exploring ? "Let agent explore" : goal || <span className="text-muted-foreground">Not set</span>}</Row>
          <Row label="Personas">{selected.length} selected</Row>
          {!customLocked && <Row label="Custom instructions">{useCustom ? "On" : "Off"}</Row>}
          <Row label="Limits per persona">
            {exploring ? Math.min(limits.maxActionsPerPersona, EXPLORE_MAX_ACTIONS) : limits.maxActionsPerPersona} actions · {limits.maxDurationMin} min
          </Row>
          <Row label="Pages per website analysis">{limits.pagesPerScan}</Row>
          <Row label="Usage">
            Uses <span className="font-medium">{credits} {credits === 1 ? "credit" : "credits"}</span> · {usage.remaining} of {usage.allowance} remaining{usage.period === "month" ? " this month" : ""}
          </Row>
        </dl>
        <Alert className="mt-4">
          <ShieldCheckIcon />
          <AlertDescription>
            Agents browse in isolated sandboxes, stay on <span className="font-mono">{website.domain}</span> and never pay for anything.{useCustom && " They'll submit the forms your instructions call for."}
          </AlertDescription>
        </Alert>
        {notEnoughCredits && (
          <Alert variant="destructive" className="mt-3">
            <AlertDescription>
              Letting the agent explore uses {credits} credits and you have {usage.remaining} left. Choose “Set a goal” to run a 1-credit test.
            </AlertDescription>
          </Alert>
        )}
        {outOfUsage && (
          <Alert variant="destructive" className="mt-3">
            <AlertDescription>
              You&apos;ve used all {usage.allowance} usability tests {usage.period === "lifetime" ? `included in the ${limits.planLabel} plan` : "for this month"}.{" "}
              {usage.period === "lifetime" ? (
                <Link href="/dashboard/settings#billing" className="font-medium underline underline-offset-2">Upgrade to Startup</Link>
              ) : (
                <Link href="/dashboard/settings?topup=1#billing" className="font-medium underline underline-offset-2">Top up credits</Link>
              )}
            </AlertDescription>
          </Alert>
        )}
        <div className="mt-6 flex items-center justify-end gap-4">
          {!customReady && <p className="text-sm text-muted-foreground">Finish step 4, or turn it off.</p>}
          <Button size="lg" className="h-10 px-5" disabled={!canStart || startPending} onClick={start}>
            {startPending && <Loader2Icon className="animate-spin" />} Start test
          </Button>
        </div>
      </Step>

      <PersonaEditor
        open={editing !== null}
        persona={editing?.persona ?? null}
        onOpenChange={(o) => !o && setEditing(null)}
        onGenerate={() => generateExtraPersona(website.id, goal, items.map((x) => x.persona))}
        onSave={(p) => {
          setItems((xs) =>
            editing?.key
              ? xs.map((x) => (x.key === editing.key ? { ...x, persona: p } : x))
              : [...xs, { persona: p, selected: xs.filter((x) => x.selected).length < limits.personasPerTest, key: `p${keySeq++}` }],
          );
          setEditing(null);
        }}
      />
    </div>
  );
}

function ModeOption({
  checked, onSelect, icon, title, credits, badge, disabled, children,
}: { checked: boolean; onSelect: () => void; icon: React.ReactNode; title: string; credits: number; badge?: string; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-primary/60 bg-primary/5" : "border-border hover:bg-accent/50",
      )}
    >
      <span className="flex items-center gap-2">
        <span className={cn("size-3.5 shrink-0 rounded-full border", checked ? "border-[4px] border-primary" : "border-muted-foreground/50")} />
        <span className="text-muted-foreground">{icon}</span>
        <span className="font-medium">{title}</span>
        {badge && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{badge}</span>}
        <span
          className={cn(
            "ml-auto shrink-0 rounded-full border px-2 py-0.5 font-mono text-[11px]",
            credits > 1 ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400" : "border-border text-muted-foreground",
          )}
        >
          {credits} {credits === 1 ? "credit" : "credits"}
        </span>
      </span>
      <span className="text-sm text-muted-foreground">{children}</span>
    </button>
  );
}

function Step({ n, title, description, action, children }: { n: number; title: string; description?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="flex gap-3">
          <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border font-mono text-xs text-muted-foreground">{n}</span>
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription className="mt-1">{description}</CardDescription>}
          </div>
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
