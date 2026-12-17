import type { Metadata } from "next";
import NotFound from "@/components/NotFoundPage/NotFound/NotFound";

export const metadata: Metadata = {
  title: "Page not found | Adeva4Wellness",
  robots: { index: false, follow: true },
};

export default function NotFoundPage() {
  return (
    <main>
      <NotFound />
    </main>
  );
}
