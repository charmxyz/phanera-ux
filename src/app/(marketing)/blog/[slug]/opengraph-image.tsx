import { notFound } from "next/navigation";
import { getPost, getPostSlugs } from "@/lib/blog";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Phanera blog";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return ogImage({ title: post.title, label: "Blog" });
}
