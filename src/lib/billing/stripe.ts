import "server-only";
import Stripe from "stripe";
import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { applySubscription } from "./sync";

let client: Stripe | null = null;
export function stripe(): Stripe {
  const key = env.stripeSecretKey();
  if (!key) throw new Error("Stripe is not configured.");
  client ??= new Stripe(key);
  return client;
}

/** Stripe statuses that grant access. past_due keeps access while Stripe retries the card. */
const ENTITLED = new Set(["active", "trialing", "past_due"]);

/** Re-reads the subscription from Stripe and writes it to the owner's profile. */
export async function syncStripeSubscription(subscriptionId: string) {
  const sub = await stripe().subscriptions.retrieve(subscriptionId);
  // Since API 2025-03-31 the billing period lives on each subscription item.
  const periodEnd = Math.max(0, ...sub.items.data.map((i) => i.current_period_end ?? 0));
  return applySubscription({
    provider: "stripe",
    subscriptionId: sub.id,
    userId: sub.metadata?.userId ?? null,
    entitled: ENTITLED.has(sub.status),
    status: sub.status,
    currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
    cancelAtPeriodEnd: sub.cancel_at_period_end || sub.cancel_at != null,
    stripeCustomerId: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
  });
}

/**
 * Records a paid top-up pack from its Checkout Session. The webhook and the return page both
 * call this; the unique session id means the credits are only ever added once.
 * Returns null while the payment isn't confirmed yet (or if the session isn't a top-up).
 */
export async function fulfillTopup(sessionId: string): Promise<{ credits: number } | null> {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  if (session.mode !== "payment" || session.metadata?.kind !== "topup") return null;
  if (session.payment_status !== "paid") return null;
  const userId = session.metadata.userId ?? session.client_reference_id;
  const credits = Number(session.metadata.credits);
  if (!userId || !Number.isInteger(credits) || credits <= 0) throw new Error(`Top-up session ${session.id} has bad metadata.`);

  const { error } = await createAdminClient()
    .from("topup_credits")
    .upsert(
      {
        user_id: userId,
        quantity: credits,
        stripe_checkout_session_id: session.id,
        amount_paid: session.amount_total,
        currency: session.currency,
      },
      { onConflict: "stripe_checkout_session_id", ignoreDuplicates: true },
    );
  if (error) throw new Error(`Could not record top-up ${session.id}: ${error.message}`);
  return { credits };
}
