import FreshForm from "@/components/shared/FreshForm/FreshForm";
import EditEvent from "@/components/admin/Events/EditEvent";

type Props = { params: Promise<{ id: string }> };

/** Events are added after the site is built, so this page is made when
 *  it's opened rather than ahead of time. */
export const instant = false;

export default async function Page({ params }: Props) {
  const { id } = await params;
  return (
    <FreshForm>
      <EditEvent id={decodeURIComponent(id)} />
    </FreshForm>
  );
}
