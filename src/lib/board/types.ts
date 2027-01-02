import type { BoardFieldType, BoardPriority, Confidence, Severity } from "@/types/database";

/** Board data and rules shared by the page, the client and the server actions. */

export type BoardColumn = { id: string; name: string; position: number; isDone: boolean };
export type BoardField = { id: string; name: string; type: BoardFieldType };
export type PropValue = string | number | boolean;

export type BoardCard = {
  id: string;
  columnId: string;
  position: number;
  title: string;
  notes: string;
  priority: BoardPriority;
  owner: string | null;
  /** YYYY-MM-DD */
  dueDate: string | null;
  labels: string[];
  props: Record<string, PropValue>;
  completedAt: string | null;
  websiteId: string | null;
  /** What the test found. Null for cards people add themselves. */
  finding: { id: string; testId: string; severity: Severity; category: string; confidence: Confidence; pageUrl: string | null } | null;
};

export type BoardData = { columns: BoardColumn[]; fields: BoardField[]; cards: BoardCard[] };

/** The fields of a card that can be edited in its panel. `prop` sets one custom field; null clears it. */
export type CardPatch = Partial<Pick<BoardCard, "title" | "notes" | "priority" | "owner" | "dueDate" | "labels">> & {
  prop?: { fieldId: string; value: PropValue | null };
};

export const PRIORITIES: { value: BoardPriority; label: string; cls: string; dot: string }[] = [
  { value: "urgent", label: "Urgent", cls: "bg-destructive text-white", dot: "bg-destructive" },
  { value: "high", label: "High", cls: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  { value: "medium", label: "Medium", cls: "bg-warning/10 text-warning", dot: "bg-warning" },
  { value: "low", label: "Low", cls: "bg-muted text-muted-foreground", dot: "bg-muted-foreground/50" },
  { value: "none", label: "No priority", cls: "text-muted-foreground", dot: "bg-border" },
];

export const FIELD_TYPES: { value: BoardFieldType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "checkbox", label: "Checkbox" },
  { value: "url", label: "Link" },
];

export const BOARD_LIMITS = { columns: 12, fields: 20, cards: 5000, title: 200, notes: 20_000, owner: 80, label: 30, labels: 10, name: 40, text: 500 };

export const POSITION_STEP = 1000;
const MIN_GAP = 1e-6;

type Placed = { id: string; position: number };

/** Order on the board. The id settles ties, so the server and the browser always agree. */
export const byPosition = (a: Placed, b: Placed) => a.position - b.position || (a.id < b.id ? -1 : 1);

/**
 * The position that puts an item just before `beforeId`, or last when that's null.
 * `siblings` is everything else in the list. Null when the neighbours are too close
 * together to fit anything between them, and the list needs renumbering.
 */
export function positionBefore(siblings: Placed[], beforeId: string | null): number | null {
  const sorted = [...siblings].sort(byPosition);
  const i = beforeId ? sorted.findIndex((s) => s.id === beforeId) : -1;
  if (i === -1) return sorted.length ? sorted[sorted.length - 1].position + POSITION_STEP : POSITION_STEP;
  if (i === 0) return sorted[0].position - POSITION_STEP;
  const [prev, next] = [sorted[i - 1].position, sorted[i].position];
  return next - prev < MIN_GAP ? null : (prev + next) / 2;
}

/** A real calendar date as YYYY-MM-DD. JavaScript rolls 30 February over to March, so check it survives. */
export function isBoardDate(v: string) {
  const d = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

/** A custom field value in the form it is stored in, null to clear it, or undefined when it doesn't fit the field. */
export function cleanPropValue(type: BoardFieldType, raw: unknown): PropValue | null | undefined {
  if (raw === null || raw === "") return null;
  if (type === "checkbox") return typeof raw === "boolean" ? raw || null : undefined;
  if (type === "number") {
    const n = typeof raw === "number" ? raw : Number(String(raw).trim());
    return Number.isFinite(n) ? n : undefined;
  }
  if (typeof raw !== "string") return undefined;
  const text = raw.trim();
  if (!text) return null;
  if (text.length > BOARD_LIMITS.text) return undefined;
  if (type === "date") return isBoardDate(text) ? text : undefined;
  if (type === "url") {
    // Only web links: anything else (javascript:, data:) must never end up in an href.
    try {
      const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) && !/^[^/]*\.[^/]*:\d/.test(text) ? text : `https://${text}`);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : undefined;
    } catch {
      return undefined;
    }
  }
  return text;
}
