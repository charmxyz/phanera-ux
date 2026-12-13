import { Suspense } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/session";
import { getAllPosts } from "@/lib/blog";
import { artSrc, blogArt } from "@/lib/art";
import { PAPERS } from "@/lib/research";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MainNav, type CardSection } from "./main-nav";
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
  const sections: CardSection[] = [
    { label: "Blog", blurb: "Guides on user research, personas and usability testing", href: "/blog", more: "Read more", cards: posts },
    {
      label: "Research",
      blurb: "Studies on AI agents and usability testing, with open code and data",
      href: "/research",
      more: "See all research",
      cards: PAPERS.slice(0, 2).map((p) => ({ href: `/research/${p.slug}`, title: p.title, image: artSrc(p.art) })),
    },
  ];
  return (
    <MainNav
      menus={[PRODUCT_MENU, SOLUTIONS_MENU, RESOURCES_MENU]}
      sections={sections}
      actions={
        <Suspense fallback={<GuestLinks />}>
          <AuthLinks />
        </Suspense>
      }
    />
  );
}
