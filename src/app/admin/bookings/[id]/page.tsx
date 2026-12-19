import FreshForm from "@/components/shared/FreshForm/FreshForm";
import BookingDetail from "@/components/admin/Bookings/BookingDetail";
/** Bookings load in the browser from the database, so one placeholder
 *  is all that's built ahead of time. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <FreshForm>
      <BookingDetail id={id} />
    </FreshForm>
  );
}
