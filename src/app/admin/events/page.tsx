import FreshForm from "@/components/shared/FreshForm/FreshForm";
import EventsList from "@/components/admin/Events/EventsList";
import {
  AdminReady,
  EventsSkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";

export default function Page() {
  return (
    <FreshForm>
      <AdminReady fallback={<EventsSkeleton />}>
        <EventsList />
      </AdminReady>
    </FreshForm>
  );
}
