import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import SignedFormDoc from "@/components/Documents/SignedFormDoc";
import styles from "@/components/Documents/Doc.module.css";
import { currentAdmin } from "@/lib/admin/session";
import { loadSignedForm } from "@/lib/documents";
import LoadingLotus from "@/components/shared/LoadingLotus/LoadingLotus";

export const metadata: Metadata = {
  title: "Signed form | Adeva4Wellness",
  robots: { index: false, follow: false },
};

/** A document opened from a link, not a page clicked to from the site:
 *  it can wait for its data rather than show a placeholder first. */
export const instant = false;

/** One made-up id, so the page has a shape to build ahead of time. Real
 *  forms are read when they're opened. */
export function generateStaticParams() {
  return [{ id: "preview" }];
}

type Props = { params: Promise<{ id: string }> };

/** A client's signed intake and consent form. Health details, so only
 *  the owner's login opens it. */
async function Load({ id }: { id: string }) {
  await connection();
  const me = await currentAdmin();
  if (!me) redirect("/login");
  if (me.role !== "owner") {
    return (
      <main className={styles.page}>
        <div className={styles.gone}>
          <h1>Only the owner can open this</h1>
          <p className={styles.muted}>
            Signed forms hold health details, so they open only with
            Dionna&apos;s login.
          </p>
        </div>
      </main>
    );
  }
  const f = await loadSignedForm(id);
  if (!f) {
    return (
      <main className={styles.page}>
        <div className={styles.gone}>
          <h1>No signed form on file</h1>
          <p className={styles.muted}>
            This client hasn&apos;t signed the form online. If they signed on
            paper, that copy is the one to keep.
          </p>
        </div>
      </main>
    );
  }
  return <SignedFormDoc f={f} />;
}

export default async function SignedFormPage({ params }: Props) {
  const { id } = await params;
  return (
    <Suspense fallback={<LoadingLotus />}>
      <Load id={id} />
    </Suspense>
  );
}
