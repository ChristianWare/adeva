import FreshForm from "@/components/shared/FreshForm/FreshForm";
import ClientsList from "@/components/admin/Clients/ClientsList";
import {
  AdminReady,
  ClientsSkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";

export default function Page() {
  return (
    <FreshForm>
      <AdminReady fallback={<ClientsSkeleton />}>
        <ClientsList />
      </AdminReady>
    </FreshForm>
  );
}
