import "server-only";
import { cacheLife } from "next/cache";
import { isUploadedPhoto } from "@/lib/eventPhotos";

/** An event's cover photo for its link preview.
 *
 *  A photo from the site's own set is passed on as its path; ogImage has a
 *  ready-cut copy of each. A photo uploaded from the admin is fetched from
 *  Cloudinary already cut to 1200 × 630 (g_auto keeps the subject in
 *  frame) and passed on as a data URL. Anything else, or a failed fetch,
 *  falls back to the events page's photo. */

const EVENTS_PHOTO = "/images/events/balencia-studio.jpg";

export async function eventCover(src: string | undefined): Promise<string> {
  if (!src) return EVENTS_PHOTO;
  if (!isUploadedPhoto(src, process.env.CLOUDINARY_CLOUD_NAME?.trim())) {
    return src;
  }
  return (await uploadedCover(src)) ?? EVENTS_PHOTO;
}

async function uploadedCover(src: string): Promise<string | null> {
  "use cache";
  cacheLife("days");
  try {
    const url = src.replace(
      "/image/upload/",
      "/image/upload/c_fill,g_auto,w_1200,h_630,q_80,f_jpg/",
    );
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const jpeg = Buffer.from(await res.arrayBuffer());
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}
