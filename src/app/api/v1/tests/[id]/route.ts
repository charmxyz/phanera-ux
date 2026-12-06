import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { apiError, apiJson, withApiKey } from "@/lib/api/respond";
import type { Severity } from "@/types/database";

const Summary = z
  .object({ conclusion: z.string().optional(), top_fixes: z.array(z.string()).optional() })
  .passthrough()
  .nullable()
  .catch(null);

/**
 * One test's live state: overall status, each persona's progress, and once finished the
 * conclusion and how many findings there are by severity. Poll this while the test runs.
 */
export const GET = withApiKey(async (_request, { userId }, ctx: RouteContext<"/api/v1/tests/[id]">) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return apiError(404, "not_found", "Test not found.");

  const db = createAdminClient();
  const { data: t } = await db
    .from("tests")
    .select("id, website_id, title, goal, status, error, created_at, started_at, completed_at, cancel_requested_at, summary")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!t) return apiError(404, "not_found", "Test not found.");

  const [{ data: website }, { data: sessions }, { data: personas }, { data: findings }] = await Promise.all([
    db.from("websites").select("id, url, domain").eq("id", t.website_id).eq("user_id", userId).maybeSingle(),
    db
      .from("sessions")
      .select("id, persona_id, status, outcome, action_count, current_activity, duration_ms")
      .eq("test_id", id)
      .order("created_at", { ascending: true }),
    db.from("personas").select("id, name, role").eq("test_id", id),
    db.from("findings").select("severity").eq("test_id", id),
  ]);
  const personaById = new Map((personas ?? []).map((p) => [p.id, p]));

  const bySeverity: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings ?? []) bySeverity[f.severity] += 1;
  const summary = Summary.parse(t.summary);

  return apiJson({
    id: t.id,
    title: t.title,
    goal: t.goal,
    status: t.status,
    stopping: Boolean(t.cancel_requested_at) && ["queued", "running", "evaluating"].includes(t.status),
    error: t.error,
    website: website ? { id: website.id, url: website.url, domain: website.domain } : null,
    createdAt: t.created_at,
    startedAt: t.started_at,
    completedAt: t.completed_at,
    sessions: (sessions ?? []).map((s) => {
      const persona = personaById.get(s.persona_id);
      return {
        id: s.id,
        persona: { name: persona?.name ?? "Persona", role: persona?.role ?? "" },
        status: s.status,
        outcome: s.outcome,
        actions: s.action_count,
        currentActivity: s.current_activity,
        durationMs: s.duration_ms,
      };
    }),
    conclusion: summary?.conclusion ?? null,
    topFixes: summary?.top_fixes ?? [],
    findings: { total: (findings ?? []).length, bySeverity },
    reportUrl: `${env.appUrl()}/dashboard/tests/${t.id}`,
  });
});
