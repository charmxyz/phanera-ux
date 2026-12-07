export type PlanId = "free" | "startup";

export const PLAN_LIMITS = {
  free: {
    label: "Free",
    lifetimeTestRuns: 5,
    monthlyTestRuns: null as number | null,
    personasPerTest: 3,
    pagesPerScan: 10,
    maxActionsPerPersona: 8,
    maxDurationMsPerPersona: 3 * 60_000,
    screenshots: "key" as "key" | "all",
    scansPerDay: 10,
  },
  startup: {
    label: "Startup",
    lifetimeTestRuns: null as number | null,
    monthlyTestRuns: 10,
    personasPerTest: 10,
    pagesPerScan: 50,
    maxActionsPerPersona: 30,
    maxDurationMsPerPersona: 10 * 60_000,
    screenshots: "all" as "key" | "all",
    scansPerDay: 40,
  },
} as const;

export function planLimits(plan: string | null | undefined) {
  return PLAN_LIMITS[(plan as PlanId) in PLAN_LIMITS ? (plan as PlanId) : "free"];
}

export type BillingProfile = {
  plan: string | null;
  billing_provider?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean | null;
};

/** Paying subscribers keep access for a few days past the period end if a renewal webhook is late. */
const RENEWAL_GRACE_MS = 3 * 24 * 3600_000;

/**
 * The plan a user is entitled to right now. Webhooks set `plan`, but a cancelled subscription
 * (or a missed renewal) also expires here on its own, so access never outlives what was paid for.
 */
export function effectivePlan(p: BillingProfile | null | undefined): PlanId {
  if (!p || p.plan !== "startup") return "free";
  if (p.billing_provider === "comp") return "startup";
  if (!p.current_period_end) return p.cancel_at_period_end ? "free" : "startup";
  const end = new Date(p.current_period_end).getTime();
  const grace = p.cancel_at_period_end ? 0 : RENEWAL_GRACE_MS;
  return Date.now() > end + grace ? "free" : "startup";
}

export const BILLING_COLUMNS = "plan, billing_provider, current_period_end, cancel_at_period_end";

/** Display price. The amount actually charged is set on the Stripe Price / PayPal plan. */
export const STARTUP_PRICE = { label: "£25", amount: "25.00", currency: "GBP" } as const;

/**
 * One-off top-ups for Startup subscribers. Credits never expire and are spent after the monthly
 * allowance runs out. The amount actually charged is set on each pack's Stripe Price
 * (STRIPE_TOPUP_<id>_PRICE_ID); `credits` here is what we add once Stripe confirms payment.
 */
export const CREDIT_PACKS = [
  { id: "10", credits: 10, label: "£25", was: null, perTest: "£2.50", best: false },
  { id: "50", credits: 50, label: "£100", was: "£125", perTest: "£2", best: true },
] as const;
export type CreditPackId = (typeof CREDIT_PACKS)[number]["id"];
