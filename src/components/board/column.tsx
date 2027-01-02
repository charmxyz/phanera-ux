"use client";

import { useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, EllipsisIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuCheckboxItem, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { BOARD_LIMITS, type BoardColumn } from "@/lib/board/types";
import { cn } from "@/lib/utils";

export const columnDropId = (id: string) => `column:${id}`;

export function Column({
  column, cardIds, count, first, last, filtered, onAddCard, onRename, onMove, onToggleDone, onDelete, children,
}: {
  column: BoardColumn;
  cardIds: string[];
  count: number;
  first: boolean;
  last: boolean;
  filtered: boolean;
  onAddCard: (title: string) => Promise<boolean>;
  onRename: (name: string) => void;
  onMove: (by: -1 | 1) => void;
  onToggleDone: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnDropId(column.id) });
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);

  return (
    <section ref={setNodeRef} aria-label={column.name} className={cn("flex w-[82vw] min-w-0 shrink-0 snap-start flex-col rounded-2xl bg-[#f6f6f7] transition-colors sm:w-72 sm:flex-1 sm:basis-72", isOver && "bg-[#efeff1]")}>
      <div className="flex items-center gap-2 px-4 pt-3.5 pb-2">
        <span className={cn("size-2 shrink-0 rounded-full", column.isDone ? "bg-success" : first ? "bg-muted-foreground/50" : "bg-warning")} />
        {renaming ? (
          <Input
            autoFocus defaultValue={column.name} maxLength={BOARD_LIMITS.name} aria-label="Column name" className="h-7 bg-background"
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.currentTarget.value = column.name; e.currentTarget.blur(); } }}
            onBlur={(e) => { setRenaming(false); const name = e.target.value.trim(); if (name && name !== column.name) onRename(name); }}
          />
        ) : (
          <>
            <h2 className="truncate font-medium" onDoubleClick={() => setRenaming(true)}>{column.name}</h2>
            <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground tabular-nums">{count}</span>
          </>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="-mr-1.5 ml-auto text-muted-foreground" aria-label={`${column.name} column options`} />}><EllipsisIcon /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={() => setRenaming(true)}><PencilIcon /> Rename</DropdownMenuItem>
            <DropdownMenuItem disabled={first} onClick={() => onMove(-1)}><ArrowLeftIcon /> Move left</DropdownMenuItem>
            <DropdownMenuItem disabled={last} onClick={() => onMove(1)}><ArrowRightIcon /> Move right</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem checked={column.isDone} onCheckedChange={onToggleDone}><CheckIcon /> Counts as done</DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDelete}><Trash2Icon /> Delete column</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex min-h-24 flex-1 flex-col gap-2.5 overflow-y-auto px-2.5 py-1 sm:max-h-[max(26rem,calc(100svh-22rem))] sm:px-3">
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>{children}</SortableContext>
        {count === 0 && (
          <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">{filtered ? "No matching cards" : "Drop cards here"}</p>
        )}
      </div>

      <div className="p-2.5 sm:px-3">
        {adding ? (
          <AddCard onAdd={onAddCard} onClose={() => setAdding(false)} />
        ) : (
          <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={() => setAdding(true)}><PlusIcon /> Add card</Button>
        )}
      </div>
    </section>
  );
}

/** Stays open after Enter, so several cards can be added in a row. */
function AddCard({ onAdd, onClose }: { onAdd: (title: string) => Promise<boolean>; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const add = async () => {
    const text = title.trim();
    if (!text) return;
    setTitle("");
    input.current?.focus();
    if (!(await onAdd(text))) setTitle((now) => now || text);
  };
  return (
    <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }} onBlur={(e) => { if (!title.trim() && !e.currentTarget.contains(e.relatedTarget)) onClose(); }}>
      <textarea
        ref={input} autoFocus rows={2} value={title} maxLength={BOARD_LIMITS.title} aria-label="Card title" placeholder="What needs doing?"
        onChange={(e) => setTitle(e.target.value.replace(/\n/g, " "))}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); void add(); } if (e.key === "Escape") onClose(); }}
        className="w-full resize-none rounded-xl border border-input bg-background p-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!title.trim()}>Add card</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

export function AddColumn({ onAdd }: { onAdd: (name: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  if (!open) {
    return <Button variant="ghost" className="h-12 shrink-0 self-start rounded-2xl border border-dashed border-border px-4 text-muted-foreground" onClick={() => setOpen(true)}><PlusIcon /> Add column</Button>;
  }
  const close = () => { setOpen(false); setName(""); };
  return (
    <form
      className="grid w-64 shrink-0 gap-2 self-start rounded-2xl bg-[#f6f6f7] p-3"
      onSubmit={async (e) => { e.preventDefault(); if (name.trim() && (await onAdd(name.trim()))) close(); }}
    >
      <Input autoFocus value={name} maxLength={BOARD_LIMITS.name} aria-label="Column name" placeholder="e.g. In review" className="bg-background" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") close(); }} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!name.trim()}>Add column</Button>
        <Button type="button" variant="ghost" size="sm" onClick={close}>Cancel</Button>
      </div>
    </form>
  );
}
