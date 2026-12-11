/**
 * Per-key request limits for /api/v1 (client-safe: Settings shows the same choices).
 * Keys start low so a leaked or runaway key can't do much; owners raise the limit per key.
 * The Jira app needs about 15 a minute for each person watching a test.
 */
export const RATE_LIMIT_CHOICES = [30, 60, 120, 300] as const;
export type RateLimitChoice = (typeof RATE_LIMIT_CHOICES)[number];
export const DEFAULT_RATE_LIMIT: RateLimitChoice = 30;
