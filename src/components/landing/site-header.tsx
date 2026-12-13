import { Suspense } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/session";
import { getAllPosts } from "@/lib/blog";
import { blogArt } from "@/lib/art";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MainNav } from "./main-nav";
import { PRODUCT_MENU, RESOURCES_MENU, SOLUTIONS_MENU } from "./nav-data";

function GuestLinks() {
  return (
    <>
      <Link href="/login" className={buttonVariants({ variant: "ghost", className: "text-muted-foreground hover:text-foreground" })}>
        Log in
      </Link>
      <Link href="/#start" className={cn(buttonVariants(), "ml-2")}>Get Started</Link>
    </>
  );
}

async function AuthLinks() {
  const user = await getOptionalUser();
  if (!user) return <GuestLinks />;
  return <Link href="/dashboard" className={cn(buttonVariants(), "ml-2")}>Dashboard</Link>;
}

export function SiteHeader() {
  // The two newest posts, for the Blog menu.
  const posts = getAllPosts()
    .slice(0, 2)
    .map((p) => ({ href: `/blog/${p.slug}`, title: p.title, image: blogArt(p.slug) }));
  return (
    <MainNav
      menus={[PRODUCT_MENU, SOLUTIONS_MENU, RESOURCES_MENU]}
      posts={posts}
      actions={
        <Suspense fallback={<GuestLinks />}>
          <AuthLinks />
        </Suspense>
      }
    />
  );
}
