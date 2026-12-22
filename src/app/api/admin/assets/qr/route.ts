import { connection } from "next/server";
import QRCode from "qrcode";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { siteUrl } from "@/lib/siteUrl";

/** A QR code to the booking page (Brand assets), pine green on white:
 *  ?format=png (1200px, to download) or svg (shown on the page). Signed-in
 *  admins only. On the live site it points at the live booking page. */
export async function GET(request: Request) {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");

  const format =
    new URL(request.url).searchParams.get("format") === "svg" ? "svg" : "png";
  const target = new URL("/book", siteUrl()).toString();
  const options = {
    margin: 2,
    errorCorrectionLevel: "M" as const,
    color: { dark: "#24442f", light: "#ffffff" },
  };

  try {
    if (format === "svg") {
      const svg = await QRCode.toString(target, { ...options, type: "svg" });
      return new Response(svg, {
        headers: {
          "Content-Type": "image/svg+xml",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }
    const png = await QRCode.toBuffer(target, { ...options, width: 1200 });
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition":
          'attachment; filename="adeva4wellness-booking-qr.png"',
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return fail(500, "The QR code couldn't be made. Try again.");
  }
}
