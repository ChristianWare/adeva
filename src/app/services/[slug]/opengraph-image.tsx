// Link preview for each service page (see src/lib/og/ogImage.tsx): the
// photo the page shows, and the service's name.
import { ogImage } from "@/lib/og/ogImage";
import { SERVICE_PAGES, servicePage } from "@/lib/servicePages";

export const alt = "A service at Adeva4Wellness";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Built ahead, like the pages.
export function generateStaticParams() {
  return SERVICE_PAGES.map((s) => ({ slug: s.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const s = servicePage((await params).slug);
  return ogImage({
    background: s?.image,
    title: s?.title ?? "Services",
  });
}
