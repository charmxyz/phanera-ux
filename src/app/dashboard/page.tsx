import Link from "next/link";
import type { Metadata } from "next";
import { PlusIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Board } from "@/components/board/board";
import { AutoRefresh } from "@/components/dashboard/auto-refresh";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { ACTIVE_TEST } from "@/components/sessions/status";
import { requireSession } from "@/lib/dashboard/queries";
import { loadBoardFor } from "@/lib/services/board";

export const metadata: Metadata = { title: "Dashboard" };

/** The dashboard is the board: every finding as a card. */
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { website } = await searchParams;
  const { supabase, user } = await requireSession();
  const [data, { data: websites }, { data: active }, { data: finished }] = await Promise.all([
    loadBoardFor(user.id),
    supabase.from("websites").select("id, domain").order("updated_at", { ascending: false }),
    supabase.from("tests").select("id").in("status", ACTIVE_TEST).order("created_at", { ascending: false }).limit(1),
    supabase.from("tests").select("id").in("status", ["complete", "partial"]).limit(1),
  ]);
  const sites = websites ?? [];
  const activeTestId = active?.[0]?.id ?? null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <AutoRefresh active={activeTestId !== null} intervalMs={10_000} />
      <PageHeader
        title="Your dashboard"
        description="Every finding as a card. Decide who fixes it and by when, then close it."
        actions={<Link href="/dashboard/new" className={buttonVariants({ size: "lg" })}><PlusIcon /> New test</Link>}
      />
      {data ? (
        <Board
          data={data} websites={sites} me={user.email?.split("@")[0] ?? "Me"}
          initialWebsite={sites.find((w) => w.id === website)?.id ?? null}
          tests={{ hasResults: Boolean(finished?.length), activeTestId, website: sites[0] ?? null }}
        />
      ) : (
        <EmptyState title="Your board is almost ready" description="We're still setting it up. Your findings are safe in your test reports." />
      )}
    </div>
  );
}
