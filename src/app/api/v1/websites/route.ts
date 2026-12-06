import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeUrl } from "@/lib/validation/url";
import { startDiscoveryFor } from "@/lib/services/websites";
import { apiError, apiJson, readJsonBody, withApiKey } from "@/lib/api/respond";

/** The key owner's websites, most recently updated first. */
export const GET = withApiKey(async (_request, { userId }) => {
  const { data } = await createAdminClient()
    .from("websites")
    .select("id, url, domain, title, discovery_status, last_scanned_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50);
  return apiJson({
    websites: (data ?? []).map((w) => ({ id: w.id, url: w.url, domain: w.domain, title: w.title, status: w.discovery_status, lastScannedAt: w.last_scanned_at })),
  });
});

/**
 * Adds a website by URL and analyses it, or reuses the one the user already has for that
 * domain. Body: `{ url: string, rescan?: boolean }`. A finished analysis is reused unless
 * `rescan` is true (a re-scan counts toward the daily analysis limit).
 * Returns `{ websiteId, reused }`; poll GET /api/v1/websites/{id} for progress.
 */
export const POST = withApiKey(async (request, { userId }) => {
  const body = await readJsonBody(request);
  if (!body || typeof body.url !== "string") return apiError(400, "invalid_request", "Send a JSON body with the website's url.");

  const n = normalizeUrl(body.url);
  if (!n.ok) return apiError(400, "invalid_url", n.error);

  if (body.rescan !== true) {
    const { data: existing } = await createAdminClient()
      .from("websites")
      .select("id, discovery_status")
      .eq("user_id", userId)
      .eq("domain", n.domain)
      .maybeSingle();
    if (existing && ["complete", "partial"].includes(existing.discovery_status)) return apiJson({ websiteId: existing.id, reused: true });
  }

  const res = await startDiscoveryFor(userId, body.url);
  if (!res.ok) return apiError(400, "rejected", res.error);
  return apiJson({ websiteId: res.websiteId, reused: false }, 201);
});
