/** The site's own address, for the full links in link previews.
 *
 *  1. NEXT_PUBLIC_SITE_URL, if it's set in Vercel.
 *  2. On Vercel's live site: the project's production domain. Vercel picks
 *     the custom domain once one is connected (adeva4wellness.com), and
 *     the .vercel.app address until then.
 *  3. On a Vercel preview: that preview's own address.
 *  4. Otherwise (npm run dev / start on this computer): localhost. */
export function siteUrl(): URL {
  const set = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (set) return new URL(set);

  const host =
    process.env.VERCEL_ENV === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_URL;
  if (host) return new URL(`https://${host}`);

  return new URL(`http://localhost:${process.env.PORT ?? 3000}`);
}
