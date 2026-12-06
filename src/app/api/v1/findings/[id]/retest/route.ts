import { z } from "zod";
import { env } from "@/lib/env";
import { apiError, apiJson, withApiKey } from "@/lib/api/respond";
import { retestFindingFor } from "@/lib/services/retest";

/**
 * Re-tests a finding: runs the original test's task again with the personas who hit the
 * problem. Uses test credits like any test. Returns `{ testId, personas, reportUrl }`; ask
 * GET /api/v1/findings/{id}/retest/{testId} for the verdict once it finishes.
 */
export const POST = withApiKey(async (_request, { userId }, ctx: RouteContext<"/api/v1/findings/[id]/retest">) => {
  const { id } = await ctx.params;
  if (!z.string().uuid().safeParse(id).success) return apiError(404, "not_found", "Finding not found.");

  const res = await retestFindingFor(userId, id);
  if (!res.ok) return apiError(400, "rejected", res.error);
  return apiJson({ testId: res.testId, personas: res.personas, reportUrl: `${env.appUrl()}/dashboard/tests/${res.testId}` }, 201);
});
