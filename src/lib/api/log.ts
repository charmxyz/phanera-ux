import "server-only";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const RETENTION_DAYS = 90;

/** The visible start of whatever key the caller sent (`phn_` + 6), as api_keys.key_prefix stores it. */
function sentKeyPrefix(request: Request): string | null {
  const m = /^Bearer\s+(phn_[A-Za-z0-9_-]{1,6})/.exec(request.headers.get("authorization")?.trim() ?? "");
  return m ? m[1] : null;
}

/**
 * Records one /api/v1 request after the response has been sent, so logging never slows a
 * call down or breaks it. Best effort: a failed write is only logged to the console.
 */
export function logApiRequest(
  request: Request,
  auth: { userId: string; keyId: string } | null,
  status: number,
  durationMs: number,
) {
  after(async () => {
    try {
      const url = new URL(request.url);
      const h = request.headers;
      const db = createAdminClient();
      const { error } = await db.from("api_requests").insert({
        key_id: auth?.keyId ?? null,
        user_id: auth?.userId ?? null,
        key_prefix: sentKeyPrefix(request),
        method: request.method,
        path: (url.pathname + url.search).slice(0, 500),
        status,
        duration_ms: Math.round(durationMs),
        ip: (h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null)?.slice(0, 64) ?? null,
        user_agent: h.get("user-agent")?.slice(0, 300) ?? null,
      });
      if (error) console.warn("[api/v1] request not logged:", error.message);
      // Keep 90 days. Pruning on about 1 write in 100 is plenty at this volume.
      if (Math.random() < 0.01) {
        await db.from("api_requests").delete().lt("created_at", new Date(Date.now() - RETENTION_DAYS * 86_400_000).toISOString());
      }
    } catch (e) {
      console.warn("[api/v1] request not logged:", e instanceof Error ? e.message : e);
    }
  });
}
