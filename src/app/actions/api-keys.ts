"use server";

import { z } from "zod";
import { getUser } from "@/lib/supabase/server";
import { createApiKey, revokeApiKey, setApiKeyRateLimit, type ApiKeySummary } from "@/lib/api/keys";
import { RATE_LIMIT_CHOICES } from "@/lib/api/limits";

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

/** Sets one of the user's keys to one of the allowed per-minute limits. */
export async function setApiKeyRateLimitAction(keyId: string, perMinute: number): Promise<Result<object>> {
  const user = await getUser();
  if (!user) return { ok: false, error: "You need to sign in again." };
  if (!z.string().uuid().safeParse(keyId).success) return { ok: false, error: "Key not found." };
  if (!(RATE_LIMIT_CHOICES as readonly number[]).includes(perMinute)) return { ok: false, error: "Choose one of the listed limits." };
  return (await setApiKeyRateLimit(user.id, keyId, perMinute)) ? { ok: true } : { ok: false, error: "Could not change the limit. Try again." };
}
