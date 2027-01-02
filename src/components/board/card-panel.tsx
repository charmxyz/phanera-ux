"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import {
  CalendarIcon, CheckIcon, ChevronDownIcon, ChevronUpIcon, CircleDashedIcon, EllipsisIcon, FileTextIcon, FlagIcon, HashIcon,
  LinkIcon, ListChecksIcon, Loader2Icon, NotebookPenIcon, PlusIcon, RotateCcwIcon, SearchCheckIcon, TagIcon, Trash2Icon, TypeIcon,
  UserIcon, XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { loadFinding } from "@/app/actions/board";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Block, FindingDetails, IconBtn, Prop, type PersonaRef, type Ticket } from "@/components/report/finding-details";
import { dueLabel, useToday } from "@/components/board/dates";
import { useDraft } from "@/components/board/use-draft";
import { BOARD_LIMITS, cleanPropValue, FIELD_TYPES, PRIORITIES, type BoardCard, type BoardColumn, type BoardField, type CardPatch, type PropValue } from "@/lib/board/types";
import type { BoardFieldType } from "@/types/database";
import { cn } from "@/lib/utils";

const FIELD_ICON: Record<BoardFieldType, React.ReactNode> = { text: <TypeIcon />, number: <HashIcon />, date: <CalendarIcon />, checkbox: <ListChecksIcon />, url: <LinkIcon /> };

/** An input that looks like plain text until it is hovered or focused. */
const QUIET = "h-8 border-transparent bg-transparent px-2 hover:bg-muted/60 focus-visible:bg-background";

export type PanelActions = {
  onUpdate: (patch: CardPatch) => void;
  onMove: (columnId: string) => void;
  onToggleDone: () => void;
  onRemove: () => void;
  onAddField: (name: string, type: BoardFieldType) => Promise<boolean>;
  onRenameField: (fieldId: string, name: string) => void;
  onDeleteField: (field: BoardField) => void;
};

/** The open card, on the side. Everything saves as it is changed. */
export function CardPanel({ card, prevId, nextId, onOpen, ...rest }: {
  card: BoardCard | null;
  prevId: string | null;
  nextId: string | null;
  onOpen: (id: string | null) => void;
  columns: BoardColumn[];
  fields: BoardField[];
  owners: string[];
  labels: string[];
} & PanelActions) {
  // j / k (or arrows) move between cards, as in a test report, unless something is being edited.
  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, [role=menu], [aria-haspopup], [role=checkbox]")) return;
      if (["ArrowDown", "j"].includes(e.key) && nextId) onOpen(nextId);
      if (["ArrowUp", "k"].includes(e.key) && prevId) onOpen(prevId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card, prevId, nextId, onOpen]);

  return (
    <Sheet open={card !== null} onOpenChange={(o) => !o && onOpen(null)}>
      <SheetContent side="right" showCloseButton={false} className="gap-0 overflow-y-auto bg-white data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        {card && (
          <>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-white/95 px-4 py-2.5 backdrop-blur sm:px-6">
              <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <span>Board</span><span>/</span>
                <span className="truncate text-foreground">{rest.columns.find((c) => c.id === card.columnId)?.name}</span>
              </div>
              <div className="flex items-center gap-0.5">
                <IconBtn label="Previous card" disabled={!prevId} onClick={() => onOpen(prevId)}><ChevronUpIcon /></IconBtn>
                <IconBtn label="Next card" disabled={!nextId} onClick={() => onOpen(nextId)}><ChevronDownIcon /></IconBtn>
                <span className="mx-1 h-4 w-px bg-border" />
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label="Card options" />}><EllipsisIcon /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem variant="destructive" onClick={rest.onRemove}><Trash2Icon /> Remove from board</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <IconBtn label="Close" onClick={() => onOpen(null)}><XIcon /></IconBtn>
              </div>
            </div>
            <PanelBody key={card.id} card={card} {...rest} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function PanelBody({ card, columns, fields, owners, labels, onUpdate, onMove, onToggleDone, onAddField, onRenameField, onDeleteField }: {
  card: BoardCard; columns: BoardColumn[]; fields: BoardField[]; owners: string[]; labels: string[];
} & PanelActions) {
  const column = columns.find((c) => c.id === card.columnId);
  const done = column?.isDone ?? false;
  const priority = PRIORITIES.find((p) => p.value === card.priority)!;
  const today = useToday();
  const ownersId = useId();
  const overdue = !done && card.dueDate !== null && today !== null && card.dueDate < today;
  const notes = useDraft(card.notes, (v) => onUpdate({ notes: v }));

  return (
    <div className="grid gap-7 px-4 py-6 sm:px-8 sm:py-8">
      <div className="grid gap-4">
        <SheetTitle className="sr-only">{card.title}</SheetTitle>
        <TitleField title={card.title} onSave={(title) => onUpdate({ title })} />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant={done ? "outline" : "default"} size="lg" onClick={onToggleDone}>{done ? <><RotateCcwIcon /> Reopen</> : <><CheckIcon /> Mark as done</>}</Button>
          {done && card.completedAt && <span className="flex items-center gap-1.5 text-sm text-success"><CheckIcon className="size-4" /> Done {new Date(card.completedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>}
        </div>
      </div>

      <div className="grid gap-1">
        <dl className="grid gap-y-0.5 text-sm">
          <Prop icon={<CircleDashedIcon />} label="Status">
            <Picker label="Status" value={card.columnId} options={columns.map((c) => ({ value: c.id, label: c.name }))} onChange={onMove}>{column?.name}</Picker>
          </Prop>
          <Prop icon={<FlagIcon />} label="Priority">
            <Picker label="Priority" value={card.priority} options={PRIORITIES} onChange={(v) => onUpdate({ priority: v })}>
              <span className={cn("rounded-md py-0.5 text-xs font-medium", card.priority !== "none" && "px-2", priority.cls)}>{priority.label}</span>
            </Picker>
          </Prop>
          <Prop icon={<UserIcon />} label="Owner">
            <TextField label="Owner" value={card.owner ?? ""} placeholder="Add an owner" maxLength={BOARD_LIMITS.owner} list={ownersId} onSave={(v) => onUpdate({ owner: v.trim() || null })} />
            <datalist id={ownersId}>{owners.map((o) => <option key={o} value={o} />)}</datalist>
          </Prop>
          <Prop icon={<CalendarIcon />} label="Deadline">
            <DateField label="Deadline" value={card.dueDate} onSave={(dueDate) => onUpdate({ dueDate })} />
            {overdue && <span className="ml-1 text-xs font-medium whitespace-nowrap text-destructive">Overdue since {dueLabel(card.dueDate!, today)}</span>}
          </Prop>
          <Prop icon={<TagIcon />} label="Labels"><LabelsField labels={card.labels} suggestions={labels} onSave={(l) => onUpdate({ labels: l })} /></Prop>
          {fields.map((f) => (
            <Prop key={f.id} icon={FIELD_ICON[f.type]} label={<FieldName field={f} onRename={(name) => onRenameField(f.id, name)} onDelete={() => onDeleteField(f)} />}>
              <CustomValue field={f} value={card.props[f.id]} onSave={(value) => onUpdate({ prop: { fieldId: f.id, value } })} />
            </Prop>
          ))}
        </dl>
        <AddField onAdd={onAddField} />
      </div>

      <Block icon={<NotebookPenIcon />} title="Notes">
        <Textarea
          value={notes.draft} maxLength={BOARD_LIMITS.notes} aria-label="Notes" placeholder="Add a description, a decision or a link to the fix."
          className="min-h-28 text-[15px] leading-relaxed md:text-[15px]" onChange={(e) => notes.change(e.target.value)} onBlur={notes.flush}
        />
      </Block>

      {card.finding && <Finding findingId={card.finding.id} testId={card.finding.testId} />}
    </div>
  );
}

// ---------------------------------------------------------------- What the test found

type Loaded = { ticket: Ticket; personas: PersonaRef[] };

function Finding({ findingId, testId }: { findingId: string; testId: string }) {
  const [found, setFound] = useState<Loaded | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stale = false;
    loadFinding(findingId)
      .then((r) => { if (!stale) setFound(r.ok ? { ticket: r.ticket, personas: r.personas } : { error: r.error }); })
      .catch(() => { if (!stale) setFound({ error: "The finding couldn't be loaded." }); });
    return () => { stale = true; };
  }, [findingId, attempt]);

  return (
    <section className="grid gap-6 rounded-2xl border border-border p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-medium"><SearchCheckIcon className="size-4 text-muted-foreground" /> What the test found</h3>
        <Link href={`/dashboard/tests/${testId}#issues`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}><FileTextIcon /> Open report</Link>
      </div>
      {found === null ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2Icon className="size-4 animate-spin" /> Loading the evidence</p>
      ) : "error" in found ? (
        <p className="text-sm text-muted-foreground">{found.error} <button type="button" className="underline underline-offset-4 hover:text-foreground" onClick={() => { setFound(null); setAttempt((n) => n + 1); }}>Try again</button></p>
      ) : (
        <FindingDetails ticket={found.ticket} personas={found.personas} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Inputs

function TitleField({ title, onSave }: { title: string; onSave: (title: string) => void }) {
  const field = useDraft(title, (v) => { if (v.trim() && v.trim() !== title) onSave(v.trim()); });
  return (
    <textarea
      rows={1} value={field.draft} maxLength={BOARD_LIMITS.title} aria-label="Title"
      onChange={(e) => field.change(e.target.value.replace(/\n/g, " "))}
      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
      onBlur={() => { if (field.draft.trim()) field.flush(); else field.reset(title); }}
      className="-mx-2 field-sizing-content w-[calc(100%+1rem)] resize-none rounded-lg px-2 py-1 font-heading text-2xl leading-tight font-semibold tracking-tight outline-none [overflow-wrap:anywhere] hover:bg-muted/60 focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring/50"
    />
  );
}

function TextField({ label, value, onSave, ...props }: { label: string; value: string; onSave: (value: string) => void } & Pick<React.ComponentProps<"input">, "placeholder" | "maxLength" | "list" | "inputMode">) {
  const field = useDraft(value, (v) => { if (v.trim() !== value) onSave(v); });
  return <Input {...props} aria-label={label} value={field.draft} className={QUIET} onChange={(e) => field.change(e.target.value)} onBlur={field.flush} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}

function DateField({ label, value, onSave }: { label: string; value: string | null; onSave: (value: string | null) => void }) {
  // Saved a moment after the last change, because a half-typed year is already a valid date.
  const field = useDraft(value ?? "", (v) => { if ((v || null) !== value) onSave(v || null); });
  return (
    <span className="flex items-center gap-1">
      <Input type="date" aria-label={label} value={field.draft} className={cn(QUIET, "w-auto", !field.draft && "text-muted-foreground")} onChange={(e) => field.change(e.target.value)} onBlur={field.flush} />
      {field.draft && <IconBtn label={`Clear ${label.toLowerCase()}`} onClick={() => { field.reset(""); onSave(null); }}><XIcon /></IconBtn>}
    </span>
  );
}

function Picker<T extends string>({ label, value, options, onChange, children }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; children: React.ReactNode }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={label} className="flex h-8 max-w-full items-center gap-1.5 rounded-lg px-2 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted/60">
        <span className="truncate">{children}</span><ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => { if (v !== value) onChange(v as T); }}>
          {options.map((o) => <DropdownMenuRadioItem key={o.value} value={o.value} closeOnClick>{o.label}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LabelsField({ labels, suggestions, onSave }: { labels: string[]; suggestions: string[]; onSave: (labels: string[]) => void }) {
  const [text, setText] = useState("");
  const listId = useId();
  const add = () => {
    const label = text.trim();
    setText("");
    if (label && !labels.includes(label)) onSave([...labels, label]);
  };
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1.5 pl-2">
      {labels.map((l) => (
        <span key={l} className="flex max-w-full items-center gap-1 rounded-md bg-muted py-0.5 pr-1 pl-2 text-xs">
          <span className="truncate">{l}</span>
          <button type="button" aria-label={`Remove label ${l}`} className="rounded-sm text-muted-foreground hover:text-foreground" onClick={() => onSave(labels.filter((x) => x !== l))}><XIcon className="size-3" /></button>
        </span>
      ))}
      {labels.length < BOARD_LIMITS.labels && (
        <Input
          value={text} list={listId} maxLength={BOARD_LIMITS.label} aria-label="Add a label" placeholder="Add a label" className={cn(QUIET, "-ml-2 w-32")}
          onChange={(e) => setText(e.target.value)} onBlur={add} onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
        />
      )}
      <datalist id={listId}>{suggestions.filter((s) => !labels.includes(s)).map((s) => <option key={s} value={s} />)}</datalist>
    </span>
  );
}

// ---------------------------------------------------------------- Custom fields

function CustomValue({ field, value, onSave }: { field: BoardField; value: PropValue | undefined; onSave: (value: PropValue | null) => void }) {
  if (field.type === "checkbox") return <span className="px-2"><Checkbox aria-label={field.name} checked={value === true} onCheckedChange={(c) => onSave(c === true ? true : null)} /></span>;
  if (field.type === "date") return <DateField label={field.name} value={typeof value === "string" ? value : null} onSave={onSave} />;
  const save = (raw: string) => {
    const clean = cleanPropValue(field.type, raw);
    if (clean === undefined) toast.error(field.type === "number" ? "Enter a number." : field.type === "url" ? "Enter a web address." : "That text is too long.");
    else onSave(clean);
  };
  if (field.type !== "text") return <CheckedField key={String(value ?? "")} field={field} value={value} onSave={save} />;
  return <TextField label={field.name} value={String(value ?? "")} placeholder="Empty" maxLength={BOARD_LIMITS.text} onSave={save} />;
}

/** Numbers and links are checked when the field is left, not while they are half typed. */
function CheckedField({ field, value, onSave }: { field: BoardField; value: PropValue | undefined; onSave: (raw: string) => void }) {
  return (
    <>
      <Input
        defaultValue={String(value ?? "")} aria-label={field.name} placeholder="Empty" maxLength={BOARD_LIMITS.text} inputMode={field.type === "number" ? "decimal" : "url"} className={QUIET}
        onBlur={(e) => { if (e.target.value.trim() !== String(value ?? "")) onSave(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      />
      {field.type === "url" && typeof value === "string" && <a href={value} target="_blank" rel="noreferrer noopener" className={buttonVariants({ variant: "ghost", size: "sm" })}>Open</a>}
    </>
  );
}

function FieldName({ field, onRename, onDelete }: { field: BoardField; onRename: (name: string) => void; onDelete: () => void }) {
  const [renaming, setRenaming] = useState(false);
  if (renaming) {
    return (
      <Input
        autoFocus defaultValue={field.name} maxLength={BOARD_LIMITS.name} aria-label="Field name" className="h-7 px-1.5 text-foreground" onFocus={(e) => e.target.select()}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
        onBlur={(e) => { setRenaming(false); const name = e.target.value.trim(); if (name && name !== field.name) onRename(name); }}
      />
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger title={field.name} className="-mx-1 min-w-0 truncate rounded px-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">{field.name}</DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <DropdownMenuItem onClick={() => setRenaming(true)}>Rename field</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onClick={onDelete}>Delete field</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AddField({ onAdd }: { onAdd: (name: string, type: BoardFieldType) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<BoardFieldType>("text");
  const close = () => { setOpen(false); setName(""); setType("text"); };
  if (!open) return <Button variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground" onClick={() => setOpen(true)}><PlusIcon /> Add a field</Button>;
  return (
    <form className="mt-2 grid gap-2 rounded-xl border border-border p-3" onSubmit={async (e) => { e.preventDefault(); if (name.trim() && (await onAdd(name.trim(), type))) close(); }}>
      <div className="flex flex-wrap items-center gap-2">
        <Input autoFocus value={name} maxLength={BOARD_LIMITS.name} aria-label="Field name" placeholder="e.g. Sprint" className="min-w-40 flex-1" onChange={(e) => setName(e.target.value)} />
        <Picker label="Field type" value={type} options={FIELD_TYPES} onChange={setType}>{FIELD_TYPES.find((t) => t.value === type)!.label}</Picker>
        <Button type="submit" size="sm" disabled={!name.trim()}>Add</Button>
        <Button type="button" variant="ghost" size="sm" onClick={close}>Cancel</Button>
      </div>
      <p className="text-xs text-muted-foreground">It appears on every card.</p>
    </form>
  );
}
