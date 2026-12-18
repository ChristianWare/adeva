// Cuts the link-preview backgrounds (src/lib/og/backgrounds) from the
// site's photos: 1200 × 630, at the height that keeps the subject in
// frame. Run it again after changing the list:
//
//   node scripts/og-backgrounds.mjs
//
// "y" is where the middle of the cut sits, from the top of the photo
// (0 to 1). Most photos are tall, so only about a third of the height
// fits; the y below keeps faces and hands in it.

import sharp from "sharp";
import path from "node:path";
import { mkdir } from "node:fs/promises";

const W = 1200;
const H = 630;
const OUT = "src/lib/og/backgrounds";

const PHOTOS = [
  // Pages
  { src: "d16.jpg", y: 0.45 }, // Home
  { src: "other4.png", y: 0.5 }, // About
  { src: "d3.jpg", y: 0.5 }, // Services
  { src: "d18.jpg", y: 0.5 }, // How it works
  { src: "d6.jpg", y: 0.4 }, // Contact
  { src: "d2.jpg", y: 0.45 }, // Book
  { src: "oils.jpg", y: 0.5 }, // Favorites
  { src: "stones.jpg", y: 0.5 }, // Policies and privacy
  // Service pages (the photo each one shows)
  { src: "d14.jpg", y: 0.7 },
  { src: "biomagnetic-session.jpg", y: 0.48 },
  { src: "breath.jpg", y: 0.33 },
  { src: "fascia-table.jpg", y: 0.45 },
  { src: "other2.jpg", y: 0.55 },
  { src: "kids-magnets.jpg", y: 0.65 },
  { src: "biomagnetic.jpg", y: 0.45 },
  { src: "sage.jpg", y: 0.5 },
  // Event photos Dionna can pick (lib/eventPhotos.ts)
  { src: "events/balencia-studio.jpg", y: 0.6 },
  { src: "d13.jpg", y: 0.55 },
  { src: "d5.jpg", y: 0.45 },
  { src: "d17.jpg", y: 0.5 },
  { src: "d10.jpg", y: 0.55 },
  { src: "oilsii.jpg", y: 0.6 },
  { src: "events/balencia-dionna.jpg", y: 0.5 },
  { src: "events/balencia-hall.jpg", y: 0.55 },
  { src: "events/balencia-lounge.jpg", y: 0.6 },
];

await mkdir(OUT, { recursive: true });

for (const { src, y } of PHOTOS) {
  const file = path.join("public/images", src);
  // Turned upright first: phone photos can be stored on their side.
  const meta = await sharp(file).rotate().toBuffer({ resolveWithObject: true });
  const w = meta.info.width;
  const h = meta.info.height;

  // The widest 1200 × 630 window that fits, centred on y.
  let cw = w;
  let ch = Math.round((w * H) / W);
  if (ch > h) {
    ch = h;
    cw = Math.round((h * W) / H);
  }
  const left = Math.round((w - cw) / 2);
  const top = Math.min(h - ch, Math.max(0, Math.round(h * y - ch / 2)));

  const name = path.basename(src).replace(/\.[a-z]+$/i, ".jpg");
  await sharp(meta.data)
    .extract({ left, top, width: cw, height: ch })
    .resize(W, H)
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(path.join(OUT, name));
  console.log(name);
}
