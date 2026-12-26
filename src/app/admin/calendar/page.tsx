import AdminCalendar from "@/components/admin/Calendar/AdminCalendar";
import {
  AdminReady,
  CalendarSkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";

export default function Page() {
  return (
    <AdminReady fallback={<CalendarSkeleton />}>
      <AdminCalendar />
    </AdminReady>
  );
}
