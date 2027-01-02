"use server";

import { getUser } from "@/lib/supabase/server";
import { getFindingTicket } from "@/lib/dashboard/queries";
import * as board from "@/lib/services/board";
import type { CardPatch } from "@/lib/board/types";

// The work happens in src/lib/services/board.ts. These actions only add the signed-in user.
// Nothing is revalidated: the board keeps its own state, and the page is always read fresh.

async function asUser<T>(run: (userId: string) => Promise<T>) {
  const user = await getUser();
  if (!user) return { ok: false, error: "You need to sign in again." } as const;
  return run(user.id);
}

export async function createCard(columnId: string, title: string) {
  return asUser((id) => board.createCardFor(id, columnId, title));
}
export async function updateCard(cardId: string, patch: CardPatch) {
  return asUser((id) => board.updateCardFor(id, cardId, patch));
}
export async function moveCard(cardId: string, columnId: string, beforeId: string | null) {
  return asUser((id) => board.moveCardFor(id, cardId, columnId, beforeId));
}
export async function removeCard(cardId: string) {
  return asUser((id) => board.removeCardFor(id, cardId));
}

export async function createColumn(name: string) {
  return asUser((id) => board.createColumnFor(id, name));
}
export async function updateColumn(columnId: string, patch: { name?: string; isDone?: boolean }) {
  return asUser((id) => board.updateColumnFor(id, columnId, patch));
}
export async function moveColumn(columnId: string, beforeId: string | null) {
  return asUser((id) => board.moveColumnFor(id, columnId, beforeId));
}
export async function deleteColumn(columnId: string) {
  return asUser((id) => board.deleteColumnFor(id, columnId));
}

export async function createField(name: string, type: string) {
  return asUser((id) => board.createFieldFor(id, name, type));
}
export async function renameField(fieldId: string, name: string) {
  return asUser((id) => board.renameFieldFor(id, fieldId, name));
}
export async function deleteField(fieldId: string) {
  return asUser((id) => board.deleteFieldFor(id, fieldId));
}

/** What the test recorded about a finding, loaded when its card is opened. */
export async function loadFinding(findingId: string) {
  return asUser(async () => {
    const found = await getFindingTicket(findingId);
    return found ? ({ ok: true, ...found } as const) : ({ ok: false, error: "This finding is no longer available." } as const);
  });
}
