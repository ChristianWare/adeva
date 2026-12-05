import type { Metadata } from "next";
import ComingSoon from "@/components/FavoritesPage/ComingSoon/ComingSoon";

/** Kept out of search results until the list is up. */
export const metadata: Metadata = {
  title: "Favorites | Adeva4Wellness",
  description:
    "The products, books and tools Dionna uses and shares with clients. Coming soon.",
  robots: { index: false, follow: true },
};

export default function FavoritesPage() {
  return (
    <main>
      <ComingSoon />
    </main>
  );
}
