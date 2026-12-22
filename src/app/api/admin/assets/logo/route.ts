import { connection } from "next/server";
import sharp from "sharp";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import {
  LOGO_COLORS,
  LOGO_KINDS,
  logoSvg,
  type LogoColor,
  type LogoKind,
} from "@/lib/admin/assets";

/** The logo as a download (Brand assets): ?kind= full, stacked or lotus,
 *  ?color= one of LOGO_COLORS (lib/admin/assets.ts), ?format= png (large,
 *  clear background) or svg. Signed-in admins only. */
export async function GET(request: Request) {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");

  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") as LogoKind | null;
  const color = url.searchParams.get("color") as LogoColor | null;
  const format = url.searchParams.get("format") === "svg" ? "svg" : "png";
  if (!kind || !(kind in LOGO_KINDS) || !color || !(color in LOGO_COLORS))
    return fail(404, "That logo isn't here.");

  const svg = logoSvg(kind, color);
  const name = `adeva4wellness-logo-${kind}-${color}.${format}`;
  const headers = {
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "private, max-age=86400",
  };

  if (format === "svg")
    return new Response(svg, {
      headers: { ...headers, "Content-Type": "image/svg+xml" },
    });

  try {
    const png = await sharp(Buffer.from(svg), { density: 600 })
      .resize({
        width: kind === "full" ? 3000 : kind === "stacked" ? 2400 : 1600,
      })
      .png()
      .toBuffer();
    return new Response(new Uint8Array(png), {
      headers: { ...headers, "Content-Type": "image/png" },
    });
  } catch {
    return fail(500, "That logo couldn't be made. Try again.");
  }
}
