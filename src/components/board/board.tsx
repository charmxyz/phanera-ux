"use client";

import { useState } from "react";
import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, pointerWithin, TouchSensor, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragOverEvent, type KeyboardCoordinateGetter, type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import * as actions from "@/app/actions/board";
import { CardPanel } from "@/components/board/card-panel";
import { SortableTile, Tile } from "@/components/board/card-tile";
import { AddColumn, Column, columnDropId } from "@/components/board/column";
import { StartTest, StartTestBanner, type TestState } from "@/components/board/start-test";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { byPosition, positionBefore, PRIORITIES, type BoardCard, type BoardData, type BoardField, type CardPatch } from "@/lib/board/types";
import { cn } from "@/lib/utils";

type Lists = Record<string, string[]>;
type Confirm = { title: string; body: string; action: string; run: () => void };

const ALL = "all";
const NO_OWNER = "none";

const isColumn = (id: UniqueIdentifier) => String(id).startsWith("column:");

/** What is under the pointer, or under the middle of the card when it's moved with the keyboard. A card wins over its column. */
const collide: CollisionDetection = (args) => {
  const { left, top, width, height } = args.collisionRect;
  const hits = pointerWithin({ ...args, pointerCoordinates: args.pointerCoordinates ?? { x: left + width / 2, y: top + height / 2 } });
  const cards = hits.filter((h) => !isColumn(h.id));
  return cards.length ? cards : hits;
};

/** Up and down move past the next card; left and right go to the top of the next column. */
const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const by = event.code === "ArrowRight" ? 1 : event.code === "ArrowLeft" ? -1 : 0;
  if (!by) return sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { collisionRect, droppableRects } = args.context;
  if (!collisionRect) return;
  const rects = [...droppableRects].filter(([id]) => isColumn(id)).map(([, rect]) => rect).sort((a, b) => a.left - b.left);
  const middle = collisionRect.left + collisionRect.width / 2;
  const next = rects[rects.findIndex((r) => middle >= r.left && middle <= r.right) + by];
  return next && { x: next.left + 12, y: next.top + 54 };
};

export function Board({ data, websites, tests, me, initialWebsite }: {
  data: BoardData;
  websites: { id: string; domain: string }[];
  tests: TestState;
  /** Suggested as an owner. */
  me: string;
  initialWebsite: string | null;
}) {
  const [loaded, setLoaded] = useState(data);
  const [columns, setColumns] = useState(data.columns);
  const [fields, setFields] = useState(data.fields);
  const [cards, setCards] = useState(data.cards);
  const [saving, setSaving] = useState(0);
  // The page was read again (a new visit, or while a test runs): show what it has. If a change is
  // still being saved, this copy may be from before it, so only take the cards that are new.
  if (loaded !== data) {
    setLoaded(data);
    if (saving) {
      setCards((all) => [...all, ...data.cards.filter((c) => !all.some((x) => x.id === c.id))]);
    } else {
      setColumns(data.columns);
      setFields(data.fields);
      setCards(data.cards);
    }
  }

  const [openId, setOpenId] = useState<string | null>(null);
  const [ownBoard, setOwnBoard] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [drag, setDrag] = useState<{ id: string; lists: Lists } | null>(null);

  const [query, setQuery] = useState("");
  const [website, setWebsite] = useState(initialWebsite ?? ALL);
  const [priority, setPriority] = useState(ALL);
  const [owner, setOwner] = useState(ALL);

  // Space picks a card up; Enter is left for opening it.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates, keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] } }),
  );

  const cardById = new Map(cards.map((c) => [c.id, c]));
  const columnById = new Map(columns.map((c) => [c.id, c]));
  const domainById = new Map(websites.map((w) => [w.id, w.domain]));
  const isDone = (c: BoardCard) => columnById.get(c.columnId)?.isDone ?? false;
  const unique = (values: (string | null)[]) => [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) => a.localeCompare(b));
  const owners = unique(cards.map((c) => c.owner));
  const labels = unique(cards.flatMap((c) => c.labels));
  const boardWebsites = websites.filter((w) => cards.some((c) => c.websiteId === w.id));

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = words.length > 0 || [website, priority, owner].some((f) => f !== ALL);
  const matches = (c: BoardCard) => {
    if (website !== ALL && c.websiteId !== website) return false;
    if (priority !== ALL && c.priority !== priority) return false;
    if (owner !== ALL && (owner === NO_OWNER ? c.owner !== null : c.owner !== owner)) return false;
    const text = [c.title, c.notes, c.owner, c.finding?.category.replace(/_/g, " "), c.finding?.pageUrl, ...c.labels].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  };
  const clearFilters = () => { setQuery(""); setWebsite(ALL); setPriority(ALL); setOwner(ALL); };

  const visible: Lists = Object.fromEntries(columns.map((c) => [c.id, [] as string[]]));
  for (const c of [...cards].sort(byPosition)) if (matches(c)) visible[c.columnId]?.push(c.id);
  const lists = drag?.lists ?? visible;
  const order = columns.flatMap((c) => visible[c.id]);
  const openAt = openId ? order.indexOf(openId) : -1;

  /** Runs an action, and turns a lost connection into an ordinary error. */
  async function send<T>(action: Promise<T>) {
    setSaving((n) => n + 1);
    try {
      return await action;
    } catch {
      return { ok: false, error: "Couldn't reach Phanera. Check your connection and try again." } as const;
    } finally {
      setSaving((n) => n - 1);
    }
  }

  const patchCard = (id: string, patch: Partial<BoardCard>) => setCards((all) => all.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  // ---------------------------------------------------------------- Cards

  async function move(id: string, columnId: string, beforeId: string | null) {
    const before = cardById.get(id);
    if (!before) return;
    const siblings = cards.filter((c) => c.columnId === columnId && c.id !== id);
    // With no room between two cards the server renumbers the column and sends the new order back.
    const position = positionBefore(siblings, beforeId) ?? siblings.find((c) => c.id === beforeId)!.position;
    const done = columnById.get(columnId)?.isDone;
    patchCard(id, { columnId, position, completedAt: done ? (before.completedAt ?? new Date().toISOString()) : null });
    const res = await send(actions.moveCard(id, columnId, beforeId));
    if (!res.ok) {
      patchCard(id, { columnId: before.columnId, position: before.position, completedAt: before.completedAt });
      return void toast.error(res.error);
    }
    const positions = new Map(res.renumbered.map((c) => [c.id, c.position]));
    setCards((all) => all.map((c) => (c.id === id ? { ...c, position: res.position, completedAt: res.completedAt } : positions.has(c.id) ? { ...c, position: positions.get(c.id)! } : c)));
  }

  function toggleDone(card: BoardCard) {
    const done = isDone(card);
    const target = columns.find((c) => c.isDone !== done);
    if (!target) return;
    const first = cards.filter((c) => c.columnId === target.id).sort(byPosition)[0];
    void move(card.id, target.id, first?.id ?? null);
  }

  async function update(card: BoardCard, patch: CardPatch) {
    const { prop, ...plain } = patch;
    const withProp = (props: BoardCard["props"], value: BoardCard["props"][string] | null | undefined) => {
      const next = { ...props };
      if (value === null || value === undefined) delete next[prop!.fieldId];
      else next[prop!.fieldId] = value;
      return next;
    };
    const apply = (values: Partial<BoardCard>, value?: BoardCard["props"][string] | null) =>
      setCards((all) => all.map((c) => (c.id === card.id ? { ...c, ...values, ...(prop && { props: withProp(c.props, value) }) } : c)));
    apply(plain, prop?.value);
    const res = await send(actions.updateCard(card.id, patch));
    if (res.ok) return;
    apply(Object.fromEntries(Object.keys(plain).map((k) => [k, card[k as keyof BoardCard]])), prop && card.props[prop.fieldId]);
    toast.error(res.error);
  }

  async function addCard(columnId: string, title: string) {
    const res = await send(actions.createCard(columnId, title));
    if (!res.ok) { toast.error(res.error); return false; }
    setCards((all) => [...all, res.card]);
    // A new card never matches most filters, so it would seem to vanish.
    if (filtered) clearFilters();
    return true;
  }

  function askRemove(card: BoardCard) {
    setConfirm({
      title: "Remove this card?",
      body: card.finding ? "Its notes and fields are removed with it. The finding stays in the test report, but won't come back to the board." : "The card and its notes are deleted. This can't be undone.",
      action: "Remove card",
      run: async () => {
        setOpenId(null);
        setCards((all) => all.filter((c) => c.id !== card.id));
        const res = await send(actions.removeCard(card.id));
        if (res.ok) return;
        setCards((all) => [...all, card]);
        toast.error(res.error);
      },
    });
  }

  // -------------------------------------------------------------- Columns

  async function addColumn(name: string) {
    const res = await send(actions.createColumn(name));
    if (!res.ok) { toast.error(res.error); return false; }
    setColumns((all) => [...all, res.column].sort(byPosition));
    return true;
  }

  async function renameColumn(id: string, name: string) {
    const before = columnById.get(id)!.name;
    const set = (n: string) => setColumns((all) => all.map((c) => (c.id === id ? { ...c, name: n } : c)));
    set(name);
    const res = await send(actions.updateColumn(id, { name }));
    if (!res.ok) { set(before); toast.error(res.error); }
  }

  async function toggleColumnDone(id: string) {
    const next = !columnById.get(id)!.isDone;
    const res = await send(actions.updateColumn(id, { isDone: next }));
    if (!res.ok) return void toast.error(res.error);
    setColumns((all) => all.map((c) => (c.id === id ? { ...c, isDone: next } : c)));
    setCards((all) => all.map((c) => (c.columnId === id ? { ...c, completedAt: next ? new Date().toISOString() : null } : c)));
  }

  async function shiftColumn(index: number, by: -1 | 1) {
    const before = columns;
    setColumns(arrayMove(columns, index, index + by));
    const beforeId = (by === -1 ? columns[index - 1]?.id : columns[index + 2]?.id) ?? null;
    const res = await send(actions.moveColumn(columns[index].id, beforeId));
    if (res.ok) setColumns(res.columns);
    else { setColumns(before); toast.error(res.error); }
  }

  function askDeleteColumn(id: string) {
    const count = cards.filter((c) => c.columnId === id).length;
    const run = async () => {
      const res = await send(actions.deleteColumn(id));
      if (!res.ok) return void toast.error(res.error);
      const moved = new Map(res.cards.map((c) => [c.id, c]));
      setCards((all) => all.map((c) => (moved.has(c.id) ? { ...c, columnId: res.movedTo, position: moved.get(c.id)!.position, completedAt: moved.get(c.id)!.completedAt } : c)));
      setColumns((all) => all.filter((c) => c.id !== id));
    };
    if (!count) return void run();
    setConfirm({ title: `Delete "${columnById.get(id)!.name}"?`, body: `Its ${count === 1 ? "card moves" : `${count} cards move`} to the next column.`, action: "Delete column", run });
  }

  // --------------------------------------------------------------- Fields

  async function addField(name: string, type: BoardField["type"]) {
    const res = await send(actions.createField(name, type));
    if (!res.ok) { toast.error(res.error); return false; }
    setFields((all) => [...all, res.field]);
    return true;
  }

  async function renameField(id: string, name: string) {
    const before = fields.find((f) => f.id === id)!.name;
    const set = (n: string) => setFields((all) => all.map((f) => (f.id === id ? { ...f, name: n } : f)));
    set(name);
    const res = await send(actions.renameField(id, name));
    if (!res.ok) { set(before); toast.error(res.error); }
  }

  function askDeleteField(field: BoardField) {
    setConfirm({
      title: `Delete "${field.name}"?`, body: "It's removed from every card, along with what was filled in.", action: "Delete field",
      run: async () => {
        const res = await send(actions.deleteField(field.id));
        if (res.ok) setFields((all) => all.filter((f) => f.id !== field.id));
        else toast.error(res.error);
      },
    });
  }

  // ------------------------------------------------------------- Dragging

  const columnOf = (id: UniqueIdentifier, from: Lists) =>
    isColumn(id) ? columns.find((c) => columnDropId(c.id) === id)?.id : columns.find((c) => from[c.id].includes(String(id)))?.id;

  /** Between columns, the card moves into the other list while it is still held. */
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over || !drag) return;
    const id = String(active.id);
    const from = columnOf(id, drag.lists);
    const to = columnOf(over.id, drag.lists);
    if (!from || !to || from === to) return;
    const target = [...drag.lists[to]];
    const at = target.indexOf(String(over.id));
    const below = active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
    target.splice(at === -1 ? target.length : at + (below ? 1 : 0), 0, id);
    setDrag({ id, lists: { ...drag.lists, [from]: drag.lists[from].filter((x) => x !== id), [to]: target } });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!drag) return;
    setDrag(null);
    const id = String(active.id);
    const columnId = columnOf(id, drag.lists);
    if (!over || !columnId) return;
    let list = drag.lists[columnId];
    const to = list.indexOf(String(over.id));
    if (to !== -1) list = arrayMove(list, list.indexOf(id), to);
    const beforeId = list[list.indexOf(id) + 1] ?? null;
    const was = visible[cardById.get(id)!.columnId];
    if (cardById.get(id)!.columnId === columnId && (was[was.indexOf(id) + 1] ?? null) === beforeId) return;
    void move(id, columnId, beforeId);
  }

  // What a screen reader says while a card is being moved.
  const place = (id: UniqueIdentifier) => columns.find((c) => c.id === columnOf(id, lists))?.name ?? "the board";
  const titleOf = (id: UniqueIdentifier) => cardById.get(String(id))?.title ?? "Card";
  const accessibility = {
    screenReaderInstructions: { draggable: "Press Enter to open this card. To move it, press Space, use the arrow keys, then press Space again. Press Escape to cancel." },
    announcements: {
      onDragStart: ({ active }: { active: { id: UniqueIdentifier } }) => `Picked up ${titleOf(active.id)}, in ${place(active.id)}.`,
      onDragOver: ({ active, over }: { active: { id: UniqueIdentifier }; over: { id: UniqueIdentifier } | null }) => (over ? `${titleOf(active.id)} is over ${place(over.id)}.` : undefined),
      onDragEnd: ({ active, over }: { active: { id: UniqueIdentifier }; over: { id: UniqueIdentifier } | null }) => `${titleOf(active.id)} was dropped in ${place(over?.id ?? active.id)}.`,
      onDragCancel: ({ active }: { active: { id: UniqueIdentifier } }) => `${titleOf(active.id)} was put back.`,
    },
  };

  // --------------------------------------------------------------- Render

  const hasFindings = cards.some((c) => c.finding);
  if (!cards.length && !tests.hasResults && !ownBoard) return <StartTest tests={tests} seed={me} onAddOwn={() => setOwnBoard(true)} />;

  const doneCount = cards.filter(isDone).length;
  const open = openId ? (cardById.get(openId) ?? null) : null;
  const dragged = drag ? cardById.get(drag.id) : undefined;
  const domainOf = (c: BoardCard) => (boardWebsites.length > 1 && c.websiteId ? domainById.get(c.websiteId) : undefined);

  return (
    <div className="grid min-w-0 gap-5">
      {(!hasFindings || tests.activeTestId) && <StartTestBanner tests={tests} />}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-60">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search cards" placeholder="Search cards" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
        </div>
        {(boardWebsites.length > 1 || website !== ALL) && (
          <Filter label="Website" value={website} onChange={setWebsite} options={[{ value: ALL, label: "All websites" }, ...boardWebsites.map((w) => ({ value: w.id, label: w.domain }))]} />
        )}
        <Filter label="Priority" value={priority} onChange={setPriority} options={[{ value: ALL, label: "Any priority" }, ...PRIORITIES]} />
        {owners.length > 0 && <Filter label="Owner" value={owner} onChange={setOwner} options={[{ value: ALL, label: "Any owner" }, ...owners.map((o) => ({ value: o, label: o })), { value: NO_OWNER, label: "No owner" }]} />}
        {filtered && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={clearFilters}><XIcon /> Clear</Button>}
        {cards.length > 0 && (
          <div className="ml-auto flex items-center gap-2.5 text-xs text-muted-foreground tabular-nums">
            <Progress value={(doneCount / cards.length) * 100} className="h-1.5 w-24" aria-label="Cards done" />{doneCount} of {cards.length} done
          </div>
        )}
      </div>

      <DndContext
        id="board" accessibility={accessibility} sensors={sensors} collisionDetection={collide}
        onDragStart={({ active }) => setDrag({ id: String(active.id), lists: visible })} onDragOver={onDragOver} onDragEnd={onDragEnd} onDragCancel={() => setDrag(null)}
      >
        <div className={cn("-mx-4 flex items-stretch gap-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8", !drag && "max-sm:snap-x max-sm:snap-mandatory max-sm:scroll-px-4")}>
          {columns.map((col, i) => (
            <Column
              key={col.id} column={col} cardIds={lists[col.id]} count={lists[col.id].length} first={i === 0} last={i === columns.length - 1} filtered={filtered}
              onAddCard={(title) => addCard(col.id, title)} onRename={(name) => renameColumn(col.id, name)} onMove={(by) => shiftColumn(i, by)}
              onToggleDone={() => toggleColumnDone(col.id)} onDelete={() => askDeleteColumn(col.id)}
            >
              {lists[col.id].map((id) => {
                const card = cardById.get(id);
                return card && <SortableTile key={id} card={card} done={col.isDone} domain={domainOf(card)} onOpen={() => setOpenId(id)} onToggleDone={() => toggleDone(card)} />;
              })}
            </Column>
          ))}
          <AddColumn onAdd={addColumn} />
        </div>
        <DragOverlay>{dragged && <Tile card={dragged} done={isDone(dragged)} domain={domainOf(dragged)} lifted />}</DragOverlay>
      </DndContext>

      <CardPanel
        card={open} prevId={openAt > 0 ? order[openAt - 1] : null} nextId={openAt >= 0 ? (order[openAt + 1] ?? null) : null} onOpen={setOpenId}
        columns={columns} fields={fields} owners={unique([me, ...owners])} labels={labels}
        onUpdate={(patch) => open && update(open, patch)} onMove={(columnId) => open && move(open.id, columnId, null)} onToggleDone={() => open && toggleDone(open)}
        onRemove={() => open && askRemove(open)} onAddField={addField} onRenameField={renameField} onDeleteField={askDeleteField}
      />

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{confirm?.title}</DialogTitle><DialogDescription>{confirm?.body}</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { confirm?.run(); setConfirm(null); }}>{confirm?.action}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Filter({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" aria-label={label} className={cn("max-w-48 font-normal", value === ALL && "text-muted-foreground")} />}>
        <span className="truncate">{options.find((o) => o.value === value)?.label ?? label}</span><ChevronDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-52">
        <DropdownMenuRadioGroup value={value} onValueChange={(v) => onChange(v as string)}>
          {options.map((o) => <DropdownMenuRadioItem key={o.value} value={o.value} closeOnClick><span className="truncate">{o.label}</span></DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
