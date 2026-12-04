import BookingDetail from "@/components/admin/Bookings/BookingDetail";
import { BOOKINGS } from "@/lib/admin/data";

/** The sample bookings are built ahead of time. */
export function generateStaticParams() {
  return BOOKINGS.map((b) => ({ id: b.id }));
}

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return <BookingDetail id={id} />;
}
