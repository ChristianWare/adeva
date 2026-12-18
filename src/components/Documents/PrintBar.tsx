"use client";

import { useAppPage } from "@/components/admin/useAppPage";
import styles from "./Doc.module.css";

/** The bar above a receipt or signed form: Download PDF (a real PDF),
 *  and Print. Hidden when printing, and the site's footer is hidden while
 *  the page is open. */
export default function PrintBar({
  note,
  hidePrint,
  pdf,
}: {
  note?: string;
  /** Just hide the site's footer (a page that isn't for printing). */
  hidePrint?: boolean;
  /** Where the PDF downloads from. */
  pdf?: string;
}) {
  useAppPage();
  if (hidePrint) return null;
  return (
    <div className={styles.bar}>
      {note && <p className={styles.barNote}>{note}</p>}
      <span className={styles.barActions}>
        <button
          type='button'
          className={styles.printLink}
          onClick={() => window.print()}
        >
          Print
        </button>
        {pdf && (
          <a href={pdf} className={styles.print} download>
            Download PDF
          </a>
        )}
      </span>
    </div>
  );
}
