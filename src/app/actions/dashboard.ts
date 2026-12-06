"use server";

import type { z } from "zod";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import type { Persona } from "@/lib/claude/schemas";
import { generateExtraPersonaFor, regeneratePersonasFor, startDiscoveryFor, type Result } from "@/lib/services/websites";
import { createTestFor, stopTestFor, type CreateTestInput } from "@/lib/services/tests";

// The work happens in src/lib/services (shared with /api/v1). These actions add the signed-in
// user and refresh the dashboard pages a change affects.

const SIGN_IN_AGAIN = { ok: false, error: "You need to sign in again." } as const;

/** Confirms a URL in the dashboard and starts discovery (PRD §9.1). */
export async function startDiscovery(rawUrl: string): Promise<Result<{ websiteId: string }>> {
  const user = await getUser();
  if (!user) return SIGN_IN_AGAIN;
  const res = await startDiscoveryFor(user.id, rawUrl);
  if (res.ok) revalidatePath("/dashboard");
  return res;
}

export async function regeneratePersonas(websiteId: string, goal: string): Promise<Result<{ personas: Persona[] }>> {
  const user = await getUser();
  if (!user) return SIGN_IN_AGAIN;
  return regeneratePersonasFor(user.id, websiteId, goal);
}

/** Generates one more persona for the product's real audience, distinct from `existing`. */
export async function generateExtraPersona(websiteId: string, goal: string, existing: Persona[]): Promise<Result<{ persona: Persona }>> {
  const user = await getUser();
  if (!user) return SIGN_IN_AGAIN;
  return generateExtraPersonaFor(user.id, websiteId, goal, existing);
}

/** Validates everything in PRD §11.2, reserves usage, and enqueues the run. */
export async function createTest(input: z.input<typeof CreateTestInput>): Promise<Result<{ testId: string }>> {
  const user = await getUser();
  if (!user) return SIGN_IN_AGAIN;
  const res = await createTestFor(user.id, input);
  if (res.ok) revalidatePath("/dashboard");
  return res;
}

/**
 * Stops a test. The worker notices within a few seconds, stops the remaining personas and
 * still writes a report from those that finished. If the worker hasn't responded after a grace
 * period, a second click force-stops it here.
 */
export async function stopTest(testId: string): Promise<Result<{ state: "stopping" | "stopped" }>> {
  const user = await getUser();
  if (!user) return SIGN_IN_AGAIN;
  const res = await stopTestFor(user.id, testId);
  if (res.ok) revalidatePath(`/dashboard/tests/${testId}`);
  return res;
}
