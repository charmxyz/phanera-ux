import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { acquireBrowser, assertBrowserCanReach, type BrowserHandle } from "@/lib/daytona/browser";
import { runPersonaAgent, type AgentRunResult } from "./persona-agent";
import { evaluateSession, synthesiseFindings } from "@/lib/evaluation/evaluate";
import { PersonaSchema, type Persona, type SessionEvaluation } from "@/lib/claude/schemas";
import { BILLING_COLUMNS, effectivePlan, planLimits } from "@/lib/usage/plans";
import { refundTestRun } from "@/lib/usage/usage";
import { STOPPED_SESSION_MSG } from "./stop";
import { openCustom, type CustomInstructions } from "./custom-instructions";
import type { StoredCustom } from "@/lib/tests/custom";
import { personaBudget, testModeOf } from "@/lib/tests/mode";
import type { Json, Outcome, PersonaRow, SessionRow, TestRow, WebsiteRow } from "@/types/database";

/** How long a freshly claimed test waits for its persona sessions to be saved. */
const SESSIONS_WAIT_MS = 15_000;
const SESSIONS_POLL_MS = 1_000;

// Personas run in parallel inside one browser; lower this on small machines (~500 MB each).
const MAX_CONCURRENT_PERSONAS = Math.max(1, Math.min(10, Number(process.env.PERSONA_CONCURRENCY) || 3));

/** How often a running test checks in; the worker sweep treats ~2 minutes of silence as a dead worker. */
export const HEARTBEAT_MS = 15_000;

/** Keeps the test's heartbeat fresh while `job` runs, so the worker sweep knows it's alive. */
export async function withHeartbeat<T>(testId: string, job: () => Promise<T>): Promise<T> {
  const db = createAdminClient();
  const beat = setInterval(() => {
    void db.from("tests").update({ heartbeat_at: new Date().toISOString() }).eq("id", testId).then(() => {}, () => {});
  }, HEARTBEAT_MS);
  try {
    return await job();
  } finally {
    clearInterval(beat);
  }
}

/** Removes a test's encrypted custom instructions, keeping only the fact that it had some. */
async function wipeCustom(testId: string, configuration: Json) {
  const db = createAdminClient();
  const { error } = await db.from("tests").update({ configuration: { ...(configuration as Record<string, Json>), custom: { used: true } } }).eq("id", testId);
  if (error) throw new Error(`could not remove custom instructions: ${error.message}`);
}

/** Sweeps up instructions left on tests that ended without ever starting (stopped while queued). */
export async function wipeFinishedCustom() {
  const db = createAdminClient();
  const { data } = await db
    .from("tests")
    .select("id, configuration")
    .in("status", ["complete", "partial", "failed"])
    .not("configuration->custom->>data", "is", null)
    .limit(100);
  for (const t of data ?? []) await wipeCustom(t.id, t.configuration);
}

/** Executes a full persona test in a background worker, never in a request. */
export function runTest(testId: string) {
  // Heartbeat for the whole run, including the (slow) report-writing phase.
  return withHeartbeat(testId, () => runTestInner(testId));
}

async function runTestInner(testId: string) {
  const db = createAdminClient();
  const { data: test } = await db.from("tests").select("*").eq("id", testId).single();
  if (!test) throw new Error(`Test ${testId} not found`);
  if (!["queued", "running"].includes(test.status)) return; // idempotent on retries

  const [{ data: website }, { data: profile }] = await Promise.all([
    db.from("websites").select("*").eq("id", test.website_id).single(),
    db.from("profiles").select(BILLING_COLUMNS).eq("id", test.user_id).single(),
  ]);
  // The test row is saved (as "queued") a moment before its personas and sessions, so the
  // worker can claim it in between. Wait for them instead of running a test with no personas.
  let personas: PersonaRow[] | null = null;
  let sessions: SessionRow[] | null = null;
  for (let waited = 0; ; waited += SESSIONS_POLL_MS) {
    const [p, s] = await Promise.all([
      db.from("personas").select("*").eq("test_id", testId),
      db.from("sessions").select("*").eq("test_id", testId),
    ]);
    personas = p.data;
    sessions = s.data;
    const ready = personas?.length && sessions?.length && sessions.length >= personas.length;
    if (ready || waited >= SESSIONS_WAIT_MS) break;
    await new Promise((r) => setTimeout(r, SESSIONS_POLL_MS));
  }
  if (!website || !personas || !sessions) throw new Error("Test data incomplete");
  if (!sessions.length) {
    const error = "This test didn't start properly, so it wasn't counted against your usage. Wait a minute and run it again.";
    await db.from("tests").update({ status: "failed", error, completed_at: new Date().toISOString() }).eq("id", testId).in("status", ["queued", "running"]);
    await refundTestRun(test.user_id, testId);
    return;
  }
  const limits = planLimits(effectivePlan(profile));
  const cfg = (test.configuration ?? {}) as { startUrl?: string; custom?: StoredCustom };
  const mode = testModeOf(test.configuration);
  const { maxActions, maxDurationMs } = personaBudget(mode, limits);

  // Custom instructions live in memory from here on: a test is never restarted from scratch,
  // so the encrypted copy (which may hold a password) can go before the first persona runs.
  let custom: CustomInstructions | null = null;
  if (cfg.custom) {
    try {
      if (effectivePlan(profile) !== "startup") throw new Error("not on Startup");
      custom = openCustom(cfg.custom.data ?? "", test.user_id);
      await wipeCustom(testId, test.configuration);
    } catch (e) {
      console.error(`[test ${testId}] custom instructions unavailable:`, e instanceof Error ? e.message : e);
      const error = "Your custom instructions couldn't be loaded, so this test didn't run and wasn't counted against your usage. Please create it again.";
      await wipeCustom(testId, test.configuration).catch(() => {});
      await db.from("sessions").update({ status: "failed", error, current_activity: null }).eq("test_id", testId).in("status", ["queued", "running"]);
      await db.from("tests").update({ status: "failed", error, completed_at: new Date().toISOString() }).eq("id", testId).in("status", ["queued", "running"]);
      await refundTestRun(test.user_id, testId);
      return;
    }
  }

  await db.from("tests").update({ status: "running", started_at: new Date().toISOString(), heartbeat_at: new Date().toISOString(), error: null }).eq("id", testId);

  // The user can stop the test from the dashboard; watch for it while personas run.
  const stop = new AbortController();
  const watch = setInterval(async () => {
    const { data } = await db.from("tests").select("cancel_requested_at, status").eq("id", testId).single();
    if (data?.cancel_requested_at || data?.status === "failed") stop.abort();
  }, 3000);
  const stopped = () => stop.signal.aborted;
  /** Final status writes only apply while the test is still ours (not force-stopped meanwhile). */
  const setTest = (fields: Partial<TestRow>) =>
    db.from("tests").update(fields).eq("id", testId).in("status", ["running", "evaluating"]);

  let handle: BrowserHandle | null = null;
  const results: { persona: Persona; personaName: string; run: AgentRunResult | null; evaluation: SessionEvaluation | null }[] = [];

  try {
    handle = await acquireBrowser();
    const browser = handle.browser;
    await db.from("sessions").update({ current_activity: "Checking the website is reachable" }).eq("test_id", testId);
    await assertBrowserCanReach(browser, cfg.startUrl ?? website.url);
    // Queued personas fall back to "Waiting for a browser" until their turn.
    await db.from("sessions").update({ current_activity: null }).eq("test_id", testId).eq("status", "queued");

    const queue = [...sessions];
    const worker = async () => {
      while (queue.length && !stopped()) {
        const session = queue.shift()!;
        const row = personas.find((p) => p.id === session.persona_id)!;
        const persona = PersonaSchema.parse({ ...(row.configuration as object), name: row.name, role: row.role, goal: row.goal });
        await db.from("sessions").update({ status: "running", started_at: new Date().toISOString(), current_activity: "Starting browser" }).eq("id", session.id);

        let run: AgentRunResult | null = null;
        let evaluation: SessionEvaluation | null = null;
        try {
          // Second line of defence on top of the agent's own watchdog.
          const watchdogMs = maxDurationMs + 3 * 60_000;
          let timer: ReturnType<typeof setTimeout> | undefined;
          run = await Promise.race([
            runPersonaAgent(browser, {
            sessionId: session.id,
            userId: test.user_id,
            startUrl: cfg.startUrl ?? website.url,
            allowedDomain: website.domain,
            persona,
            testGoal: test.goal,
            mode,
            maxActions,
            maxDurationMs,
            screenshots: limits.screenshots,
            custom,
            signal: stop.signal,
          }),
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => reject(new Error("The persona's browser stopped responding.")), watchdogMs);
            }),
          ]).finally(() => clearTimeout(timer));
          // A persona stopped before doing anything has nothing to judge. One stopped mid-way
          // is still evaluated on the steps it recorded, so the report keeps that evidence.
          if ((stopped() || run.ending === "stopped") && !run.steps.some((s) => s.step > 0)) {
            await db
              .from("sessions")
              .update({ status: "failed", error: STOPPED_SESSION_MSG, current_activity: null, duration_ms: run.durationMs, completed_at: new Date().toISOString() })
              .eq("id", session.id);
            results.push({ persona, personaName: row.name, run: null, evaluation: null });
            continue;
          }
          await db.from("sessions").update({ current_activity: "Evaluating session" }).eq("id", session.id);
          evaluation = await evaluateSession({ persona, testGoal: test.goal, mode, websiteSummary: website.summary, run, customInstructions: custom?.instructions });

          const environmentFailure = run.ending === "error" && run.steps.length <= 1;
          await db
            .from("sessions")
            .update({
              status: environmentFailure ? "failed" : "completed",
              outcome: evaluation.outcome as Outcome,
              evaluation: evaluation as unknown as Json,
              agent_summary: run.finalReport,
              duration_ms: run.durationMs,
              action_count: run.steps.filter((s) => s.step > 0).length,
              current_activity: null,
              error: run.ending === "error" ? run.finalReport : null,
              completed_at: new Date().toISOString(),
            })
            .eq("id", session.id);
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Session failed";
          await db
            .from("sessions")
            .update({ status: "failed", outcome: "inconclusive", error: msg, current_activity: null, duration_ms: run?.durationMs ?? null, completed_at: new Date().toISOString() })
            .eq("id", session.id);
        }
        results.push({ persona, personaName: row.name, run, evaluation });
      }
    };
    await Promise.all(Array.from({ length: Math.min(MAX_CONCURRENT_PERSONAS, sessions.length) }, worker));
    if (stopped()) {
      await db.from("sessions").update({ status: "failed", error: STOPPED_SESSION_MSG, current_activity: null }).eq("test_id", testId).in("status", ["queued", "running"]);
    }
  } catch (e) {
    // Could not acquire a browser at all: fail every pending session, refund usage.
    const msg = e instanceof Error ? e.message : "Browser environment failed";
    await db.from("sessions").update({ status: "failed", error: msg, current_activity: null }).eq("test_id", testId).in("status", ["queued", "running"]);
    await db.from("tests").update({ status: "failed", error: msg, completed_at: new Date().toISOString() }).eq("id", testId);
    await refundTestRun(test.user_id, testId);
    throw e;
  } finally {
    clearInterval(watch);
    await handle?.release();
  }

  const usable = results.filter((r): r is UsableSession => Boolean(r.run && r.evaluation));
  if (usable.length === 0) {
    const error = stopped()
      ? "Stopped before any persona took an action. This run wasn't counted against your usage."
      : "None of the personas could finish, so there's no report. This run wasn't counted against your usage. Wait a few minutes and run it again.";
    await setTest({ status: "failed", error, completed_at: new Date().toISOString() });
    await refundTestRun(test.user_id, testId);
    return;
  }
  // If stopped, the report is still written from everything the personas recorded.
  await writeReport({
    test,
    website,
    usable,
    total: results.length,
    note: stopped() ? "Stopped early. This report covers the steps recorded before the stop." : null,
    customInstructions: custom?.instructions,
  });
}

export type UsableSession = { persona: Persona; personaName: string; run: AgentRunResult; evaluation: SessionEvaluation };

/** Synthesises findings from evaluated sessions and completes the test. */
export async function writeReport(input: { test: TestRow; website: WebsiteRow; usable: UsableSession[]; total: number; note: string | null; customInstructions?: string | null }) {
  const { test, website, usable, total, note } = input;
  const db = createAdminClient();
  const testId = test.id;
  const setTest = (fields: Partial<TestRow>) =>
    db.from("tests").update(fields).eq("id", testId).in("status", ["running", "evaluating"]);
  const mode = testModeOf(test.configuration);

  await setTest({ status: "evaluating" });
  const measured = (website.readiness as { measured?: unknown } | null)?.measured ?? null;

  try {
    const report = await synthesiseFindings({
      testGoal: test.goal,
      mode,
      websiteSummary: website.summary,
      measuredReadiness: measured,
      customInstructions: input.customInstructions,
      sessions: usable.map((r) => ({ persona: r.persona, ending: r.run.ending, evaluation: r.evaluation, steps: r.run.steps })),
    });

    if (report.findings.length) {
      await db.from("findings").insert(
        report.findings.map((f) => ({
          test_id: testId,
          user_id: test.user_id,
          title: f.title,
          description: f.description,
          category: f.category,
          severity: f.severity,
          // Downgrade "confirmed" claims that cite no step evidence.
          confidence: f.confidence === "confirmed" && !f.evidence.some((e) => e.step != null) ? "likely" : f.confidence,
          impacted_personas: f.impacted_personas,
          recommendation: f.recommendation,
          evidence: f.evidence as unknown as Json,
          page_url: f.page_url,
        })),
      );
    }

    const outcomes = usable.map((r) => r.evaluation.outcome);
    const count = (o: string) => outcomes.filter((x) => x === o).length;
    await setTest({
      status: usable.length < total ? "partial" : "complete",
      completed_at: new Date().toISOString(),
      summary: {
        conclusion: report.conclusion,
        top_fixes: report.top_fixes,
        readiness: report.readiness_interpretation,
        counts: {
          personas: total,
          success: count("success"),
          partial: count("partial_success"),
          failed: count("failed") + count("blocked") + count("abandoned"),
          inconclusive: count("inconclusive") + (total - usable.length),
        },
      } as unknown as Json,
      error: note,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Findings generation failed";
    await setTest({ status: "partial", error: `Sessions recorded, but the report could not be generated: ${msg}`, completed_at: new Date().toISOString() });
  }
}
