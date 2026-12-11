import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { apiError, apiJson, withApiKey } from "@/lib/api/respond";
import type { Outcome } from "@/types/database";

const Evidence = z.array(z.object({ persona: z.string(), step: z.number().nullable().optional(), note: z.string() })).catch([]);
const Summary = z.object({ summary: z.string().optional() }).nullable().catch(null);

// Signed screenshot links last an hour: long enough to look through a work item, short enough
// that a copied link stops working.
const SCREENSHOT_LINK_SECONDS = 60 * 60;

/**
 * One finding with the evidence behind it, for showing next to a work item: the problem, and
 * for each persona who hit it, their outcome, the steps they took (each with a screenshot when
 * one was recorded) and which steps show the problem. No suggested fix, like the findings list.
 */
export const GET = withApiKey(async (_request, { userId }, ctx: RouteContext<"/api/v1/findings/[id]">) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return apiError(404, "not_found", "Finding not found.");

  const db = createAdminClient();
  const { data: f } = await db
    .from("findings")
    .select("id, test_id, title, description, category, severity, confidence, impacted_personas, evidence, page_url")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!f) return apiError(404, "not_found", "Finding not found.");

  const [{ data: test }, { data: personas }, { data: sessions }] = await Promise.all([
    db.from("tests").select("id, title, goal, website_id").eq("id", f.test_id).eq("user_id", userId).maybeSingle(),
    db.from("personas").select("id, name, role, configuration").eq("test_id", f.test_id),
    db.from("sessions").select("id, persona_id, outcome, evaluation").eq("test_id", f.test_id),
  ]);
  if (!test) return apiError(404, "not_found", "Finding not found.");
  const { data: website } = await db.from("websites").select("domain").eq("id", test.website_id).eq("user_id", userId).maybeSingle();

  // The personas behind this finding: everyone named in its evidence or as impacted.
  const evidence = Evidence.parse(f.evidence);
  const involved = new Set([...f.impacted_personas, ...evidence.map((e) => e.persona)].map((n) => n.toLowerCase()));
  const chosen = (personas ?? []).filter((p) => involved.has(p.name.toLowerCase()));
  const sessionOf = new Map((sessions ?? []).map((s) => [s.persona_id, s]));
  const sessionIds = chosen.map((p) => sessionOf.get(p.id)?.id).filter((s): s is string => Boolean(s));

  const { data: events } = sessionIds.length
    ? await db
        .from("session_events")
        .select("session_id, step, action, target, url, result, reasoning, error, screenshot_path")
        .in("session_id", sessionIds)
        .order("step")
    : { data: [] };

  const paths = (events ?? []).map((e) => e.screenshot_path).filter((p): p is string => Boolean(p));
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await db.storage.from("evidence").createSignedUrls(paths, SCREENSHOT_LINK_SECONDS);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  const reportUrl = `${env.appUrl()}/dashboard/tests/${test.id}`;
  return apiJson({
    finding: {
      id: f.id,
      title: f.title,
      description: f.description,
      category: f.category,
      severity: f.severity,
      confidence: f.confidence,
      pageUrl: f.page_url,
    },
    test: { id: test.id, title: test.title, goal: test.goal, reportUrl },
    website: website ? { domain: website.domain } : null,
    personas: chosen.map((p) => {
      const session = sessionOf.get(p.id);
      const steps = (events ?? [])
        .filter((e) => e.session_id === session?.id)
        .map((e) => ({
          step: e.step,
          action: e.action,
          target: e.target,
          url: e.url,
          result: e.result,
          thought: e.reasoning,
          error: e.error,
          screenshotUrl: e.screenshot_path ? urls.get(e.screenshot_path) ?? null : null,
        }));
      // The screenshot for a piece of evidence: the one at that step, or the last one before it.
      const shotAt = (step: number | null | undefined) =>
        step == null ? null : [...steps].reverse().find((s) => s.step <= step && s.screenshotUrl)?.screenshotUrl ?? null;
      const config = (p.configuration ?? {}) as { device?: string };
      return {
        name: p.name,
        role: p.role,
        device: config.device ?? null,
        outcome: (session?.outcome ?? null) as Outcome | null,
        summary: Summary.parse(session?.evaluation)?.summary ?? null,
        sessionUrl: session ? `${reportUrl}/sessions/${session.id}` : null,
        evidence: evidence
          .filter((e) => e.persona.toLowerCase() === p.name.toLowerCase())
          .map((e) => ({ step: e.step ?? null, note: e.note, screenshotUrl: shotAt(e.step) })),
        steps,
      };
    }),
  });
});
