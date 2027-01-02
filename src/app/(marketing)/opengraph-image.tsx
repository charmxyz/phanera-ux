import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";

export const alt = "Phanera: see your product through your users' eyes";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** Used by every marketing page without its own share image. */
export default function Image() {
  return ogImage({ title: "See your product through your users’ eyes.", label: "AI usability testing" });
}
