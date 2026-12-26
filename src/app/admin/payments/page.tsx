import Payments from "@/components/admin/Payments/Payments";
import {
  AdminReady,
  PaymentsSkeleton,
} from "@/components/admin/AdminSkeleton/AdminSkeleton";

export default function Page() {
  return (
    <AdminReady fallback={<PaymentsSkeleton />}>
      <Payments />
    </AdminReady>
  );
}
