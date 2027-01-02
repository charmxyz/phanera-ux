import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  BOARD_LIMITS, byPosition, cleanPropValue, isBoardDate, POSITION_STEP, positionBefore,
  type BoardCard, type BoardColumn, type BoardData, type BoardField, type CardPatch, type PropValue,
} from "@/lib/board/types";
import type { BoardCardRow, BoardColumnRow, BoardFieldRow, BoardPriority, FindingRow, Json, Severity } from "@/types/database";
import type { Result } from "@/lib/services/websites";

/**
 * The board (/dashboard/board). Same contract as the other services: user id in, ownership
 * checked here (every query is scoped to the user), Result out.
 */
type Db = ReturnType<typeof createAdminClient>;
type DbError = { code?: string; message: string } | null;

const START_COLUMNS = [
  { key: "todo", name: "To do", is_done: false },
  { key: "in_progress", name: "In progress", is_done: false },
  { key: "done", name: "Done", is_done: true },
];
const PRIORITY_OF: Record<Severity, BoardPriority> = { critical: "urgent", high: "high", medium: "medium", low: "low" };
const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

const FAILED = { ok: false, error: "That couldn't be saved. Try again." } as const;
const GONE = { ok: false, error: "This card is no longer on the board. Refresh the page." } as const;

/** The board's migration hasn't been run on this database yet. */
class BoardNotInstalled extends Error {}

function check(error: DbError) {
  if (!error) return;
  if (error.code === "PGRST205" || error.code === "42P01") throw new BoardNotInstalled(error.message);
  throw new Error(error.message);
}

/** Reads every row: the Data API returns at most 1,000 at a time. */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: DbError }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    check(error);
    rows.push(...(data ?? []));
    if ((data?.length ?? 0) < 1000) return rows;
  }
}

/**
 * While a page renders, React answers a repeated identical GET from memory, so reading again
 * after a write would return the old rows. Requests with their own signal are always sent.
 */
const fresh = () => new AbortController().signal;

type FindingLite = Pick<FindingRow, "id" | "test_id" | "title" | "severity" | "category" | "confidence" | "page_url" | "created_at">;

const toColumn = (c: BoardColumnRow): BoardColumn => ({ id: c.id, name: c.name, position: c.position, isDone: c.is_done });
const toField = (f: BoardFieldRow): BoardField => ({ id: f.id, name: f.name, type: f.type });
const toCard = (c: BoardCardRow, f?: FindingLite): BoardCard => ({
  id: c.id, columnId: c.column_id, position: c.position, title: c.title, notes: c.notes, priority: c.priority, owner: c.owner,
  dueDate: c.due_date, labels: c.labels, props: (c.props ?? {}) as Record<string, PropValue>, completedAt: c.completed_at, websiteId: c.website_id,
  finding: f ? { id: f.id, testId: f.test_id, severity: f.severity, category: f.category, confidence: f.confidence, pageUrl: f.page_url } : null,
});

async function columnsOf(db: Db, userId: string) {
  const { data, error } = await db.from("board_columns").select("*").eq("user_id", userId).abortSignal(fresh());
  check(error);
  return (data ?? []).sort(byPosition);
}

/**
 * The user's board, or null when its tables don't exist yet. Creates the starting columns on
 * the first visit, and a card for every finding that doesn't have one. Both are safe to
 * run twice at once.
 */
export async function loadBoardFor(userId: string): Promise<BoardData | null> {
  const db = createAdminClient();
  try {
    let columns = await columnsOf(db, userId);
    if (!columns.length) {
      const { error } = await db.from("board_columns").upsert(
        START_COLUMNS.map((c, i) => ({ ...c, user_id: userId, position: (i + 1) * POSITION_STEP })),
        { onConflict: "user_id,key", ignoreDuplicates: true },
      );
      check(error);
      columns = await columnsOf(db, userId);
    }

    const readCards = () => all<BoardCardRow>((a, b) => db.from("board_cards").select("*").eq("user_id", userId).order("id").range(a, b).abortSignal(fresh()));
    const [findings, existing, { data: fields, error: fieldsError }] = await Promise.all([
      all<FindingLite>((a, b) => db.from("findings").select("id, test_id, title, severity, category, confidence, page_url, created_at").eq("user_id", userId).order("id").range(a, b)),
      readCards(),
      db.from("board_fields").select("*").eq("user_id", userId),
    ]);
    check(fieldsError);

    let cards = existing;
    const onBoard = new Set(cards.map((c) => c.finding_id));
    const missing = findings.filter((f) => !onBoard.has(f.id));
    if (missing.length) {
      await addFindings(db, userId, missing, columns, cards);
      cards = await readCards();
    }

    const findingById = new Map(findings.map((f) => [f.id, f]));
    return {
      columns: columns.map(toColumn),
      fields: (fields ?? []).sort(byPosition).map(toField),
      cards: cards.filter((c) => !c.removed_at).map((c) => toCard(c, c.finding_id ? findingById.get(c.finding_id) : undefined)).sort(byPosition),
    };
  } catch (e) {
    if (e instanceof BoardNotInstalled) return null;
    throw e;
  }
}

/** New findings go to the bottom of the first open column: older tests first, then the most severe. */
async function addFindings(db: Db, userId: string, findings: FindingLite[], columns: BoardColumnRow[], cards: BoardCardRow[]) {
  const column = columns.find((c) => !c.is_done) ?? columns[0];
  const tests = await all<{ id: string; website_id: string; created_at: string }>((a, b) =>
    db.from("tests").select("id, website_id, created_at").eq("user_id", userId).order("id").range(a, b));
  const testById = new Map(tests.map((t) => [t.id, t]));
  const started = (f: FindingLite) => testById.get(f.test_id)?.created_at ?? f.created_at;
  const sorted = [...findings].sort((a, b) => started(a).localeCompare(started(b)) || SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || (a.id < b.id ? -1 : 1));
  const last = Math.max(0, ...cards.filter((c) => c.column_id === column.id).map((c) => c.position));
  const rows = sorted.map((f, i) => ({
    user_id: userId, column_id: column.id, finding_id: f.id, website_id: testById.get(f.test_id)?.website_id ?? null,
    title: f.title, priority: PRIORITY_OF[f.severity], position: last + (i + 1) * POSITION_STEP,
  }));
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await db.from("board_cards").upsert(rows.slice(i, i + 500), { onConflict: "finding_id", ignoreDuplicates: true });
    check(error);
  }
}

// ------------------------------------------------------------------ Cards

const Id = z.string().uuid();
const Title = z.string().trim().min(1, "Give the card a title.").max(BOARD_LIMITS.title, `Keep the title under ${BOARD_LIMITS.title} characters.`);
const Name = z.string().trim().min(1, "Give it a name.").max(BOARD_LIMITS.name, `Keep the name under ${BOARD_LIMITS.name} characters.`);
const Patch = z.object({
  title: Title,
  notes: z.string().max(BOARD_LIMITS.notes, "These notes are too long."),
  priority: z.enum(["urgent", "high", "medium", "low", "none"]),
  owner: z.string().trim().max(BOARD_LIMITS.owner, "This name is too long.").nullable(),
  dueDate: z.string().refine(isBoardDate, "That date isn't valid.").nullable(),
  labels: z.array(z.string().trim().min(1).max(BOARD_LIMITS.label, `Keep labels under ${BOARD_LIMITS.label} characters.`)).max(BOARD_LIMITS.labels, `A card can have up to ${BOARD_LIMITS.labels} labels.`),
  prop: z.object({ fieldId: Id, value: z.union([z.string(), z.number(), z.boolean()]).nullable() }),
}).partial();

const invalid = (e: z.ZodError) => ({ ok: false, error: e.issues[0]?.message ?? "That isn't valid." }) as const;

async function guard<R>(run: (db: Db) => Promise<R>): Promise<R | typeof FAILED> {
  try {
    return await run(createAdminClient());
  } catch (e) {
    console.error("[board]", e instanceof Error ? e.message : e);
    return FAILED;
  }
}

async function cardOf(db: Db, userId: string, cardId: string) {
  if (!Id.safeParse(cardId).success) return null;
  const { data, error } = await db.from("board_cards").select("*").eq("id", cardId).eq("user_id", userId).is("removed_at", null).maybeSingle();
  check(error);
  return data;
}

export function createCardFor(userId: string, columnId: string, title: string): Promise<Result<{ card: BoardCard }>> {
  return guard(async (db) => {
    const parsed = Title.safeParse(title);
    if (!parsed.success) return invalid(parsed.error);
    const column = (await columnsOf(db, userId)).find((c) => c.id === columnId);
    if (!column) return { ok: false, error: "This column no longer exists. Refresh the page." };
    const { count, error: countError } = await db.from("board_cards").select("id", { count: "exact", head: true }).eq("user_id", userId);
    check(countError);
    if ((count ?? 0) >= BOARD_LIMITS.cards) return { ok: false, error: "This board is full. Remove some cards first." };
    const { data: last, error: lastError } = await db.from("board_cards").select("position").eq("user_id", userId).eq("column_id", columnId).order("position", { ascending: false }).limit(1);
    check(lastError);
    const { data, error } = await db.from("board_cards").insert({
      user_id: userId, column_id: columnId, title: parsed.data, position: (last?.[0]?.position ?? 0) + POSITION_STEP,
      completed_at: column.is_done ? new Date().toISOString() : null,
    }).select("*").single();
    check(error);
    return { ok: true, card: toCard(data!) };
  });
}

export function updateCardFor(userId: string, cardId: string, patch: CardPatch): Promise<Result<object>> {
  return guard(async (db) => {
    const parsed = Patch.safeParse(patch);
    if (!parsed.success) return invalid(parsed.error);
    const card = await cardOf(db, userId, cardId);
    if (!card) return GONE;
    const { dueDate, prop, owner, labels, ...rest } = parsed.data;
    const update: Partial<BoardCardRow> = { ...rest, updated_at: new Date().toISOString() };
    if (dueDate !== undefined) update.due_date = dueDate;
    if (owner !== undefined) update.owner = owner || null;
    if (labels) update.labels = [...new Set(labels)];
    if (prop) {
      const { data: field, error } = await db.from("board_fields").select("type").eq("id", prop.fieldId).eq("user_id", userId).maybeSingle();
      check(error);
      if (!field) return { ok: false, error: "This field no longer exists. Refresh the page." };
      const value = cleanPropValue(field.type, prop.value);
      if (value === undefined) return { ok: false, error: "That value doesn't fit this field." };
      const props = { ...(card.props as Record<string, Json>) };
      if (value === null) delete props[prop.fieldId];
      else props[prop.fieldId] = value;
      update.props = props;
    }
    const { error } = await db.from("board_cards").update(update).eq("id", cardId).eq("user_id", userId);
    check(error);
    return { ok: true };
  });
}

/** Moves a card just before another one, or to the end of the column when `beforeId` is null. */
export function moveCardFor(userId: string, cardId: string, columnId: string, beforeId: string | null): Promise<Result<{ position: number; completedAt: string | null; renumbered: { id: string; position: number }[] }>> {
  return guard(async (db) => {
    const [card, columns] = await Promise.all([cardOf(db, userId, cardId), columnsOf(db, userId)]);
    if (!card) return GONE;
    const column = columns.find((c) => c.id === columnId);
    if (!column) return { ok: false, error: "This column no longer exists. Refresh the page." };
    const siblings = (await all<{ id: string; position: number }>((a, b) =>
      db.from("board_cards").select("id, position").eq("user_id", userId).eq("column_id", columnId).is("removed_at", null).neq("id", cardId).order("id").range(a, b))).sort(byPosition);

    let position = positionBefore(siblings, beforeId);
    let renumbered: { id: string; position: number }[] = [];
    if (position === null) {
      // No room left between two cards: space the column out again.
      renumbered = siblings.map((s, i) => ({ id: s.id, position: (i + 1) * POSITION_STEP }));
      for (const s of renumbered) {
        const { error } = await db.from("board_cards").update({ position: s.position }).eq("id", s.id).eq("user_id", userId);
        check(error);
      }
      position = positionBefore(renumbered, beforeId)!;
    }

    const now = new Date().toISOString();
    const completedAt = column.is_done ? (card.completed_at ?? now) : null;
    const { error } = await db.from("board_cards").update({ column_id: columnId, position, completed_at: completedAt, updated_at: now }).eq("id", cardId).eq("user_id", userId);
    check(error);
    return { ok: true, position, completedAt, renumbered };
  });
}

/** A finding's card is only hidden, so the finding isn't added again. The finding stays in its report. */
export function removeCardFor(userId: string, cardId: string): Promise<Result<object>> {
  return guard(async (db) => {
    const card = await cardOf(db, userId, cardId);
    if (!card) return GONE;
    const { error } = card.finding_id
      ? await db.from("board_cards").update({ removed_at: new Date().toISOString() }).eq("id", cardId).eq("user_id", userId)
      : await db.from("board_cards").delete().eq("id", cardId).eq("user_id", userId);
    check(error);
    return { ok: true };
  });
}

// ---------------------------------------------------------------- Columns

export function createColumnFor(userId: string, name: string): Promise<Result<{ column: BoardColumn }>> {
  return guard(async (db) => {
    const parsed = Name.safeParse(name);
    if (!parsed.success) return invalid(parsed.error);
    const columns = await columnsOf(db, userId);
    if (columns.length >= BOARD_LIMITS.columns) return { ok: false, error: `A board can have up to ${BOARD_LIMITS.columns} columns.` };
    // New steps usually belong before the finished work, so "Done" stays last.
    const last = columns.at(-1);
    const position = positionBefore(columns, last?.is_done ? last.id : null) ?? (last?.position ?? 0) + POSITION_STEP;
    const { data, error } = await db.from("board_columns").insert({ user_id: userId, name: parsed.data, position }).select("*").single();
    check(error);
    return { ok: true, column: toColumn(data!) };
  });
}

export function updateColumnFor(userId: string, columnId: string, patch: { name?: string; isDone?: boolean }): Promise<Result<object>> {
  return guard(async (db) => {
    const parsed = z.object({ name: Name.optional(), isDone: z.boolean().optional() }).safeParse(patch);
    if (!parsed.success) return invalid(parsed.error);
    const { name, isDone } = parsed.data;
    const columns = await columnsOf(db, userId);
    const column = columns.find((c) => c.id === columnId);
    if (!column) return { ok: false, error: "This column no longer exists. Refresh the page." };
    const changesDone = isDone !== undefined && isDone !== column.is_done;
    if (changesDone && !columns.some((c) => c.id !== columnId && c.is_done !== isDone)) return { ok: false, error: NEEDS_BOTH };
    const { error } = await db.from("board_columns").update({ ...(name && { name }), ...(isDone !== undefined && { is_done: isDone }) }).eq("id", columnId).eq("user_id", userId);
    check(error);
    if (changesDone) {
      const { error: cardsError } = await db.from("board_cards").update({ completed_at: isDone ? new Date().toISOString() : null }).eq("column_id", columnId).eq("user_id", userId);
      check(cardsError);
    }
    return { ok: true };
  });
}

const NEEDS_BOTH = "Keep at least one column for open work and one for finished work.";

export function moveColumnFor(userId: string, columnId: string, beforeId: string | null): Promise<Result<{ columns: BoardColumn[] }>> {
  return guard(async (db) => {
    const columns = await columnsOf(db, userId);
    const column = columns.find((c) => c.id === columnId);
    if (!column) return { ok: false, error: "This column no longer exists. Refresh the page." };
    const rest = columns.filter((c) => c.id !== columnId);
    const at = beforeId ? rest.findIndex((c) => c.id === beforeId) : -1;
    rest.splice(at === -1 ? rest.length : at, 0, column);
    // At most a dozen columns, so renumber them all.
    const moved = rest.map((c, i) => ({ ...c, position: (i + 1) * POSITION_STEP }));
    const results = await Promise.all(moved.map((c) => db.from("board_columns").update({ position: c.position }).eq("id", c.id).eq("user_id", userId)));
    for (const r of results) check(r.error);
    return { ok: true, columns: moved.map(toColumn) };
  });
}

/** Deletes a column. Its cards move to the end of a neighbouring column, which is returned. */
export function deleteColumnFor(userId: string, columnId: string): Promise<Result<{ movedTo: string; cards: { id: string; position: number; completedAt: string | null }[] }>> {
  return guard(async (db) => {
    const columns = await columnsOf(db, userId);
    const column = columns.find((c) => c.id === columnId);
    if (!column) return { ok: false, error: "This column no longer exists. Refresh the page." };
    const target = columnAfterDelete(columns, column);
    if (!target) return { ok: false, error: NEEDS_BOTH };

    const read = (id: string) => all<BoardCardRow>((a, b) => db.from("board_cards").select("*").eq("user_id", userId).eq("column_id", id).order("id").range(a, b));
    const [moving, there] = await Promise.all([read(columnId), read(target.id)]);
    const last = Math.max(0, ...there.map((c) => c.position));
    const now = new Date().toISOString();
    const moved = moving.sort(byPosition).map((c, i) => ({ ...c, column_id: target.id, position: last + (i + 1) * POSITION_STEP, completed_at: target.is_done ? (c.completed_at ?? now) : null }));
    for (let i = 0; i < moved.length; i += 500) {
      const { error } = await db.from("board_cards").upsert(moved.slice(i, i + 500));
      check(error);
    }
    const { error } = await db.from("board_columns").delete().eq("id", columnId).eq("user_id", userId);
    check(error);
    return { ok: true, movedTo: target.id, cards: moved.map((c) => ({ id: c.id, position: c.position, completedAt: c.completed_at })) };
  });
}

/** The closest column of the same kind (open or finished), looking left first. Null if it's the only one. */
function columnAfterDelete(columns: BoardColumnRow[], column: BoardColumnRow) {
  const i = columns.indexOf(column);
  const same = (c: BoardColumnRow) => c.is_done === column.is_done;
  return columns.slice(0, i).reverse().find(same) ?? columns.slice(i + 1).find(same) ?? null;
}

// ----------------------------------------------------------------- Fields

export function createFieldFor(userId: string, name: string, type: string): Promise<Result<{ field: BoardField }>> {
  return guard(async (db) => {
    const parsed = z.object({ name: Name, type: z.enum(["text", "number", "date", "checkbox", "url"]) }).safeParse({ name, type });
    if (!parsed.success) return invalid(parsed.error);
    const { data: fields, error: readError } = await db.from("board_fields").select("id, position").eq("user_id", userId);
    check(readError);
    if ((fields?.length ?? 0) >= BOARD_LIMITS.fields) return { ok: false, error: `A board can have up to ${BOARD_LIMITS.fields} fields.` };
    const { data, error } = await db.from("board_fields").insert({ user_id: userId, ...parsed.data, position: positionBefore(fields ?? [], null)! }).select("*").single();
    check(error);
    return { ok: true, field: toField(data!) };
  });
}

export function renameFieldFor(userId: string, fieldId: string, name: string): Promise<Result<object>> {
  return guard(async (db) => {
    const parsed = z.object({ id: Id, name: Name }).safeParse({ id: fieldId, name });
    if (!parsed.success) return invalid(parsed.error);
    const { error } = await db.from("board_fields").update({ name: parsed.data.name }).eq("id", fieldId).eq("user_id", userId);
    check(error);
    return { ok: true };
  });
}

/** Values already saved on cards are left in place; without the field they are never shown. */
export function deleteFieldFor(userId: string, fieldId: string): Promise<Result<object>> {
  return guard(async (db) => {
    if (!Id.safeParse(fieldId).success) return FAILED;
    const { error } = await db.from("board_fields").delete().eq("id", fieldId).eq("user_id", userId);
    check(error);
    return { ok: true };
  });
}
