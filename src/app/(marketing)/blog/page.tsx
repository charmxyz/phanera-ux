import type { Metadata } from "next";
import { Accent, CenterHero, SiteCTA } from "@/components/landing/site/site-sections";
import Link from "next/link";
import { getAllPosts } from "@/lib/blog";
import { blogArt } from "@/lib/art";
import { ArtTile } from "@/components/landing/art-tile";
import { formatPostDate } from "./format";

export const metadata: Metadata = {
  title: "Blog: user research, personas and usability testing",
  description:
    "Practical guides on user research, user personas, AI personas, synthetic users and usability testing, from the team behind Phanera.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <>
      <CenterHero eyebrow="Blog" title={<>User research, <Accent>without the guesswork.</Accent></>}>Practical guides on personas, usability testing and simulating real users.</CenterHero>
    <div className="container-marketing pt-6 pb-36 sm:pb-44">
      <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, i) => (
          <li key={post.slug}>
            <Link
              href={`/blog/${post.slug}`}
              className="group flex h-full flex-col rounded-[32px] bg-brand-mist p-3 transition-transform duration-500 hover:-translate-y-1.5"
            >
              <ArtTile src={blogArt(post.slug)} tone={i} className="aspect-[16/9]" />
              <div className="flex flex-1 flex-col p-3 pt-5">
              <span className="text-sm text-muted-foreground">
                {formatPostDate(post.date)} · {post.readingTime} min read
              </span>
              <h2 className="mt-3 text-xl leading-snug tracking-[-0.015em] text-balance">{post.title}</h2>
              <p className="mt-2 text-sm text-pretty text-muted-foreground">{post.description}</p>
              <span className="mt-auto pt-4 text-sm font-medium">Read article →</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
      <SiteCTA />
    </>
  );
}
