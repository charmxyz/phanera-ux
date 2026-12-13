import { Suspense } from "react";
import Link from "next/link";
import { getOptionalUser } from "@/lib/auth/session";
import { getAllPosts } from "@/lib/blog";
import { blogArtName } from "@/lib/art";
import { PAPERS } from "@/lib/research";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MainNav } from "./main-nav";
import { PRODUCT_MENU, RESOURCES_MENU, SOLUTIONS_MENU, type NavMenu } from "./nav-data";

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

/** Blog: the two newest posts as cards, the next three as links. */
function blogMenu(): NavMenu {
  const posts = getAllPosts();
  return {
    label: "Blog",
    columns: [
      {
        title: "Blog",
        size: "lg",
        span: 3,
        items: [{ href: "/blog", label: "All posts", blurb: "Guides on user research, personas and usability testing" }],
      },
      { title: "More reading", size: "sm", span: 3, items: posts.slice(2, 5).map((p) => ({ href: `/blog/${p.slug}`, label: p.title, icon: "book" })) },
    ],
    features: posts.slice(0, 2).map((p) => ({ href: `/blog/${p.slug}`, art: blogArtName(p.slug), eyebrow: "Latest", title: p.title })),
  };
}

/** Research: the newest paper as a card, with its PDF and code. */
function researchMenu(): NavMenu {
  const paper = PAPERS[0];
  return {
    label: "Research",
    columns: [
      {
        title: "Research",
        size: "lg",
        span: 3,
        items: [{ href: "/research", label: "All research", blurb: "Studies on AI agents and usability testing, with open code and data" }],
      },
      {
        title: "Latest paper",
        size: "sm",
        span: 3,
        items: [
          { href: `/research/${paper.slug}`, label: "Read the paper", icon: "file" },
          { href: paper.pdf, label: "Download PDF", icon: "file", external: true },
          { href: paper.code, label: "Code and data", icon: "github", external: true },
        ],
      },
    ],
    features: [{ href: `/research/${paper.slug}`, art: paper.art, eyebrow: "New paper", title: paper.title }],
  };
}

export function SiteHeader() {
  return (
    <MainNav
      menus={[PRODUCT_MENU, SOLUTIONS_MENU, RESOURCES_MENU, blogMenu(), researchMenu()]}
      actions={
        <Suspense fallback={<GuestLinks />}>
          <AuthLinks />
        </Suspense>
      }
    />
  );
}
