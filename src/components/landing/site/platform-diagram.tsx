import { BotIcon, BugIcon, CameraIcon, FileTextIcon, GlobeIcon, ListChecksIcon, MapIcon, PlayIcon, ScaleIcon, SquareKanbanIcon, type PixelIcon } from "@/components/pixel-icons";
import { AntAvatar } from "@/components/ants/pixel-ant";
import { cn } from "@/lib/utils";
import { Reveal } from "./motion";

const PEOPLE = [["Alex", "First-time visitor"], ["Sam", "Budget owner"], ["Taylor", "Technical evaluator"], ["Morgan", "AI assistant"]];

type Part = [PixelIcon, string];
function Layer({ i, label, parts, tone, chip }: { i: number; label: string; parts: Part[]; tone: string; chip: string }) {
  return (
    <Reveal as="li" i={i} y={50} className={cn("grid items-center gap-4 rounded-[28px] p-5 text-left sm:p-6 lg:grid-cols-[170px_1fr]", tone)}>
      <p className="text-lg font-medium">{label}</p>
      <ul className="grid gap-2.5 sm:grid-cols-3">
        {parts.map(([Icon, t]) => <li key={t} className={cn("flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[15px]", chip)}><Icon className="size-6 shrink-0" aria-hidden />{t}</li>)}
      </ul>
    </Reveal>
  );
}

/** What goes in, who does the testing, what happens and what comes out, as stacked layers. */
export function PlatformDiagram() {
  return (
    <ol className="mx-auto mt-14 grid max-w-[1200px] gap-3 rounded-[40px] bg-white/45 p-3 ring-1 ring-white/70 sm:p-5">
      <Layer i={0} label="You bring" tone="bg-white text-brand-ink" chip="bg-brand-mist" parts={[[GlobeIcon, "Your website"], [ListChecksIcon, "A task"], [BotIcon, "Your own notes"]]} />
      <Reveal as="li" i={1} y={50} className="grid items-center gap-4 rounded-[28px] bg-brand-sky p-5 text-left text-brand-ink sm:p-6 lg:grid-cols-[170px_1fr]">
        <p className="text-lg font-medium">AI personas</p>
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {PEOPLE.map(([n, r]) => (
            <li key={n} className="flex items-center gap-2.5 rounded-2xl bg-white/70 p-2.5"><AntAvatar seed={n} size={34} /><span className="min-w-0 text-[15px] leading-tight">{n}<span className="block text-xs opacity-75">{r}</span></span></li>
          ))}
        </ul>
      </Reveal>
      <Layer i={2} label="Phanera" tone="bg-brand text-white" chip="bg-white/15" parts={[[GlobeIcon, "Real browser"], [CameraIcon, "Step-by-step evidence"], [ScaleIcon, "Independent review"]]} />
      <Layer i={3} label="You get" tone="bg-brand-plum text-white" chip="bg-white/12" parts={[[PlayIcon, "Replays"], [MapIcon, "User journeys"], [BugIcon, "Ranked findings"], [FileTextIcon, "Shareable report"], [SquareKanbanIcon, "Jira work items"], [BotIcon, "AI accessibility"]]} />
    </ol>
  );
}
