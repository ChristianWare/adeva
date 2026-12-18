import ClientDetail from "@/components/admin/Clients/ClientDetail";
/** Clients load in the browser from the database, so one placeholder is
 *  all that's built ahead of time. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <ClientDetail id={id} />;
}
