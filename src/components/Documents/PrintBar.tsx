"use client";

import { useAppPage } from "@/components/admin/useAppPage";
import styles from "./Doc.module.css";

/** The bar above a receipt or signed form: a print button (which also
 *  saves as PDF from the print window). Hidden when printing, and the
 *  site's footer is hidden while the page is open. */
export default function PrintBar({
  note,
  hidePrint,
}: {
  note?: string;
  /** Just hide the site's footer (a page that isn't for printing). */
  hidePrint?: boolean;
}) {
  useAppPage();
  if (hidePrint) return null;
  return (
    <div className={styles.bar}>
      {note && <p className={styles.barNote}>{note}</p>}
      <button
        type='button'
        className={styles.print}
        onClick={() => window.print()}
      >
        Print or save as PDF
      </button>
    </div>
  );
}
