import { createAdminClient } from "@/lib/supabase/admin";
import { getUsageSummary } from "@/lib/usage/usage";
import { apiJson, withApiKey } from "@/lib/api/respond";

/**
 * Who this API key belongs to, with plan and usage. Integrations call it to check a key
 * works (the Jira app does so when an admin connects Phanera) and to show the account.
 */
export const GET = withApiKey(async (_request, { userId }) => {
  const db = createAdminClient();
  const [{ data: profile }, { count: websites }, usage] = await Promise.all([
    db.from("profiles").select("email").eq("id", userId).single(),
    db.from("websites").select("id", { count: "exact", head: true }).eq("user_id", userId),
    getUsageSummary(userId),
  ]);
  return apiJson({
    email: profile?.email ?? null,
    plan: usage.limits.label,
    websites: websites ?? 0,
    tests: { used: usage.used, allowance: usage.allowance, remaining: usage.remaining, period: usage.period },
  });
});
