import type { Metadata } from "next";
import { Suspense } from "react";
import BookHero from "@/components/BookPage/BookHero/BookHero";
import BookWizard from "@/components/BookPage/BookWizard/BookWizard";
import FreshForm from "@/components/shared/FreshForm/FreshForm";
import { hoursText } from "@/lib/hours";
import { getSite } from "@/lib/siteSettings";

export async function generateMetadata(): Promise<Metadata> {
  const { hours } = await getSite();
  return {
    title: "Book a Session | Adeva4Wellness, Central Phoenix",
    description: `Book a Biomagnetic, fascia or emotional release session with Dionna. ${hoursText(hours)}, in Central Phoenix or on Zoom.`,
  };
}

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
      <FreshForm>
        <Suspense fallback={<BookWizard />}>
          <Wizard searchParams={searchParams} />
        </Suspense>
      </FreshForm>
    </main>
  );
}
