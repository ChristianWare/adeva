// src/lib/og/ogImage.tsx
//
// The link-preview pictures (Open Graph / X) for the site, 1200 × 630:
// a page's photo with a soft dark overlay, the Adeva4Wellness logo in
// white top left and the page's title in white bottom right.
//
// Each page's opengraph-image.tsx calls ogImage(). The photos are ready-cut
// copies in ./backgrounds (made by scripts/og-backgrounds.mjs), read with
// new URL(..., import.meta.url) so the build ships exactly these files and
// nothing else from /public.

import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import Logo from "@/components/shared/Logo/Logo";

export const OG_SIZE = { width: 1200, height: 630 };

// ─── Backgrounds ────────────────────────────────────────────────────────────
// Keyed by the photo the page itself shows, so a page can pass its own
// image path ("/images/d14.jpg"). Each new URL(...) has to be written out
// in full for the build to find the file.
const BACKGROUNDS: Record<string, () => URL> = {
  "/images/d16.jpg": () => new URL("./backgrounds/d16.jpg", import.meta.url),
  "/images/other4.png": () => new URL("./backgrounds/other4.jpg", import.meta.url),
  "/images/d3.jpg": () => new URL("./backgrounds/d3.jpg", import.meta.url),
  "/images/d18.jpg": () => new URL("./backgrounds/d18.jpg", import.meta.url),
  "/images/d6.jpg": () => new URL("./backgrounds/d6.jpg", import.meta.url),
  "/images/d2.jpg": () => new URL("./backgrounds/d2.jpg", import.meta.url),
  "/images/oils.jpg": () => new URL("./backgrounds/oils.jpg", import.meta.url),
  "/images/stones.jpg": () => new URL("./backgrounds/stones.jpg", import.meta.url),
  "/images/d14.jpg": () => new URL("./backgrounds/d14.jpg", import.meta.url),
  "/images/biomagnetic-session.jpg": () =>
    new URL("./backgrounds/biomagnetic-session.jpg", import.meta.url),
  "/images/breath.jpg": () => new URL("./backgrounds/breath.jpg", import.meta.url),
  "/images/fascia-table.jpg": () =>
    new URL("./backgrounds/fascia-table.jpg", import.meta.url),
  "/images/other2.jpg": () => new URL("./backgrounds/other2.jpg", import.meta.url),
  "/images/kids-magnets.jpg": () =>
    new URL("./backgrounds/kids-magnets.jpg", import.meta.url),
  "/images/biomagnetic.jpg": () =>
    new URL("./backgrounds/biomagnetic.jpg", import.meta.url),
  "/images/sage.jpg": () => new URL("./backgrounds/sage.jpg", import.meta.url),
  "/images/events/balencia-studio.jpg": () =>
    new URL("./backgrounds/balencia-studio.jpg", import.meta.url),
  "/images/d13.jpg": () => new URL("./backgrounds/d13.jpg", import.meta.url),
  "/images/d5.jpg": () => new URL("./backgrounds/d5.jpg", import.meta.url),
  "/images/d17.jpg": () => new URL("./backgrounds/d17.jpg", import.meta.url),
  "/images/d10.jpg": () => new URL("./backgrounds/d10.jpg", import.meta.url),
  "/images/oilsii.jpg": () => new URL("./backgrounds/oilsii.jpg", import.meta.url),
  "/images/events/balencia-dionna.jpg": () =>
    new URL("./backgrounds/balencia-dionna.jpg", import.meta.url),
  "/images/events/balencia-hall.jpg": () =>
    new URL("./backgrounds/balencia-hall.jpg", import.meta.url),
  "/images/events/balencia-lounge.jpg": () =>
    new URL("./backgrounds/balencia-lounge.jpg", import.meta.url),
};

/** The home page's hero photo: used when a page's own isn't in the list. */
export const DEFAULT_OG_BACKGROUND = "/images/d16.jpg";

/** A site photo ("/images/d14.jpg") or a 1200 × 630 JPEG data URL. */
export type OgBackground = string | null | undefined;

const dataUrl = (jpeg: Buffer) =>
  `data:image/jpeg;base64,${jpeg.toString("base64")}`;

async function backgroundSrc(bg: OgBackground): Promise<string> {
  if (bg?.startsWith("data:")) return bg;
  const file = BACKGROUNDS[bg ?? ""] ?? BACKGROUNDS[DEFAULT_OG_BACKGROUND];
  return dataUrl(await readFile(file()));
}

// ─── Font (Hedvig Letters Serif, the site's headings; OFL) ──────────────────
// A fixed copy of the site's font, cut at its 24pt size: the picture
// renderer can't read variable fonts.
let fontPromise: Promise<Buffer> | null = null;
const loadFont = () =>
  (fontPromise ??= readFile(
    new URL("./fonts/HedvigLettersSerif.ttf", import.meta.url),
  ));

/** Longer titles get smaller type so they stay on two or three lines. */
function titleSize(title: string) {
  if (title.length <= 18) return 80;
  if (title.length <= 30) return 70;
  if (title.length <= 44) return 60;
  return 52;
}

const fill = {
  position: "absolute" as const,
  top: 0,
  left: 0,
  width: OG_SIZE.width,
  height: OG_SIZE.height,
};

// ─── The picture ────────────────────────────────────────────────────────────
export async function ogImage({
  background,
  title,
}: {
  background?: OgBackground;
  title: string;
}) {
  const [font, bg] = await Promise.all([loadFont(), backgroundSrc(background)]);

  return new ImageResponse(
    (
      <div
        style={{
          ...fill,
          position: "relative",
          display: "flex",
          fontFamily: "Hedvig Letters Serif",
          color: "#ffffff",
          backgroundColor: "#24442f",
        }}
      >
        {/* A plain <img> is what the picture renderer reads. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bg}
          alt=''
          width={OG_SIZE.width}
          height={OG_SIZE.height}
          style={{ ...fill, objectFit: "cover" }}
        />
        {/* A slight dark overlay, a little darker in the two corners that
            carry the logo and the title. */}
        <div
          style={{
            ...fill,
            backgroundImage:
              "linear-gradient(135deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.25) 40%, rgba(0,0,0,0.28) 55%, rgba(0,0,0,0.72) 100%)",
          }}
        />
        <div style={{ position: "absolute", top: 56, left: 64, display: "flex" }}>
          <Logo height={40} width={410} fill='#ffffff' />
        </div>
        <div
          style={{
            position: "absolute",
            right: 64,
            bottom: 56,
            width: 880,
            display: "flex",
            justifyContent: "flex-end",
            textAlign: "right",
            fontSize: titleSize(title),
            lineHeight: 1.08,
            letterSpacing: -1,
          }}
        >
          {title}
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        {
          name: "Hedvig Letters Serif",
          data: font,
          weight: 400,
          style: "normal",
        },
      ],
    },
  );
}
