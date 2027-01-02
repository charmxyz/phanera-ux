import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

/** Share images (Open Graph / X cards): a pixel scene with the page title on a panel. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

const dataUri = async (type: string, ...file: string[]) =>
  `data:${type};base64,${(await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), ...file))).toString("base64")}`;

/** `scene` is a file in assets/og, made by scripts/og-backgrounds.mjs. */
export async function ogImage({ title, label, scene = "default" }: { title: string; label?: string; scene?: string }) {
  const [art, ant] = await Promise.all([
    dataUri("image/png", "assets", "og", `${scene}.png`),
    dataUri("image/svg+xml", "public", "brand", "phanera-ant-white.svg"),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", padding: 48 }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={art} width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", width: 860, padding: "40px 48px 44px", borderRadius: 36, background: "#0a0050", color: "#ffffff" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 30 }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={ant} width={44} height={44} style={{ marginRight: 14 }} />
            Phanera
            {label && <span style={{ marginLeft: 20, color: "#80aeff" }}>{label}</span>}
          </div>
          <div style={{ marginTop: 30, fontSize: title.length > 60 ? 52 : 64, lineHeight: 1.1, letterSpacing: "-0.03em" }}>{title}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
