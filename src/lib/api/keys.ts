import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_RATE_LIMIT } from "@/lib/api/limits";
import type { ApiKeyRow } from "@/types/database";

/**
 * API keys for /api/v1. A key looks like `phn_<32 random base64url chars>` (192 bits).
 * Only its SHA-256 hash is stored, so a database leak does not leak usable keys, and the
 * plain key is shown to the user once. The first characters are kept as a visible prefix
 * so people can tell their keys apart.
 */
const KEY_PREFIX = "phn_";
const MAX_ACTIVE_KEYS = 10;

/** Where people ask for API access. */
export const API_ACCESS_EMAIL = "support@phanera.com";

/** True when the account may create API keys (API access is on request). */
export async function hasApiAccess(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from("profiles").select("api_access").eq("id", userId).maybeSingle();
  return data?.api_access === true;
}

export const hashApiKey = (key: string) => createHash("sha256").update(key).digest("hex");

export function generateApiKey() {
  const key = KEY_PREFIX + randomBytes(24).toString("base64url");
  return { key, hash: hashApiKey(key), prefix: key.slice(0, KEY_PREFIX.length + 6) };
}

export type ApiKeySummary = {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  /** Requests a minute this key may make. */
  rateLimit: number;
};

// Rows are read with select("*") so listing keys keeps working on a database that doesn't
// have the rate-limit column yet (the migration is run by hand); those keys show the default.
const toSummary = (k: ApiKeyRow): ApiKeySummary => ({
  id: k.id,
  name: k.name,
  prefix: k.key_prefix,
  createdAt: k.created_at,
  lastUsedAt: k.last_used_at,
  rateLimit: k.rate_limit_per_minute ?? DEFAULT_RATE_LIMIT,
});

export async function listApiKeys(userId: string): Promise<ApiKeySummary[]> {
  const { data } = await createAdminClient()
    .from("api_keys")
    .select("*")
    .eq("user_id", userId)
    .is("revoked_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []).map(toSummary);
}

/** Creates a key and returns it in full. This is the only time the full key is available. */
export async function createApiKey(userId: string, name: string): Promise<{ ok: true; key: string; summary: ApiKeySummary } | { ok: false; error: string }> {
  if (!(await hasApiAccess(userId))) {
    return { ok: false, error: `API access is on request. Email ${API_ACCESS_EMAIL} to ask for it.` };
  }
  const db = createAdminClient();
  const { count } = await db.from("api_keys").select("id", { count: "exact", head: true }).eq("user_id", userId).is("revoked_at", null);
  if ((count ?? 0) >= MAX_ACTIVE_KEYS) return { ok: false, error: `You can have up to ${MAX_ACTIVE_KEYS} keys. Revoke one you no longer use first.` };

  const { key, hash, prefix } = generateApiKey();
  const { data, error } = await db
    .from("api_keys")
    .insert({ user_id: userId, name, key_hash: hash, key_prefix: prefix })
    .select("*")
    .single();
  if (error || !data) return { ok: false, error: "Could not create the key. Try again." };
  return { ok: true, key, summary: toSummary(data) };
}

/** Sets how many requests a minute one of the user's keys may make. */
export async function setApiKeyRateLimit(userId: string, keyId: string, perMinute: number) {
  const { data, error } = await createAdminClient()
    .from("api_keys")
    .update({ rate_limit_per_minute: perMinute })
    .eq("id", keyId)
    .eq("user_id", userId)
    .is("revoked_at", null)
    .select("id");
  return !error && (data?.length ?? 0) > 0;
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

export type RateLimitState = { limited: boolean; limit: number; remaining: number; resetAt: Date } | null;

let warnedMissing = false;

/**
 * Counts a request against the key's per-minute limit. Returns null when the limit can't be
 * checked (the migration hasn't been run, or the database errored): the request is then let
 * through, so a rate-limit problem never takes the whole API down.
 */
export async function hitRateLimit(keyId: string): Promise<RateLimitState> {
  const { data, error } = await createAdminClient().rpc("api_rate_limit_hit", { p_key_id: keyId });
  const row = data?.[0];
  if (error || !row) {
    if (!warnedMissing) {
      warnedMissing = true;
      console.warn("[api/v1] rate limit not checked:", error?.message ?? "no row for key");
    }
    return null;
  }
  return {
    limited: row.used > row.max_per_minute,
    limit: row.max_per_minute,
    remaining: Math.max(0, row.max_per_minute - row.used),
    resetAt: new Date(row.resets_at),
  };
}
