import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FreshForm from "@/components/shared/FreshForm/FreshForm";
import TicketCheckout from "@/components/TicketsPage/TicketCheckout";
import TicketHero from "@/components/TicketsPage/TicketHero";
import { toListed } from "@/lib/events";
import { findEvent } from "@/lib/eventsData";

type Props = { params: Promise<{ slug: string }> };

/** Events that sell tickets are added after the site is built, so this
 *  page is made when it's opened. */
export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await findEvent((await params).slug);
  if (!e?.tickets) return {};
  return {
    title: `Tickets: ${e.title} | Adeva4Wellness`,
    robots: { index: false, follow: true },
  };
}

export default async function TicketsPage({ params }: Props) {
  const raw = await findEvent((await params).slug);
  if (!raw?.tickets) notFound();
  const e = toListed(raw);
  return (
    <main>
      <TicketHero event={e} />
      <FreshForm>
        <TicketCheckout event={e} />
      </FreshForm>
    </main>
  );
}
