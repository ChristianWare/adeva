/** Brand assets (admin > Brand assets): the site's photos, logo, colors
 *  and fonts, for Dionna's social posts and flyers. Safe to import
 *  anywhere. The photos she uploads to events come from the events
 *  themselves (see eventPhotoUrl). The small service icons aren't here. */

import { LOTUS_PATH, WORDMARK_PATH } from "@/lib/logoPaths";

export type Photo = { file: string; label: string };
export type PhotoGroup = { name: string; note?: string; photos: Photo[] };

const dionna = Array.from({ length: 19 }, (_, i) => ({
  file: `d${i + 1}.jpg`,
  label: `Dionna ${i + 1}`,
}));

export const PHOTO_GROUPS: PhotoGroup[] = [
  {
    name: "Dionna",
    note: "The photo shoot at the studio.",
    photos: dionna,
  },
  {
    name: "Sessions",
    photos: [
      { file: "biomagnetic.jpg", label: "Biomagnetic" },
      { file: "biomagnetic-session.jpg", label: "Biomagnetic session" },
      { file: "magnets.png", label: "Magnets on a client" },
      { file: "fascia-standing.jpg", label: "Fascia, standing" },
      { file: "fascia-table.jpg", label: "Fascia, on the table" },
      { file: "breath.jpg", label: "Breath" },
      { file: "other1.jpg", label: "Back of the neck" },
      { file: "other2.jpg", label: "Hands-on session" },
      { file: "other3.jpg", label: "Client and practitioner" },
      { file: "lady.jpg", label: "Smiling woman" },
    ],
  },
  {
    name: "Babies & children",
    photos: [
      { file: "babies.jpg", label: "Baby" },
      { file: "kids-forehead.jpg", label: "Child, forehead" },
      { file: "kids-magnets.jpg", label: "Child with magnets" },
      { file: "kids-stretch.jpg", label: "Child, stretch" },
    ],
  },
  {
    name: "Balencia Wellness Studio",
    photos: [
      { file: "events/balencia-dionna.jpg", label: "Dionna at Balencia" },
      { file: "events/balencia-studio.jpg", label: "The movement room" },
      { file: "events/balencia-hall.jpg", label: "The hallway" },
      { file: "events/balencia-lobby.jpg", label: "The lobby" },
      { file: "events/balencia-lounge.jpg", label: "The lounge" },
      { file: "events/events-bg.jpg", label: "The room, soft focus" },
    ],
  },
  {
    name: "Oils, herbs & the room",
    photos: [
      { file: "oils.jpg", label: "Oils" },
      { file: "oilsii.jpg", label: "Oils 2" },
      { file: "oils-table.jpg", label: "Oils on the table" },
      { file: "sage.jpg", label: "Sage" },
      { file: "stones.jpg", label: "Stones" },
      { file: "other4.png", label: "The room" },
    ],
  },
];

/** Every photo the page offers, by file name: the only ones the resize
 *  route will open. */
export const PHOTO_FILES = new Set(
  PHOTO_GROUPS.flatMap((g) => g.photos.map((p) => p.file)),
);

/** The ready-made sizes for social posts. */
export const PHOTO_SIZES = {
  post: { width: 1080, height: 1080, label: "Post", note: "1080 × 1080" },
  story: { width: 1080, height: 1920, label: "Story", note: "1080 × 1920" },
} as const;
export type PhotoSize = keyof typeof PHOTO_SIZES;

/** The brand colors, most used first (from globals.css). */
export const COLORS = [
  { name: "Deep brown", hex: "#633b2c", use: "Headings and buttons" },
  { name: "Pine green", hex: "#24442f", use: "The logo, titles" },
  { name: "Warm grey", hex: "#7a685d", use: "Body text" },
  { name: "Ivory", hex: "#fefdf9", use: "Cards and light backgrounds" },
  { name: "Linen", hex: "#eee6dd", use: "Soft backgrounds" },
  { name: "Caramel", hex: "#986a3e", use: "Accents" },
  { name: "Sand", hex: "#c2a58b", use: "Lines and accents" },
  { name: "Toffee", hex: "#ad8966", use: "Accents" },
  { name: "Cream", hex: "#fbf6ed", use: "Page background" },
  { name: "Blush cream", hex: "#f8f0e6", use: "Light panels" },
  { name: "Oat", hex: "#f3eade", use: "Light panels" },
  { name: "Ink", hex: "#0f0f11", use: "Dark text" },
] as const;

export const rgbOf = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

/** The fonts, with the files in public/fonts. */
export const FONTS = [
  {
    name: "Hedvig Letters Serif",
    use: "Big headings",
    cssVar: "--HedvigLettersSerif",
    files: [{ label: "Regular", path: "/fonts/HedvigLettersSerif.ttf" }],
    license: "Free to use (SIL Open Font License)",
  },
  {
    name: "Inter Tight",
    use: "Buttons, labels and small headings",
    cssVar: "--InterTight600",
    files: [
      { label: "Regular", path: "/fonts/InterTight400.ttf" },
      { label: "SemiBold", path: "/fonts/InterTight600.ttf" },
      { label: "Bold", path: "/fonts/InterTight700.ttf" },
    ],
    license: "Free to use (SIL Open Font License)",
  },
  {
    name: "General Sans",
    use: "Body text",
    cssVar: "--GeneralSans",
    files: [{ label: "Regular", path: "/fonts/GeneralSans.otf" }],
    license: "Free to use (Fontshare's free font license)",
  },
] as const;

/** The logo, as the site draws it (components/shared/Logo). */
export const LOGO_KINDS = {
  full: { label: "Full logo", viewBox: "0 0 1537 150" },
  stacked: { label: "Stacked logo", viewBox: "0 0 1293 520" },
  lotus: { label: "Lotus only", viewBox: "0 0 768 543" },
} as const;
export type LogoKind = keyof typeof LOGO_KINDS;

export const LOGO_COLORS = {
  green: { label: "Pine green", hex: "#24442f" },
  brown: { label: "Deep brown", hex: "#633b2c" },
  caramel: { label: "Caramel", hex: "#986a3e" },
  black: { label: "Ink", hex: "#0f0f11" },
  white: { label: "White", hex: "#ffffff" },
} as const;
export type LogoColor = keyof typeof LOGO_COLORS;

/** The logo as an SVG file, on a clear background. */
export function logoSvg(kind: LogoKind, color: LogoColor): string {
  const fill = LOGO_COLORS[color].hex;
  // Stacked, as on the studio door: the lotus centred over the wordmark.
  // The lotus is 768 x 543 and the wordmark 1293 x 76, so at 0.707 the
  // lotus is 543 wide (centred at x 375), with a 60 gap above the words.
  const body =
    kind === "full"
      ? `<path transform="scale(0.27574)" d="${LOTUS_PATH}"/><path transform="translate(247.8 37.0)" d="${WORDMARK_PATH}"/>`
      : kind === "stacked"
        ? `<path transform="translate(375 0) scale(0.707)" d="${LOTUS_PATH}"/><path transform="translate(0 444)" d="${WORDMARK_PATH}"/>`
        : `<path d="${LOTUS_PATH}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_KINDS[kind].viewBox}" fill="${fill}">${body}</svg>`;
}

/** An event photo she uploaded (Cloudinary) as a download: the original,
 *  or cropped to a post or story by Cloudinary itself (g_auto keeps the
 *  most important part in the frame). */
export function eventPhotoUrl(
  src: string,
  size: PhotoSize | "original",
  name: string,
) {
  const at = src.indexOf("/image/upload/");
  if (at < 0) return src;
  const head = src.slice(0, at + "/image/upload/".length);
  const tail = src.slice(head.length);
  const file = name.replace(/[^a-z0-9_-]+/gi, "-").slice(0, 80);
  const crop =
    size === "original"
      ? ""
      : `c_fill,g_auto,w_${PHOTO_SIZES[size].width},h_${PHOTO_SIZES[size].height},q_90,f_jpg/`;
  return `${head}${crop}fl_attachment:${file}/${tail}`;
}
