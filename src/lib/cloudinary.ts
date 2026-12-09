import "server-only";
import { createHash } from "node:crypto";

/** Photo uploads to Cloudinary. The browser sends the file straight to
 *  Cloudinary with a signature from the server, so the API secret never
 *  leaves the server and large photos don't pass through the site.
 *
 *  Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and
 *  CLOUDINARY_API_SECRET. */

export const UPLOAD_FOLDER = "adeva/events";

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";
  return {
    cloudName,
    apiKey,
    apiSecret,
    ready: Boolean(cloudName && apiKey && apiSecret),
  };
}

/** Cloudinary's signature: the parameters sorted by name, joined as
 *  key=value with &, the secret added, then SHA-1. */
export function sign(params: Record<string, string | number>, secret: string) {
  const text = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(text + secret).digest("hex");
}

/** What the browser needs for one upload. Good for about an hour. */
export function uploadTicket() {
  const c = cloudinaryConfig();
  if (!c.ready) return null;
  const params = {
    folder: UPLOAD_FOLDER,
    timestamp: Math.floor(Date.now() / 1000),
    allowed_formats: "jpg,jpeg,png,webp,heic,heif",
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${c.cloudName}/image/upload`,
    apiKey: c.apiKey,
    ...params,
    signature: sign(params, c.apiSecret),
  };
}
