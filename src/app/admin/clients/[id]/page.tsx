import FreshForm from "@/components/shared/FreshForm/FreshForm";
import ClientDetail from "@/components/admin/Clients/ClientDetail";
import {
  AdminReady,
  ClientSkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";
/** Clients load in the browser from the database, so one placeholder is
 *  all that's built ahead of time. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <FreshForm>
      <AdminReady fallback={<ClientSkeleton />}>
        <ClientDetail id={id} />
      </AdminReady>
    </FreshForm>
  );
}
