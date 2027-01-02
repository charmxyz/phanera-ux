import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { toTickets } from "@/components/report/tickets";
import type { Ticket } from "@/components/report/finding-details";
import type { SessionEventRow } from "@/types/database";

/** Request-scoped, RLS-enforced data access for dashboard pages. */
export async function requireSession() {
  await connection(); // dashboard data is always request-time
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

export async function getTestBundle(testId: string) {
  const { supabase } = await requireSession();
  // RLS returns nothing for other users' tests → 404 (PRD Test J).
  const { data: test } = await supabase.from("tests").select("*").eq("id", testId).maybeSingle();
  if (!test) notFound();
  const [{ data: website }, { data: personas }, { data: sessions }, { data: findings }] = await Promise.all([
    supabase.from("websites").select("*").eq("id", test.website_id).single(),
    supabase.from("personas").select("*").eq("test_id", testId).order("created_at"),
    supabase.from("sessions").select("*").eq("test_id", testId).order("created_at"),
    supabase.from("findings").select("*").eq("test_id", testId),
  ]);
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  return {
    test,
    website: website!,
    personas: personas ?? [],
    sessions: sessions ?? [],
    findings: (findings ?? []).sort((a, b) => order[a.severity] - order[b.severity]),
  };
}

export async function signedScreenshotUrls(paths: string[]) {
  if (paths.length === 0) return {} as Record<string, string>;
  const { supabase } = await requireSession();
  const { data } = await supabase.storage.from("evidence").createSignedUrls(paths, 60 * 60);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

/** One finding as the report shows it, with its evidence screenshot. Null if it isn't the user's. */
export async function getFindingTicket(findingId: string) {
  const { supabase } = await requireSession();
  const { data: finding } = await supabase.from("findings").select("*").eq("id", findingId).maybeSingle();
  if (!finding) return null;
  const [{ data: personas }, { data: sessions }] = await Promise.all([
    supabase.from("personas").select("id, name, role").eq("test_id", finding.test_id),
    supabase.from("sessions").select("id, persona_id").eq("test_id", finding.test_id).order("created_at"),
  ]);
  const { data: events } = sessions?.length
    ? await supabase.from("session_events").select("*").in("session_id", sessions.map((s) => s.id)).order("step")
    : { data: [] as SessionEventRow[] };
  const steps = new Set(((finding.evidence as Ticket["evidence"] | null) ?? []).map((e) => e.step));
  const urls = await signedScreenshotUrls((events ?? []).filter((e) => steps.has(e.step)).map((e) => e.screenshot_path).filter((p): p is string => Boolean(p)));
  const eventsBySession = new Map<string, SessionEventRow[]>();
  for (const e of events ?? []) eventsBySession.set(e.session_id, [...(eventsBySession.get(e.session_id) ?? []), e]);
  const personaById = new Map((personas ?? []).map((p) => [p.id, p]));
  const [ticket] = toTickets([finding], sessions ?? [], personaById, eventsBySession, urls);
  return { ticket, personas: (personas ?? []).map((p) => ({ name: p.name, role: p.role })) };
}

export { formatDate, formatDuration } from "./format";
