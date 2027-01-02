import { notFound } from "next/navigation";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { getPaper, PAPERS } from "@/lib/research";

export const alt = "Phanera research";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export function generateStaticParams() {
  return PAPERS.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const paper = getPaper((await params).slug);
  if (!paper) notFound();
  return ogImage({ title: paper.title, label: "Research", scene: "ux-research" });
}
