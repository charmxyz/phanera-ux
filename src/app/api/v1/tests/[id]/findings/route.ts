import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { apiError, apiJson, withApiKey } from "@/lib/api/respond";
import type { Severity } from "@/types/database";

const Evidence = z.array(z.object({ persona: z.string(), step: z.number().nullable().optional(), note: z.string() })).catch([]);
const SEVERITY_ORDER: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/**
 * A finished test's findings, most severe first. Each describes the problem (what goes wrong,
 * who hit it, where, and the recorded evidence) with links to the persona sessions behind it.
 * The suggested fix is deliberately left out: integrations file the problem, the team decides
 * the solution.
 */
export const GET = withApiKey(async (_request, { userId }, ctx: RouteContext<"/api/v1/tests/[id]/findings">) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return apiError(404, "not_found", "Test not found.");

  const db = createAdminClient();
  const { data: test } = await db.from("tests").select("id, title, goal, website_id").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!test) return apiError(404, "not_found", "Test not found.");

  const [{ data: findings }, { data: sessions }, { data: personas }, { data: website }] = await Promise.all([
    db.from("findings").select("id, title, description, category, severity, confidence, impacted_personas, evidence, page_url").eq("test_id", id),
    db.from("sessions").select("id, persona_id").eq("test_id", id),
    db.from("personas").select("id, name").eq("test_id", id),
    db.from("websites").select("url, domain").eq("id", test.website_id).eq("user_id", userId).maybeSingle(),
  ]);

  // Findings name personas by first name; map those to their session replays.
  const personaName = new Map((personas ?? []).map((p) => [p.id, p.name]));
  const sessionUrlByName = new Map(
    (sessions ?? []).map((s) => [personaName.get(s.persona_id)?.toLowerCase() ?? "", `${env.appUrl()}/dashboard/tests/${id}/sessions/${s.id}`]),
  );

  const sorted = [...(findings ?? [])].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return apiJson({
    test: { id: test.id, title: test.title, goal: test.goal, reportUrl: `${env.appUrl()}/dashboard/tests/${test.id}` },
    website: website ? { url: website.url, domain: website.domain } : null,
    findings: sorted.map((f) => ({
      id: f.id,
      title: f.title,
      description: f.description,
      category: f.category,
      severity: f.severity,
      confidence: f.confidence,
      impactedPersonas: f.impacted_personas,
      pageUrl: f.page_url,
      evidence: Evidence.parse(f.evidence).map((e) => ({
        persona: e.persona,
        step: e.step ?? null,
        note: e.note,
        sessionUrl: sessionUrlByName.get(e.persona.toLowerCase()) ?? null,
      })),
    })),
  });
});
