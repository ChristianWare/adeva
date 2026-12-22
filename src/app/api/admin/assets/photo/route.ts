import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";
import sharp from "sharp";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { PHOTO_FILES, PHOTO_SIZES, type PhotoSize } from "@/lib/admin/assets";

/** A site photo cropped to a social size, as a download (Brand assets).
 *  ?file= one of the photos in lib/admin/assets.ts, ?size= post or story.
 *  The crop follows the most interesting part of the photo (a face, as a
 *  rule), not just the middle. Signed-in admins only. The photos ship
 *  with this function (next.config.ts). */
export async function GET(request: Request) {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");

  const url = new URL(request.url);
  const file = url.searchParams.get("file") ?? "";
  const size = url.searchParams.get("size") as PhotoSize | null;
  if (!PHOTO_FILES.has(file) || !size || !(size in PHOTO_SIZES))
    return fail(404, "That photo isn't here.");

  try {
    const { width, height } = PHOTO_SIZES[size];
    const original = await readFile(
      path.join(process.cwd(), "public", "images", file),
    );
    const out = await sharp(original)
      .rotate()
      .resize(width, height, {
        fit: "cover",
        position: sharp.strategy.attention,
      })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();

    const name = `adeva4wellness-${file.replace(/^.*\//, "").replace(/\.\w+$/, "")}-${size}.jpg`;
    return new Response(new Uint8Array(out), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": `attachment; filename="${name}"`,
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch {
    return fail(500, "That photo couldn't be made. Try again.");
  }
}
