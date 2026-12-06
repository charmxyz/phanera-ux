"use server";

import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { createApiKey, revokeApiKey, type ApiKeySummary } from "@/lib/api/keys";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

const NameInput = z.string().trim().min(1, "Give the key a name.").max(60, "Keep the name under 60 characters.");

/** Creates an API key for the signed-in user. The full key is returned only here, once. */
export async function createApiKeyAction(rawName: string): Promise<Result<{ key: string; summary: ApiKeySummary }>> {
  const user = await getUser();
  if (!user) return { ok: false, error: "You need to sign in again." };
  const name = NameInput.safeParse(rawName);
  if (!name.success) return { ok: false, error: name.error.issues[0]?.message ?? "Invalid name." };
  return createApiKey(user.id, name.data);
}

export async function revokeApiKeyAction(keyId: string): Promise<Result<object>> {
  const user = await getUser();
  if (!user) return { ok: false, error: "You need to sign in again." };
  if (!z.string().uuid().safeParse(keyId).success) return { ok: false, error: "Key not found." };
  return (await revokeApiKey(user.id, keyId)) ? { ok: true } : { ok: false, error: "Could not revoke the key. Try again." };
}
