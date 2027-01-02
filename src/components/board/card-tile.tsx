"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarIcon, CheckIcon } from "lucide-react";
import { SEVERITY, words } from "@/components/report/finding-details";
import { dueLabel, useToday } from "@/components/board/dates";
import { PRIORITIES, type BoardCard } from "@/lib/board/types";
import { cn } from "@/lib/utils";

type TileProps = { card: BoardCard; done: boolean; domain?: string; onOpen?: () => void; onToggleDone?: () => void };

/** A card in a column. Drag it, or press Space and use the arrow keys; click or press Enter to open. */
export function SortableTile(props: TileProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.card.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-label={props.card.title}
      onClick={props.onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) props.onOpen?.();
        else listeners?.onKeyDown?.(e);
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("touch-manipulation rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50", isDragging && "opacity-35")}
    >
      <Tile {...props} />
    </div>
  );
}

export function Tile({ card, done, domain, onToggleDone, lifted }: TileProps & { lifted?: boolean }) {
  const today = useToday();
  const priority = PRIORITIES.find((p) => p.value === card.priority)!;
  const overdue = !done && card.dueDate !== null && today !== null && card.dueDate < today;
  const meta = [card.finding && words(card.finding.category), domain].filter(Boolean).join(" · ");
  const footer = card.priority !== "none" || card.dueDate || card.owner;

  return (
    <div className={cn(
      "group grid w-full min-w-0 cursor-pointer gap-2.5 rounded-xl border border-border bg-background p-3.5 text-left shadow-xs transition-[border-color,box-shadow] select-none hover:border-foreground/25 hover:shadow-sm",
      lifted && "rotate-2 cursor-grabbing border-foreground/25 shadow-lg",
    )}>
      <div className="flex min-w-0 items-start gap-2">
        <p className={cn("line-clamp-3 min-w-0 flex-1 leading-snug font-medium [overflow-wrap:anywhere]", done && "text-muted-foreground")}>{card.title}</p>
        <button
          type="button"
          aria-label={done ? `Reopen "${card.title}"` : `Mark "${card.title}" as done`}
          title={done ? "Reopen" : "Mark as done"}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onToggleDone?.(); }}
          className={cn(
            "-mt-0.5 -mr-1 flex size-6 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            !done && "text-transparent hover:text-muted-foreground",
          )}
        >
          <span className={cn("flex size-4.5 items-center justify-center rounded-full border [&_svg]:size-3", done ? "border-success bg-success text-white" : "border-input")}><CheckIcon strokeWidth={3} /></span>
        </button>
      </div>

      {(meta || card.labels.length > 0) && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {card.finding && <span className={cn("size-1.5 shrink-0 rounded-full", SEVERITY[card.finding.severity].dot)} title={`${SEVERITY[card.finding.severity].label} severity`} />}
          {meta && <span className="truncate first-letter:capitalize">{meta}</span>}
          {card.labels.map((l) => <span key={l} className="max-w-full truncate rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-foreground">{l}</span>)}
        </div>
      )}

      {footer && (
        <div className="flex min-w-0 items-center gap-2 text-xs">
          {card.priority !== "none" && <span className={cn("rounded-md px-1.5 py-0.5 font-medium", priority.cls)}>{priority.label}</span>}
          {card.dueDate && (
            <span className={cn("flex items-center gap-1 whitespace-nowrap", overdue ? "font-medium text-destructive" : "text-muted-foreground")} title={overdue ? "Overdue" : "Deadline"}>
              <CalendarIcon className="size-3.5" />{dueLabel(card.dueDate, today)}
            </span>
          )}
          {card.owner && <span className="ml-auto flex min-w-0 items-center"><OwnerAvatar name={card.owner} /></span>}
        </div>
      )}
    </div>
  );
}

export function OwnerAvatar({ name }: { name: string }) {
  const initials = name.trim().split(/[\s.@_-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span title={name} className="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-[10px] font-medium text-background">{initials}</span>;
}
