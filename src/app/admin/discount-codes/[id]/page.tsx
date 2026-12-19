import FreshForm from "@/components/shared/FreshForm/FreshForm";
import DiscountForm from "@/components/admin/Discounts/DiscountForm";

/** Codes load in the browser from the database, so one placeholder is
 *  all that's built ahead of time. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = { params: Promise<{ id: string }> };

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <FreshForm>
      <DiscountForm id={id} />
    </FreshForm>
  );
}
