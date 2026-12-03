import type { Metadata } from "next";
import { Suspense } from "react";
import BookHero from "@/components/BookPage/BookHero/BookHero";
import BookWizard from "@/components/BookPage/BookWizard/BookWizard";

export const metadata: Metadata = {
  title: "Book a Session | Adeva4Wellness, Central Phoenix",
  description:
    "Book a Biomagnetic, fascia or emotional release session with Dionna. Wednesday to Friday, 11am to 5pm, in Central Phoenix or on Zoom.",
  // A preview for now: keep it out of search until real booking is live.
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<{ session?: string }> };

/** Reads ?session=… so /book?session=bio-first opens with it chosen. */
async function Wizard({ searchParams }: Props) {
  const { session } = await searchParams;
  return <BookWizard initialSession={session} />;
}

export default function BookPage({ searchParams }: Props) {
  return (
    <main>
      <BookHero />
      <Suspense fallback={<BookWizard />}>
        <Wizard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
