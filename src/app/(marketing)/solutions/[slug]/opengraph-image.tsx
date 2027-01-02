import { notFound } from "next/navigation";
import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { getSolution, SOLUTIONS } from "@/lib/solutions";

export const alt = "Phanera solutions";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export function generateStaticParams() {
  return SOLUTIONS.map((s) => ({ slug: s.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const s = getSolution((await params).slug);
  if (!s) notFound();
  return ogImage({ title: s.hero.title, label: s.nav.label, scene: s.slug });
}
