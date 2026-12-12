import "server-only";
import { API_ACCESS_EMAIL, authenticateApiKey, hitRateLimit, type RateLimitState } from "@/lib/api/keys";
import { logApiRequest } from "@/lib/api/log";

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
    const started = Date.now();
    const auth = await authenticateApiKey(request);
    const done = (res: Response) => {
      logApiRequest(request, auth, res.status, Date.now() - started);
      return res;
    };
    if (!auth) return done(apiError(401, "unauthorized", `Missing or invalid API key. API access is on request: email ${API_ACCESS_EMAIL}, then create a key in Phanera under Settings → API keys.`));

    const rate = await hitRateLimit(auth.keyId);
    if (rate?.limited) {
      const res = apiError(
        429,
        "rate_limited",
        `This key allows ${rate.limit} requests a minute. Wait a moment, or raise the limit in Phanera under Settings → API keys.`,
      );
      res.headers.set("Retry-After", String(Math.max(1, Math.ceil((rate.resetAt.getTime() - Date.now()) / 1000))));
      return done(withRateHeaders(res, rate));
    }

    try {
      return done(withRateHeaders(await handler(request, auth, ctx), rate));
    } catch (e) {
      console.error("[api/v1] handler failed", request.method, new URL(request.url).pathname, e);
      return done(withRateHeaders(apiError(500, "internal", "Something went wrong on our side. Try again."), rate));
    }
  };
}

/** Tells callers their limit, what's left this minute and when it resets (Unix seconds). */
function withRateHeaders(res: Response, rate: RateLimitState) {
  if (!rate) return res;
  res.headers.set("X-RateLimit-Limit", String(rate.limit));
  res.headers.set("X-RateLimit-Remaining", String(rate.remaining));
  res.headers.set("X-RateLimit-Reset", String(Math.floor(rate.resetAt.getTime() / 1000)));
  return res;
}
