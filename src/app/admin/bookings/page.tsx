import BookingsList from "@/components/admin/Bookings/BookingsList";
import {
  AdminReady,
  BookingsSkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";

export default function Page() {
  return (
    <AdminReady fallback={<BookingsSkeleton />}>
      <BookingsList />
    </AdminReady>
  );
}
