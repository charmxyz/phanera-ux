// Standalone job worker: polls Supabase for queued discovery scans and test runs and
// executes them with headless Chromium in this container. Run with JOB_RUNNER=worker
// on the web app so it leaves jobs queued for this process.
//
//   pnpm worker            (locally)
//   Dockerfile.worker      (Railway / EC2 / any container host)
//
// Safe to run several copies: each job is claimed with a conditional update, so only
// one worker ever wins it.
import { createAdminClient } from "@/lib/supabase/admin";
import { runDiscovery } from "@/lib/discovery/run";
import { runTest, wipeFinishedCustom, withHeartbeat } from "@/lib/agents/run-test";
import { finishFromRecordedSteps } from "@/lib/agents/salvage";
import { refundTestRun } from "@/lib/usage/usage";
import { failInterruptedTest, forceStopTest, MAX_SALVAGE_ATTEMPTS, STOP_GRACE_MS } from "@/lib/agents/stop";
import os from "node:os";
import { readFileSync } from "node:fs";
import type { DiscoveryStatus } from "@/types/database";

const POLL_MS = Number(process.env.WORKER_POLL_MS) || 3000;
const MAX_TESTS = Math.max(1, Number(process.env.WORKER_MAX_TESTS) || 1);
const MAX_DISCOVERIES = Math.max(1, Number(process.env.WORKER_MAX_DISCOVERIES) || 2);
// A running test that hasn't sent a heartbeat for this long lost its worker (crash, OOM, redeploy).
const ORPHAN_TEST_MS = 2 * 60_000;
// Hard ceiling for any test, heartbeat or not.
const STALE_TEST_MS = 75 * 60_000;
const STALE_DISCOVERY_MS = 15 * 60_000;
const ACTIVE_DISCOVERY: DiscoveryStatus[] = ["fetching", "discovering", "extracting", "analysing"];

const db = createAdminClient();
let stopping = false;
const running = { tests: 0, discoveries: 0 };
const activeTests = new Set<string>();
const log = (...a: unknown[]) => console.log(new Date().toISOString(), "[worker]", ...a);

async function claimDiscovery(): Promise<string | null> {
  const { data: candidates } = await db.from("websites").select("id").eq("discovery_status", "queued").order("updated_at").limit(5);
  for (const c of candidates ?? []) {
    const { data } = await db
      .from("websites")
      .update({ discovery_status: "fetching", updated_at: new Date().toISOString() })
      .eq("id", c.id)
      .eq("discovery_status", "queued")
      .select("id");
    if (data?.length) return c.id;
  }
  return null;
}

async function claimTest(): Promise<string | null> {
  const { data: candidates } = await db.from("tests").select("id").eq("status", "queued").order("created_at").limit(5);
  for (const c of candidates ?? []) {
    const { data } = await db
      .from("tests")
      .update({ status: "running", started_at: new Date().toISOString(), heartbeat_at: new Date().toISOString() })
      .eq("id", c.id)
      .eq("status", "queued")
      .select("id");
    if (data?.length) return c.id;
  }
  return null;
}

async function failStaleJobs() {
  const now = Date.now();
  const { data: tests } = await db
    .from("tests")
    .select("id, user_id")
    .in("status", ["running", "evaluating"])
    .lt("started_at", new Date(now - STALE_TEST_MS).toISOString());
  for (const t of tests ?? []) {
    const msg = "The test worker stopped before this test finished. Your test run was refunded; please try again.";
    await db.from("sessions").update({ status: "failed", error: msg, current_activity: null }).eq("test_id", t.id).in("status", ["queued", "running"]);
    await db.from("tests").update({ status: "failed", error: msg, completed_at: new Date().toISOString() }).eq("id", t.id);
    await refundTestRun(t.user_id, t.id);
    log("failed stale test", t.id);
  }
  // Tests whose worker died: heartbeat silent (or never sent, for runs claimed by older workers).
  const silentSince = new Date(now - ORPHAN_TEST_MS).toISOString();
  const { data: orphans } = await db
    .from("tests")
    .select("id, user_id, attempts, cancel_requested_at, heartbeat_at, started_at")
    .in("status", ["running", "evaluating"])
    .or(`heartbeat_at.lt."${silentSince}",and(heartbeat_at.is.null,started_at.lt."${silentSince}")`);
  // Never restart from scratch: write the report from the steps already recorded. If that
  // salvage itself dies (it bumped `attempts`), fail and refund instead of looping.
  for (const t of orphans ?? []) {
    if (activeTests.has(t.id)) continue; // ours and alive (heartbeat write may just be slow)
    if (stopping) break;
    if (t.attempts >= MAX_SALVAGE_ATTEMPTS) {
      await failInterruptedTest(t, "The test worker stopped twice before this test finished. This run wasn't counted against your usage; please try again.");
      log(`orphaned test ${t.id}: failed (salvage already attempted)`);
      continue;
    }
    // Claim it so only one worker salvages it.
    const { data: claimed } = await db
      .from("tests")
      .update({ status: "evaluating", attempts: t.attempts + 1, heartbeat_at: new Date().toISOString() })
      .eq("id", t.id)
      .eq("attempts", t.attempts)
      .in("status", ["running", "evaluating"])
      .select("id");
    if (!claimed?.length) continue;
    log(`orphaned test ${t.id}: writing the report from its recorded steps`);
    activeTests.add(t.id);
    launch("tests", t.id, () => withHeartbeat(t.id, () => finishFromRecordedSteps(t.id)).finally(() => activeTests.delete(t.id)));
  }

  // Stop requests the running job never picked up (e.g. it was stuck) are applied here.
  // (A force-stopped test with recorded steps moves to "evaluating" for its report.)
  const { data: stuck } = await db
    .from("tests")
    .select("id, user_id")
    .in("status", ["queued", "running"])
    .lt("cancel_requested_at", new Date(now - 2 * STOP_GRACE_MS).toISOString());
  for (const t of stuck ?? []) {
    log(`force-stopped test ${t.id}: ${await forceStopTest(t.id, t.user_id)}`);
  }
  const { data: sites } = await db
    .from("websites")
    .select("id")
    .in("discovery_status", ACTIVE_DISCOVERY)
    .lt("updated_at", new Date(now - STALE_DISCOVERY_MS).toISOString());
  for (const s of sites ?? []) {
    await db.from("websites").update({ discovery_status: "failed", discovery_error: "Discovery was interrupted. Please rescan." }).eq("id", s.id);
    log("failed stale discovery", s.id);
  }
}

function launch(kind: "tests" | "discoveries", id: string, job: () => Promise<unknown>) {
  running[kind]++;
  log(`start ${kind === "tests" ? "test" : "discovery"} ${id}`);
  const t0 = Date.now();
  job()
    .then(() => log(`done ${id} in ${Math.round((Date.now() - t0) / 1000)}s`))
    .catch((e) => log(`job ${id} failed:`, e instanceof Error ? e.message : e))
    .finally(() => running[kind]--);
}

async function tick() {
  if (stopping) return;
  while (running.discoveries < MAX_DISCOVERIES) {
    const id = await claimDiscovery();
    if (!id) break;
    launch("discoveries", id, () => runDiscovery(id));
  }
  while (running.tests < MAX_TESTS) {
    const id = await claimTest();
    if (!id) break;
    activeTests.add(id);
    launch("tests", id, () => runTest(id).finally(() => activeTests.delete(id)));
  }
}

// --- Diagnostics: tell "process died" (OOM, crash) apart from "process froze" in the Railway logs.

/** Container memory from cgroups (what Railway's OOM killer counts), not the host-wide os.freemem(). */
function containerMemory() {
  const mb = (path: string) => {
    try {
      const v = readFileSync(path, "utf8").trim();
      return v === "max" ? null : Math.round(Number(v) / 1024 / 1024);
    } catch {
      return null;
    }
  };
  const used = mb("/sys/fs/cgroup/memory.current") ?? mb("/sys/fs/cgroup/memory/memory.usage_in_bytes");
  const limit = mb("/sys/fs/cgroup/memory.max") ?? mb("/sys/fs/cgroup/memory/memory.limit_in_bytes");
  return used == null ? "container mem n/a" : `container mem ${used}${limit ? ` of ${limit}` : ""} MB`;
}

function logHealth() {
  const mb = (n: number) => Math.round(n / 1024 / 1024);
  log(`health · running tests ${running.tests} · ${containerMemory()} · node rss ${mb(process.memoryUsage().rss)} MB · load ${os.loadavg()[0].toFixed(1)}`);
}

// If the event loop stalls, heartbeats stop and the test is salvaged as "worker stopped".
// This line shows the stall happened (and how long) instead of leaving silence in the logs.
let lastTick = Date.now();
setInterval(() => {
  const lag = Date.now() - lastTick - 1000;
  if (lag > 2000) log(`event loop was blocked for ${lag}ms`);
  lastTick = Date.now();
}, 1000).unref();

// One stray rejected promise would otherwise crash the process and every test running in it.
process.on("unhandledRejection", (e) => log("unhandled rejection (kept running):", e instanceof Error ? e.stack : e));
process.on("uncaughtException", (e) => {
  log("FATAL uncaught exception:", e.stack ?? e);
  logHealth();
  process.exit(1);
});
process.on("exit", (code) => log(`exit code ${code} with ${running.tests} test(s) running`));

async function main() {
  log(`up · tests ≤${MAX_TESTS} · discoveries ≤${MAX_DISCOVERIES} · personas/test ${process.env.PERSONA_CONCURRENCY ?? 3} · poll ${POLL_MS}ms`);
  let lastStaleCheck = 0;
  let lastHealth = 0;
  while (!stopping) {
    try {
      // Every 15s while tests run, so the last line before an OOM kill shows memory climbing.
      if (Date.now() - lastHealth > (running.tests ? 15_000 : 60_000)) {
        lastHealth = Date.now();
        logHealth();
      }
      if (Date.now() - lastStaleCheck > 60_000) {
        lastStaleCheck = Date.now();
        await failStaleJobs();
        await wipeFinishedCustom();
      }
      await tick();
    } catch (e) {
      log("poll error:", e instanceof Error ? e.message : e);
    }
    await new Promise((r) => setTimeout(r, POLL_MS));
  }
}

for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, async () => {
    if (stopping) process.exit(1);
    stopping = true;
    log(`${sig}: no new jobs; waiting for ${running.tests + running.discoveries} running job(s)`);
    const deadline = Date.now() + 20_000;
    while (running.tests + running.discoveries > 0 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 500));
    // Tests still running can't finish here. Mark them silent now, so the next worker's first
    // sweep writes their reports from the recorded steps instead of waiting 2 minutes.
    for (const id of activeTests) {
      await db.from("tests").update({ heartbeat_at: new Date(0).toISOString() }).eq("id", id).in("status", ["running", "evaluating"]).then(
        () => log(`handed back test ${id} for a report from its recorded steps`),
        (e) => log(`handing back test ${id} failed: ${e instanceof Error ? e.message : e}`),
      );
    }
    process.exit(0);
  });
}

main();
