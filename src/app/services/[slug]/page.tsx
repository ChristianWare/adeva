import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ServiceHero from "@/components/ServicePage/ServiceHero/ServiceHero";
import { SERVICE_PAGES, servicePage } from "@/lib/servicePages";

type Props = { params: Promise<{ slug: string }> };

/** One page per service, all built ahead of time. Any other slug is a
 *  404. */
export function generateStaticParams() {
  return SERVICE_PAGES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = servicePage((await params).slug);
  if (!s) return {};
  return {
    title: `${s.title} in Phoenix | Adeva4Wellness`,
    description: s.lead,
  };
}

export default async function ServicePageRoute({ params }: Props) {
  const s = servicePage((await params).slug);
  if (!s) notFound();

  return (
    <main>
      <ServiceHero service={s} />
    </main>
  );
}
