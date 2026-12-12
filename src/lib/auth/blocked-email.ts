import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * True for throwaway inboxes, reserved test domains (example.com, *.invalid) and domains
 * blocked by hand: see supabase/migrations/20261212000000_blocked_email_domains.sql.
 * The database enforces the same rule on every new account; this lets the sign-in form say so
 * plainly. Fails open (with a log line) if the check itself errors, so a database hiccup
 * never locks real people out; the trigger still stops new accounts.
 */
export async function isBlockedEmail(email: string): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("is_email_blocked", { p_email: email });
  if (error) {
    console.error("[auth] is_email_blocked failed", error.message);
    return false;
  }
  return data === true;
}
