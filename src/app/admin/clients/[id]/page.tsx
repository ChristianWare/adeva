import ClientDetail from "@/components/admin/Clients/ClientDetail";
import { CLIENTS } from "@/lib/admin/data";

/** The sample clients are built ahead of time. */
export function generateStaticParams() {
  return CLIENTS.map((c) => ({ id: c.id }));
}

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <ClientDetail id={id} />;
}
