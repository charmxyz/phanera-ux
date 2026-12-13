import { notFound } from "next/navigation";
import { SCULPTURES, type SculptureName } from "@/components/voxel/sculptures";
import { ArtFrame } from "./art-frame";

/** One sculpture, frozen, on a transparent page: scripts/render-art.mjs screenshots it. */
export default async function ArtPage({ params, searchParams }: PageProps<"/promo/art/[name]">) {
  const { name } = await params;
  const { view } = await searchParams;
  if (!SCULPTURES.includes(name as SculptureName)) notFound();
  return <ArtFrame name={name as SculptureName} view={view === "1" ? 1 : 0} />;
}
