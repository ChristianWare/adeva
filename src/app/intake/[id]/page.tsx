import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import FreshForm from "@/components/shared/FreshForm/FreshForm";
import IntakeLinkForm from "@/components/Intake/IntakeLinkForm";
import LoadingLotus from "@/components/shared/LoadingLotus/LoadingLotus";
import { loadFormPage } from "@/lib/forms";
import { formAskReason, formKeyOk } from "@/lib/intake";

export const metadata: Metadata = {
  title: "Your Intake Form | Adeva4Wellness",
  robots: { index: false, follow: false },
};

/** Opened from a link in an email: it waits for its data. */
export const instant = false;

/** One made-up id, so the page has a shape to build ahead of time. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ k?: string; b?: string }>;
};

/** Only opens with the key from the link Dionna's site emailed. */
async function Load({
  id,
  searchParams,
}: {
  id: string;
  searchParams: Props["searchParams"];
}) {
  await connection();
  const { k, b } = await searchParams;
  if (!formKeyOk(id, k)) notFound();
  const page = await loadFormPage(id, b ?? null);
  if (!page) notFound();
  return (
    <FreshForm>
      <IntakeLinkForm
        clientId={id}
        k={k!}
        bookingId={b ?? null}
        page={page}
        reason={formAskReason(page.state)}
      />
    </FreshForm>
  );
}

export default async function IntakePage({ params, searchParams }: Props) {
  const { id } = await params;
  return (
    <Suspense fallback={<LoadingLotus />}>
      <Load id={id} searchParams={searchParams} />
    </Suspense>
  );
}
