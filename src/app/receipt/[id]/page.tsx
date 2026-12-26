import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import ReceiptDoc from "@/components/Documents/ReceiptDoc";
import { loadReceipt } from "@/lib/documents";
import { receiptKeyOk } from "@/lib/receiptKey";
import DocSkeleton from "@/components/Documents/DocSkeleton";

export const metadata: Metadata = {
  title: "Receipt | Adeva4Wellness",
  robots: { index: false, follow: false },
};

/** A document opened from a link, not a page clicked to from the site:
 *  it can wait for its data rather than show a placeholder first. */
export const instant = false;

/** One made-up id, so the page has a shape to build ahead of time. Real
 *  receipts are made when they're opened. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ k?: string; embed?: string }>;
};

/** Only opens with the key from the link in the client's email (or the
 *  admin), so receipts can't be found by guessing. */
async function Load({
  id,
  searchParams,
}: {
  id: string;
  searchParams: Props["searchParams"];
}) {
  await connection();
  const { k, embed } = await searchParams;
  if (!receiptKeyOk(id, k)) notFound();
  const r = await loadReceipt(id);
  if (!r) notFound();
  return (
    <ReceiptDoc
      r={r}
      pdf={`/receipt/${encodeURIComponent(id)}/pdf?k=${encodeURIComponent(k!)}`}
      embed={embed === "1"}
    />
  );
}

export default async function ReceiptPage({ params, searchParams }: Props) {
  const { id } = await params;
  return (
    <Suspense fallback={<DocSkeleton kind='receipt' />}>
      <Load id={id} searchParams={searchParams} />
    </Suspense>
  );
}
