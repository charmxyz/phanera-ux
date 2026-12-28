import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { BILLING_COLUMNS, effectivePlan, planLimits, usagePeriod } from "./plans";

export async function getUsageSummary(userId: string) {
  const db = createAdminClient();
  const { data: profile } = await db.from("profiles").select(BILLING_COLUMNS).eq("id", userId).single();
  const plan = effectivePlan(profile);
  const limits = planLimits(plan);
  const monthly = limits.monthlyTestRuns != null;
  const { start: periodStart, end: periodEnd } = usagePeriod(profile);

  let q = db.from("usage").select("quantity").eq("user_id", userId).eq("usage_type", "test_run");
  if (monthly) q = q.gte("created_at", periodStart.toISOString());
  const [{ data }, topups] = await Promise.all([q, db.from("topup_credits").select("quantity, created_at").eq("user_id", userId)]);
  // Rows with a negative quantity are manual credits (extra tests granted to an account),
  // so they raise the allowance instead of lowering the used count.
  const planUsed = (data ?? []).reduce((a, r) => a + Math.max(0, r.quantity), 0);
  const credits = (data ?? []).reduce((a, r) => a + Math.max(0, -r.quantity), 0);
  const planAllowance = (limits.lifetimeTestRuns ?? limits.monthlyTestRuns ?? 0) + credits;
  const planRemaining = Math.max(0, planAllowance - planUsed);

  // Bought top-ups never expire: the balance is everything bought minus everything spent.
  // (Read errors count as no top-ups, so a missing table can't break the dashboard.)
  const rows = topups.error ? [] : (topups.data ?? []);
  const topupSum = rows.reduce((a, r) => a + r.quantity, 0);
  const topupBalance = Math.max(0, topupSum);
  const topupUsed = rows
    .filter((r) => r.quantity < 0 && (!monthly || new Date(r.created_at) >= periodStart))
    .reduce((a, r) => a - r.quantity, 0);

  return {
    plan,
    limits,
    /** Credits spent this period (lifetime on Free), from the plan and from top-ups. */
    used: planUsed + topupUsed,
    /** Plan allowance plus every top-up credit available this period. */
    allowance: planAllowance + topupBalance + topupUsed,
    remaining: planRemaining + topupBalance,
    /** Left in the plan allowance; spent before top-ups. */
    planRemaining,
    /** Bought top-up credits left. */
    topupBalance,
    /** More plan credits spent than allowed: only possible when tests start at the same moment. */
    planOverdrawn: planUsed > planAllowance,
    /** More top-up credits spent than bought: likewise. */
    topupOverdrawn: topupSum < 0,
    /** When the monthly allowance resets. Null on Free (lifetime) and when the plan is ending instead. */
    resetsAt: monthly && !profile?.cancel_at_period_end ? periodEnd.toISOString() : null,
    period: limits.lifetimeTestRuns != null ? ("lifetime" as const) : ("month" as const),
  };
}

export async function countScansToday(userId: string) {
  const db = createAdminClient();
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await db
    .from("usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("usage_type", "discovery_scan")
    .gte("created_at", since);
  return count ?? 0;
}

/**
 * Reserves one of today's website analyses, or returns null when the daily limit is reached.
 * The row is written first and the count checked after, so parallel requests (easy to send
 * through the API) can't all slip under the limit; the loser's row is removed again.
 */
export async function reserveScan(userId: string, scansPerDay: number): Promise<string | null> {
  if ((await countScansToday(userId)) >= scansPerDay) return null;
  const db = createAdminClient();
  const { data } = await db.from("usage").insert({ user_id: userId, usage_type: "discovery_scan" }).select("id").single();
  if (!data) return null;
  if ((await countScansToday(userId)) > scansPerDay) {
    await db.from("usage").delete().eq("id", data.id);
    return null;
  }
  return data.id;
}

/** Refund a reserved test run when it failed for reasons outside the user's control. */
export async function refundTestRun(userId: string, testId: string) {
  const db = createAdminClient();
  await Promise.all([
    db.from("usage").delete().eq("user_id", userId).eq("test_id", testId).eq("usage_type", "test_run"),
    // Top-up credits the test spent; never the purchase rows, which have no test.
    db.from("topup_credits").delete().eq("user_id", userId).eq("test_id", testId).lt("quantity", 0),
  ]);
}
