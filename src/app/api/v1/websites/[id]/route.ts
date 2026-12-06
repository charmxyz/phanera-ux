import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUsageSummary } from "@/lib/usage/usage";
import { PersonaSchema } from "@/lib/claude/schemas";
import { apiError, apiJson, withApiKey } from "@/lib/api/respond";

const Goals = z.array(z.string()).catch([]);
const Personas = z.array(PersonaSchema).catch([]);
const Summary = z.object({ product_description: z.string().optional(), website_type: z.string().optional() }).nullable().catch(null);

/**
 * One website: its analysis status (poll this while it scans), and once analysed, the
 * suggested user tasks and personas to start a test with, plus the plan's persona limit.
 */
export const GET = withApiKey(async (_request, { userId }, ctx: RouteContext<"/api/v1/websites/[id]">) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return apiError(404, "not_found", "Website not found.");

  const [{ data: w }, usage] = await Promise.all([
    createAdminClient().from("websites").select("*").eq("id", id).eq("user_id", userId).maybeSingle(),
    getUsageSummary(userId),
  ]);
  if (!w) return apiError(404, "not_found", "Website not found.");

  return apiJson({
    id: w.id,
    url: w.url,
    domain: w.domain,
    title: w.title,
    description: Summary.parse(w.summary)?.product_description ?? w.description,
    type: Summary.parse(w.summary)?.website_type ?? null,
    status: w.discovery_status,
    error: w.discovery_error,
    lastScannedAt: w.last_scanned_at,
    suggestedGoals: Goals.parse(w.suggested_goals ?? []),
    suggestedPersonas: Personas.parse(w.suggested_personas ?? []),
    limits: { personasPerTest: usage.limits.personasPerTest, plan: usage.limits.label },
    tests: { remaining: usage.remaining },
  });
});
