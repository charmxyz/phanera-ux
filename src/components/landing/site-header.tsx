import { Suspense } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/session";
import { MainNav } from "./main-nav";
import { NAV_LINKS, PLATFORM_MENU, SOLUTIONS_MENU } from "./nav-data";

const GuestLinks = () => <Link href="/login" className="btn-glow btn-sm">Start for free</Link>;

async function AuthLinks() {
  const user = await getOptionalUser();
  if (!user) return <GuestLinks />;
  return <Link href="/dashboard" className="btn-glow btn-sm">Dashboard</Link>;
}

export function SiteHeader() {
  return (
    <>
    <p className="bg-brand-ink px-4 py-2.5 text-center text-sm text-white">
      Limited time: 50% off the Startup plan. <Link href="/pricing" className="whitespace-nowrap underline underline-offset-4">See pricing</Link>
    </p>
    <MainNav
      menus={[PLATFORM_MENU, SOLUTIONS_MENU]}
      links={NAV_LINKS}
      actions={
        <Suspense fallback={<GuestLinks />}>
          <AuthLinks />
        </Suspense>
      }
    />
    </>
  );
}
