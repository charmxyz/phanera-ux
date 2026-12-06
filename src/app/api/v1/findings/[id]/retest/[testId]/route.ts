import { z } from "zod";
import { env } from "@/lib/env";
import { apiError, apiJson, withApiKey } from "@/lib/api/respond";
import { retestVerdictFor } from "@/lib/services/retest";

// Judging a finished re-test is one Claude call.
export const maxDuration = 120;

/**
 * A re-test's progress, and once it has finished, whether the finding's problem is still there:
 * `{ state: "running" }`, `{ state: "failed", message }`, or
 * `{ state: "done", verdict: "fixed" | "still_present" | "inconclusive", explanation }`,
 * each with `reportUrl`.
 */
export const GET = withApiKey(async (_request, { userId }, ctx: RouteContext<"/api/v1/findings/[id]/retest/[testId]">) => {
  const { id, testId } = await ctx.params;
  const uuid = z.string().uuid();
  if (!uuid.safeParse(id).success || !uuid.safeParse(testId).success) return apiError(404, "not_found", "Re-test not found.");

  const res = await retestVerdictFor(userId, id, testId);
  if (!res.ok) return apiError(404, "not_found", res.error);
  return apiJson({ ...res.status, reportUrl: `${env.appUrl()}/dashboard/tests/${testId}` });
});
