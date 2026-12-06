import "server-only";
import { authenticateApiKey } from "@/lib/api/keys";

/** JSON error in the one shape every /api/v1 route uses: `{ error: { code, message } }`. */
export function apiError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export function apiJson(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Reads a JSON object body, or returns null when the body is missing or not a JSON object. */
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Wraps a /api/v1 handler: checks the API key first and turns unexpected errors into a
 * 500 without leaking details. The handler receives the key owner's user id.
 */
export function withApiKey<Ctx>(handler: (request: Request, auth: { userId: string }, ctx: Ctx) => Promise<Response>) {
  return async (request: Request, ctx: Ctx) => {
    const auth = await authenticateApiKey(request);
    if (!auth) return apiError(401, "unauthorized", "Missing or invalid API key. Create one in Phanera under Settings → API keys.");
    try {
      return await handler(request, auth, ctx);
    } catch (e) {
      console.error("[api/v1] handler failed", request.method, new URL(request.url).pathname, e);
      return apiError(500, "internal", "Something went wrong on our side. Try again.");
    }
  };
}
