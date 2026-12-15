// Link preview for this page (see src/lib/og/ogImage.tsx).
import { ogImage } from "@/lib/og/ogImage";

export const alt = "How It Works | Adeva4Wellness";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    background: "/images/d18.jpg",
    title: "How It Works",
  });
}
