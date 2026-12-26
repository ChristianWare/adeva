import Today from "@/components/admin/Today/Today";
import {
  AdminReady,
  TodaySkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";

export default function AdminPage() {
  return (
    <AdminReady fallback={<TodaySkeleton />}>
      <Today />
    </AdminReady>
  );
}
