import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateStructured } from "@/lib/claude/client";
import { dateRule, retestPrompt } from "@/lib/claude/prompts";
import { PersonaSchema, RetestVerdictSchema, type Persona, type RetestVerdict } from "@/lib/claude/schemas";
import { createTestFor } from "@/lib/services/tests";
import { usedCustomInstructions } from "@/lib/tests/custom";
import type { Result } from "@/lib/services/websites";

/**
 * Re-testing a finding after the team says it's fixed (used by integrations such as the Jira app).
 *
 * A re-test is an ordinary test: the original test's task and mode, run by the personas who hit
 * the problem, using the account's credits like any other test. Nothing extra is stored; the
 * integration remembers which test re-tests which finding, and asks for a verdict when it's done.
 */

const Evidence = z.array(z.object({ persona: z.string(), step: z.number().nullable().optional(), note: z.string() })).catch([]);
const Evaluation = z
  .object({
    outcome: z.string().optional(),
    summary: z.string().optional(),
    key_points: z.array(z.string()).optional(),
    observations: z.array(z.object({ step: z.number().nullable().optional(), issue: z.string(), is_website_issue: z.boolean().optional() })).optional(),
  })
  .nullable()
  .catch(null);

const RUNNING = ["queued", "running", "evaluating"];

const CachedVerdicts = z
  .record(z.string(), RetestVerdictSchema.pick({ verdict: true, explanation: true }))
  .catch({});

/** Starts a re-test of a finding. Returns the new test and the personas running it. */
export async function retestFindingFor(userId: string, findingId: string): Promise<Result<{ testId: string; personas: string[] }>> {
  const db = createAdminClient();
  const { data: finding } = await db.from("findings").select("id, test_id, impacted_personas").eq("id", findingId).eq("user_id", userId).maybeSingle();
  if (!finding) return { ok: false, error: "Finding not found." };

  const [{ data: test }, { data: personaRows }] = await Promise.all([
    db.from("tests").select("id, website_id, goal, configuration").eq("id", finding.test_id).eq("user_id", userId).maybeSingle(),
    db.from("personas").select("name, configuration").eq("test_id", finding.test_id),
  ]);
  if (!test) return { ok: false, error: "The test behind this finding no longer exists." };
  // Without them the personas would be stuck at the login page and the problem would look fixed.
  if (usedCustomInstructions(test.configuration)) {
    return { ok: false, error: "This finding came from a test with custom instructions, which are deleted once a test starts. Run a new test from the dashboard to check it." };
  }

  const personas = (personaRows ?? [])
    .map((p) => PersonaSchema.safeParse(p.configuration))
    .filter((p) => p.success)
    .map((p) => p.data as Persona);
  if (!personas.length) return { ok: false, error: "The personas from the original test could not be loaded." };

  // Re-run with the personas who hit the problem; if the names don't match, everyone from the original test.
  const impacted = new Set(finding.impacted_personas.map((n) => n.toLowerCase()));
  const chosen = personas.filter((p) => impacted.has(p.name.toLowerCase()));
  const runWith = chosen.length ? chosen : personas;

  const mode = (test.configuration as { mode?: string } | null)?.mode === "explore" ? "explore" : "goal";
  const res = await createTestFor(
    userId,
    mode === "explore"
      ? { mode: "explore", websiteId: test.website_id, personas: runWith }
      : { mode: "goal", websiteId: test.website_id, goal: test.goal, personas: runWith },
  );
  if (!res.ok) return res;
  return { ok: true, testId: res.testId, personas: runWith.map((p) => p.name) };
}

export type RetestStatus =
  | { state: "running"; testStatus: string }
  | { state: "failed"; message: string }
  | ({ state: "done" } & Pick<RetestVerdict, "verdict" | "explanation">);

/**
 * Whether a re-test has finished and, if so, whether the finding's problem is still there.
 * The verdict comes from Claude comparing the original finding with what the re-test's
 * personas ran into.
 */
export async function retestVerdictFor(userId: string, findingId: string, retestId: string): Promise<Result<{ status: RetestStatus }>> {
  const db = createAdminClient();
  const [{ data: finding }, { data: retest }] = await Promise.all([
    db.from("findings").select("id, test_id, title, description, page_url, evidence").eq("id", findingId).eq("user_id", userId).maybeSingle(),
    db.from("tests").select("id, website_id, goal, status, error, configuration").eq("id", retestId).eq("user_id", userId).maybeSingle(),
  ]);
  if (!finding) return { ok: false, error: "Finding not found." };
  if (!retest) return { ok: false, error: "Re-test not found." };

  const { data: original } = await db.from("tests").select("website_id").eq("id", finding.test_id).eq("user_id", userId).maybeSingle();
  if (original?.website_id !== retest.website_id) return { ok: false, error: "That test is not a re-test of this finding." };

  if (RUNNING.includes(retest.status)) return { ok: true, status: { state: "running", testStatus: retest.status } };
  if (retest.status === "failed") return { ok: true, status: { state: "failed", message: retest.error ?? "The re-test failed." } };

  // A verdict is worked out once and kept on the re-test, so callers can poll as often as they
  // like without each request costing a Claude call.
  const config = (retest.configuration ?? {}) as Record<string, unknown>;
  const cached = CachedVerdicts.parse(config.retestVerdicts)[findingId];
  if (cached) return { ok: true, status: { state: "done", ...cached } };

  const [{ data: sessions }, { data: personas }, { data: findings }] = await Promise.all([
    db.from("sessions").select("persona_id, outcome, evaluation, error").eq("test_id", retestId),
    db.from("personas").select("id, name").eq("test_id", retestId),
    db.from("findings").select("title, description, page_url, evidence").eq("test_id", retestId),
  ]);
  const nameOf = new Map((personas ?? []).map((p) => [p.id, p.name]));

  const verdict = await generateStructured({
    schema: RetestVerdictSchema,
    system: [retestPrompt.system, dateRule()].join("\n"),
    effort: "low",
    maxTokens: 4000,
    timeoutMs: 90_000,
    maxRetries: 1,
    content: [
      `Task the personas attempted: ${retest.goal}`,
      `<website_content>`,
      `The problem found in the earlier test (JSON): ${JSON.stringify({
        title: finding.title,
        description: finding.description,
        page: finding.page_url,
        evidence: Evidence.parse(finding.evidence),
      })}`,
      `Re-test sessions (JSON): ${JSON.stringify(
        (sessions ?? []).map((s) => {
          const e = Evaluation.parse(s.evaluation);
          return {
            persona: nameOf.get(s.persona_id) ?? "Unknown",
            outcome: s.outcome,
            error: s.error,
            summary: e?.summary,
            key_points: e?.key_points,
            observations: e?.observations,
          };
        }),
      )}`,
      `Re-test findings (JSON, indexed from 0): ${JSON.stringify(
        (findings ?? []).map((f) => ({ title: f.title, description: f.description, page: f.page_url, evidence: Evidence.parse(f.evidence) })),
      )}`,
      `</website_content>`,
      "Is the earlier problem still present?",
    ].join("\n\n"),
  });

  const result = { verdict: verdict.verdict, explanation: verdict.explanation };
  await db
    .from("tests")
    .update({ configuration: { ...config, retestVerdicts: { ...CachedVerdicts.parse(config.retestVerdicts), [findingId]: result } } })
    .eq("id", retestId);
  return { ok: true, status: { state: "done", ...result } };
}
