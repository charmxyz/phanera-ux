import { createAdminClient } from "@/lib/supabase/admin";
import { createTestFor } from "@/lib/services/tests";
import { env } from "@/lib/env";
import { apiError, apiJson, readJsonBody, withApiKey } from "@/lib/api/respond";

/** The key owner's most recent tests (up to `?limit=`, default 10, max 50). */
export const GET = withApiKey(async (request, { userId }) => {
  const limit = Math.min(50, Math.max(1, Number(new URL(request.url).searchParams.get("limit")) || 10));
  const db = createAdminClient();
  const { data } = await db
    .from("tests")
    .select("id, website_id, title, goal, status, created_at, completed_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  const websiteIds = [...new Set((data ?? []).map((t) => t.website_id))];
  const { data: websites } = websiteIds.length
    ? await db.from("websites").select("id, domain").eq("user_id", userId).in("id", websiteIds)
    : { data: [] };
  const domainOf = new Map((websites ?? []).map((w) => [w.id, w.domain]));
  return apiJson({
    tests: (data ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      goal: t.goal,
      status: t.status,
      websiteId: t.website_id,
      domain: domainOf.get(t.website_id) ?? null,
      createdAt: t.created_at,
      completedAt: t.completed_at,
    })),
  });
});

/**
 * Starts a usability test on an analysed website. Body:
 * `{ websiteId, goal, personas }` (one test credit), or `{ websiteId, mode: "explore", personas }`
 * (the agents roam freely; three credits). `personas` are objects as returned in a website's
 * `suggestedPersonas`. Returns `{ testId, reportUrl }`; poll GET /api/v1/tests/{id} for progress.
 */
export const POST = withApiKey(async (request, { userId }) => {
  const body = await readJsonBody(request);
  if (!body) return apiError(400, "invalid_request", "Send a JSON body with websiteId, goal and personas.");

  const res = await createTestFor(
    userId,
    body.mode === "explore"
      ? { mode: "explore", websiteId: body.websiteId as string, personas: body.personas as never }
      : { mode: "goal", websiteId: body.websiteId as string, goal: body.goal as string, personas: body.personas as never },
  );
  if (!res.ok) return apiError(400, "rejected", res.error);
  return apiJson({ testId: res.testId, reportUrl: `${env.appUrl()}/dashboard/tests/${res.testId}` }, 201);
});
