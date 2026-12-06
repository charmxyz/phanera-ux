import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * API keys for /api/v1. A key looks like `phn_<32 random base64url chars>` (192 bits).
 * Only its SHA-256 hash is stored, so a database leak does not leak usable keys, and the
 * plain key is shown to the user once. The first characters are kept as a visible prefix
 * so people can tell their keys apart.
 */
const KEY_PREFIX = "phn_";
const MAX_ACTIVE_KEYS = 10;

export const hashApiKey = (key: string) => createHash("sha256").update(key).digest("hex");

export function generateApiKey() {
  const key = KEY_PREFIX + randomBytes(24).toString("base64url");
  return { key, hash: hashApiKey(key), prefix: key.slice(0, KEY_PREFIX.length + 6) };
}

export type ApiKeySummary = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt: string | null };

export async function listApiKeys(userId: string): Promise<ApiKeySummary[]> {
  const { data } = await createAdminClient()
    .from("api_keys")
    .select("id, name, key_prefix, created_at, last_used_at")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []).map((k) => ({ id: k.id, name: k.name, prefix: k.key_prefix, createdAt: k.created_at, lastUsedAt: k.last_used_at }));
}

/** Creates a key and returns it in full. This is the only time the full key is available. */
export async function createApiKey(userId: string, name: string): Promise<{ ok: true; key: string; summary: ApiKeySummary } | { ok: false; error: string }> {
  const db = createAdminClient();
  const { count } = await db.from("api_keys").select("id", { count: "exact", head: true }).eq("user_id", userId).is("revoked_at", null);
  if ((count ?? 0) >= MAX_ACTIVE_KEYS) return { ok: false, error: `You can have up to ${MAX_ACTIVE_KEYS} keys. Revoke one you no longer use first.` };

  const { key, hash, prefix } = generateApiKey();
  const { data, error } = await db
    .from("api_keys")
    .insert({ user_id: userId, name, key_hash: hash, key_prefix: prefix })
    .select("id, name, key_prefix, created_at, last_used_at")
    .single();
  if (error || !data) return { ok: false, error: "Could not create the key. Try again." };
  return { ok: true, key, summary: { id: data.id, name: data.name, prefix: data.key_prefix, createdAt: data.created_at, lastUsedAt: data.last_used_at } };
}

export async function revokeApiKey(userId: string, keyId: string) {
  const { error } = await createAdminClient()
    .from("api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", keyId)
    .eq("user_id", userId)
    .is("revoked_at", null);
  return !error;
}

/**
 * Resolves `Authorization: Bearer phn_…` to the key's owner, or null when the header is
 * missing, malformed, unknown or revoked.
 */
export async function authenticateApiKey(request: Request): Promise<{ userId: string; keyId: string } | null> {
  const match = /^Bearer\s+(phn_[A-Za-z0-9_-]{20,})$/.exec(request.headers.get("authorization")?.trim() ?? "");
  if (!match) return null;
  const db = createAdminClient();
  const { data } = await db.from("api_keys").select("id, user_id, revoked_at, last_used_at").eq("key_hash", hashApiKey(match[1])).maybeSingle();
  if (!data || data.revoked_at) return null;

  // Record use at most once a minute, so busy callers don't write on every request.
  const last = data.last_used_at ? Date.parse(data.last_used_at) : 0;
  if (Date.now() - last > 60_000) {
    await db.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  }
  return { userId: data.user_id, keyId: data.id };
}
