import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertPublicUrl, safeFetch } from "@/lib/validation/network";
import { getUsageSummary, refundTestRun } from "@/lib/usage/usage";
import { enqueueTestRun } from "@/lib/jobs/dispatch";
import { PersonaInputSchema } from "@/lib/claude/schemas";
import { planLimits } from "@/lib/usage/plans";
import type { Json } from "@/types/database";
import { forceStopTest, STOP_GRACE_MS } from "@/lib/agents/stop";
import { EXPLORE_GOAL, EXPLORE_TITLE, personaBudget, TEST_CREDITS } from "@/lib/tests/mode";
import { parseCustomInstructions, sealCustom, CustomInstructionsError } from "@/lib/agents/custom-instructions";
import { CUSTOM_MAX_CHARS } from "@/lib/tests/custom";
import type { Result } from "@/lib/services/websites";

/**
 * Test operations shared by the dashboard (server actions) and the public API (/api/v1).
 * Same contract as services/websites.ts: user id in, ownership checked here, Result out.
 */
// Capped text, and at most the largest plan's persona count (the plan check below gives the
// per-plan message).
const Personas = z
  .array(PersonaInputSchema)
  .min(1, "Select at least one persona.")
  .max(planLimits("startup").personasPerTest, `A test can have up to ${planLimits("startup").personasPerTest} personas.`);

/** Startup only, and only from the dashboard: the API and re-tests don't accept these. */
const Custom = z
  .object({
    text: z.string().trim().min(5, "Write your custom instructions, or turn them off.").max(CUSTOM_MAX_CHARS),
    confirmed: z.literal(true, "Confirm that you're allowed to test this website this way."),
  })
  .optional();

export const CreateTestInput = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("goal"),
    websiteId: z.string().uuid(),
    goal: z.string().trim().min(5, "Describe what you'd like to test.").max(500),
    personas: Personas,
    custom: Custom,
  }),
  z.object({
    mode: z.literal("explore"),
    websiteId: z.string().uuid(),
    personas: Personas,
    custom: Custom,
  }),
]);

/** Validates everything in PRD §11.2, reserves usage, and enqueues the run. */
export async function createTestFor(userId: string, input: z.input<typeof CreateTestInput>): Promise<Result<{ testId: string }>> {
  try {
    const parsed = CreateTestInput.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid test configuration." };
    const { websiteId, personas, mode, custom } = parsed.data;
    const goal = parsed.data.mode === "goal" ? parsed.data.goal : EXPLORE_GOAL;
    const title = mode === "explore" ? EXPLORE_TITLE : goal.length > 80 ? `${goal.slice(0, 77)}…` : goal;
    const credits = TEST_CREDITS[mode];

    const db = createAdminClient();
    const { data: website } = await db.from("websites").select("*").eq("id", websiteId).single();
    if (!website || website.user_id !== userId) return { ok: false, error: "Website not found." };
    if (!["complete", "partial"].includes(website.discovery_status)) return { ok: false, error: "Wait for discovery to finish first." };

    const usage = await getUsageSummary(userId);
    if (custom && usage.plan !== "startup") return { ok: false, error: "Custom instructions are part of the Startup plan." };
    if (usage.remaining <= 0) {
      return {
        ok: false,
        error:
          usage.period === "lifetime"
            ? `You've used all ${usage.allowance} usability tests included in the ${usage.limits.label} plan.`
            : `You've used all ${usage.allowance} usability tests for this month on the ${usage.limits.label} plan. Top up in Settings to keep testing.`,
      };
    }
    if (usage.remaining < credits) {
      return { ok: false, error: `Letting the agent explore uses ${credits} credits and you have ${usage.remaining} left. Set a goal instead (1 credit).` };
    }
    if (personas.length > usage.limits.personasPerTest) {
      return { ok: false, error: `The ${usage.limits.label} plan allows up to ${usage.limits.personasPerTest} personas per test.` };
    }

    // Network safety + reachability at start time (DNS may have changed since discovery).
    const url = await assertPublicUrl(website.url);
    try {
      const res = await safeFetch(url, { timeoutMs: 10_000, maxBytes: 50_000 });
      if (res.status >= 500) return { ok: false, error: `The website is returning HTTP ${res.status}. Try again later.` };
    } catch {
      return { ok: false, error: "The website isn't publicly reachable right now." };
    }

    // Before any credits are spent, so refused instructions cost nothing.
    let sealed: string | null = null;
    if (custom) {
      try {
        sealed = sealCustom(await parseCustomInstructions(custom.text, { domain: website.domain, url }), userId);
      } catch (e) {
        return { ok: false, error: e instanceof CustomInstructionsError ? e.message : "We couldn't process your custom instructions. Try again." };
      }
    }

    // Spend the monthly allowance first, then bought top-ups (which never expire). Spend, then
    // check: tests started at the same moment (parallel API calls) all pass the check above, so
    // whichever overdraws the balance gives its credits back here instead of running for free.
    // This happens before the test row exists, so the worker can never pick up an unpaid test.
    const fromPlan = Math.min(credits, usage.planRemaining);
    const fromTopup = credits - fromPlan;
    const planUsageId = fromPlan > 0
      ? (await db.from("usage").insert({ user_id: userId, usage_type: "test_run", quantity: fromPlan }).select("id").single()).data?.id ?? null
      : null;
    const topupUsageId = fromTopup > 0
      ? (await db.from("topup_credits").insert({ user_id: userId, quantity: -fromTopup }).select("id").single()).data?.id ?? null
      : null;
    const releaseCredits = () =>
      Promise.all([
        planUsageId ? db.from("usage").delete().eq("id", planUsageId) : null,
        topupUsageId ? db.from("topup_credits").delete().eq("id", topupUsageId) : null,
      ]);
    if ((fromPlan > 0 && !planUsageId) || (fromTopup > 0 && !topupUsageId)) {
      await releaseCredits();
      return { ok: false, error: "Could not reserve credits for the test. Try again." };
    }
    const after = await getUsageSummary(userId);
    if ((fromPlan > 0 && after.planOverdrawn) || (fromTopup > 0 && after.topupOverdrawn)) {
      await releaseCredits();
      return { ok: false, error: "Another test started at the same time used these credits. Check your balance and try again." };
    }

    const { data: test, error } = await db
      .from("tests")
      .insert({
        user_id: userId,
        website_id: websiteId,
        title,
        goal,
        configuration: {
          startUrl: url,
          plan: usage.plan,
          mode,
          credits,
          maxActionsPerPersona: personaBudget(mode, usage.limits).maxActions,
          maxDurationMsPerPersona: personaBudget(mode, usage.limits).maxDurationMs,
          ...(sealed ? { custom: { used: true, data: sealed } } : {}),
        },
      })
      .select("id")
      .single();
    if (error || !test) {
      await releaseCredits();
      return { ok: false, error: "Could not create the test." };
    }

    // The test exists now: attach the credits reserved above to it, so a refund finds them.
    await Promise.all([
      planUsageId ? db.from("usage").update({ test_id: test.id }).eq("id", planUsageId) : null,
      topupUsageId ? db.from("topup_credits").update({ test_id: test.id }).eq("id", topupUsageId) : null,
    ]);

    const { data: personaRows } = await db
      .from("personas")
      .insert(
        personas.map((p) => ({
          test_id: test.id,
          user_id: userId,
          name: p.name,
          role: p.role,
          goal: p.goal,
          configuration: p as unknown as Json,
        })),
      )
      .select("id");
    await db.from("sessions").insert((personaRows ?? []).map((p) => ({ test_id: test.id, persona_id: p.id, user_id: userId })));

    try {
      await enqueueTestRun(test.id);
    } catch (e) {
      await db.from("tests").update({ status: "failed", error: "Could not start the test worker." }).eq("id", test.id);
      await refundTestRun(userId, test.id);
      throw e;
    }
    return { ok: true, testId: test.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." };
  }
}

/**
 * Stops a test. The worker notices within a few seconds, stops the remaining personas and
 * still writes a report from those that finished. If the worker hasn't responded after a grace
 * period, a second request force-stops it here.
 */
export async function stopTestFor(userId: string, testId: string): Promise<Result<{ state: "stopping" | "stopped" }>> {
  try {
    const db = createAdminClient();
    const { data: test } = await db.from("tests").select("id, user_id, status, cancel_requested_at").eq("id", testId).maybeSingle();
    if (!test || test.user_id !== userId) return { ok: false, error: "Test not found." };
    if (!["queued", "running", "evaluating"].includes(test.status)) return { ok: true, state: "stopped" };

    if (test.status === "queued") {
      // Not picked up by a worker yet: stop it outright (and refund).
      await forceStopTest(testId, userId);
      return { ok: true, state: "stopped" };
    }
    if (!test.cancel_requested_at) {
      await db.from("tests").update({ cancel_requested_at: new Date().toISOString() }).eq("id", testId);
      return { ok: true, state: "stopping" };
    }
    if (Date.now() - new Date(test.cancel_requested_at).getTime() >= STOP_GRACE_MS && test.status !== "evaluating") {
      const state = await forceStopTest(testId, userId);
      // With steps recorded, a worker is now writing the report from them.
      return { ok: true, state: state === "reporting" ? "stopping" : "stopped" };
    }
    return { ok: true, state: "stopping" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not stop the test." };
  }
}
