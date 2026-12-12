import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertPublicUrl, UnsafeUrlError } from "@/lib/validation/network";
import { normalizeUrl } from "@/lib/validation/url";
import { getUsageSummary, reserveScan } from "@/lib/usage/usage";
import { enqueueDiscovery } from "@/lib/jobs/dispatch";
import { generateStructured } from "@/lib/claude/client";
import { extraPersonaPrompt, personaPrompt } from "@/lib/claude/prompts";
import { PersonaSchema, PersonaSuggestionsSchema, desktopUnlessAsked, type Persona } from "@/lib/claude/schemas";
import type { Json } from "@/types/database";

/**
 * Website operations shared by the dashboard (server actions) and the public API (/api/v1).
 * Each takes the acting user's id, checks ownership itself, and returns a Result instead of
 * throwing, so callers only add their own auth and cache revalidation.
 */
export type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

export const DISCOVERY_IN_PROGRESS = ["queued", "fetching", "discovering", "extracting", "analysing"] as const;

/** Confirms a URL and starts discovery (PRD §9.1). Re-scans a site the user already has. */
export async function startDiscoveryFor(userId: string, rawUrl: string): Promise<Result<{ websiteId: string }>> {
  try {
    const n = normalizeUrl(rawUrl);
    if (!n.ok) return { ok: false, error: n.error };
    const url = await assertPublicUrl(n.url);

    const db = createAdminClient();
    const { data: existing } = await db.from("websites").select("id, discovery_status").eq("user_id", userId).eq("domain", n.domain).maybeSingle();
    if (existing && (DISCOVERY_IN_PROGRESS as readonly string[]).includes(existing.discovery_status)) {
      return { ok: true, websiteId: existing.id };
    }

    const usage = await getUsageSummary(userId);
    const scanId = await reserveScan(userId, usage.limits.scansPerDay);
    if (!scanId) {
      return { ok: false, error: `You've reached the ${usage.limits.scansPerDay} website analyses per day limit on the ${usage.limits.label} plan.` };
    }

    let websiteId: string;
    if (existing) {
      await db.from("websites").update({ url, discovery_status: "queued", discovery_error: null, updated_at: new Date().toISOString() }).eq("id", existing.id);
      websiteId = existing.id;
    } else {
      const { data, error } = await db.from("websites").insert({ user_id: userId, url, domain: n.domain }).select("id").single();
      if (error || !data) {
        await db.from("usage").delete().eq("id", scanId);
        return { ok: false, error: "Could not save the website." };
      }
      websiteId = data.id;
    }
    await db.from("usage").update({ website_id: websiteId }).eq("id", scanId);
    await enqueueDiscovery(websiteId);
    return { ok: true, websiteId };
  } catch (e) {
    return { ok: false, error: e instanceof UnsafeUrlError || e instanceof Error ? e.message : "Something went wrong." };
  }
}

/**
 * Persona generation costs a Claude call each time and isn't charged in credits. Nobody is
 * blocked: past a generous hourly count we only log a warning, so heavy use (or a script
 * draining API spend) shows up in the logs. The busiest real user peaked around 10 to 20
 * an hour. Counted per server instance, so it's best effort.
 */
const GENERATIONS_WARN_PER_HOUR = 40;
const generations = new Map<string, { since: number; count: number; warned: boolean }>();

function noteGeneration(userId: string, kind: "regenerate" | "extra") {
  const now = Date.now();
  let g = generations.get(userId);
  if (!g || now - g.since > 3600_000) {
    g = { since: now, count: 0, warned: false };
    generations.set(userId, g);
  }
  g.count++;
  if (g.count > GENERATIONS_WARN_PER_HOUR && !g.warned) {
    g.warned = true;
    console.warn(`[personas] heavy use: user ${userId} made ${g.count} persona generations within an hour (last: ${kind})`);
  }
  if (generations.size > 5000) generations.clear();
}

export async function regeneratePersonasFor(userId: string, websiteId: string, goal: string): Promise<Result<{ personas: Persona[] }>> {
  try {
    const db = createAdminClient();
    const { data: website } = await db.from("websites").select("summary, user_id").eq("id", websiteId).single();
    if (!website || website.user_id !== userId) return { ok: false, error: "Website not found." };
    if (!website.summary) return { ok: false, error: "Analyse the website first." };
    noteGeneration(userId, "regenerate");
    const out = await generateStructured({
      schema: PersonaSuggestionsSchema,
      system: personaPrompt.system,
      content: personaPrompt.user({ summary: website.summary, count: 3, testGoal: goal.slice(0, 500) || undefined }),
      effort: "low",
      maxTokens: 8000,
    });
    const personas = desktopUnlessAsked(out.personas, goal);
    await db.from("websites").update({ suggested_personas: personas as unknown as Json }).eq("id", websiteId);
    return { ok: true, personas };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not generate personas." };
  }
}

/** Generates one more persona for the product's real audience, distinct from `existing`. */
export async function generateExtraPersonaFor(userId: string, websiteId: string, goal: string, existing: Persona[]): Promise<Result<{ persona: Persona }>> {
  try {
    const db = createAdminClient();
    const { data: website } = await db.from("websites").select("summary, user_id").eq("id", websiteId).single();
    if (!website || website.user_id !== userId) return { ok: false, error: "Website not found." };
    if (!website.summary) return { ok: false, error: "Analyse the website first." };
    const others = z.array(PersonaSchema).max(50).catch([]).parse(existing);
    noteGeneration(userId, "extra");
    const out = await generateStructured({
      schema: PersonaSuggestionsSchema,
      system: extraPersonaPrompt.system,
      content: extraPersonaPrompt.user({
        summary: website.summary,
        testGoal: goal.slice(0, 500) || undefined,
        existing: others.map((p) => ({ name: p.name, role: p.role, kind: p.kind, goal: p.goal.slice(0, 300), behaviour: p.behaviour.slice(0, 300) })),
      }),
      effort: "low",
      maxTokens: 4000,
    });
    const taken = new Set(others.map((p) => p.name.trim().toLowerCase()));
    const candidates = desktopUnlessAsked(out.personas, goal);
    const persona = candidates.find((p) => !taken.has(p.name.trim().toLowerCase())) ?? candidates[0];
    if (!persona) return { ok: false, error: "Could not generate a persona." };
    return { ok: true, persona: { ...persona, name: persona.name.slice(0, 40), role: persona.role.slice(0, 60) } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not generate a persona." };
  }
}
