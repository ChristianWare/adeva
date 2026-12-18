"use client";

import { useEffect, useRef, useState } from "react";
import ReceiptDoc from "@/components/Documents/ReceiptDoc";
import type { Receipt } from "@/lib/documents";
import ui from "../ui.module.css";
import styles from "./ReceiptPreview.module.css";

/** The receipt as a small page, once nothing is owed: the real receipt,
 *  shrunk to fit the card (tap it to open it full size), with a button
 *  to download the PDF. A sample booking (not in the database) shows a
 *  sample receipt made from its details, and its PDF, marked as a test. */

const PAGE_W = 800;
const PAGE_H = 1035;

type Props =
  { path: string; sample?: never } | { path?: never; sample: Receipt };

export default function ReceiptPreview({ path, sample }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / PAGE_W);
    fit();
    const watcher = new ResizeObserver(fit);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);

  // A sample's PDF is made on the server from its details, carried in
  // the link.
  const sampleLink = sample
    ? `/api/admin/receipt-pdf?r=${toBase64Url(JSON.stringify(sample))}`
    : "";
  const pdf = path
    ? path.replace(/^(\/receipt\/[^?]+)\?/, "$1/pdf?")
    : sampleLink;
  const view = path ?? `${sampleLink}&view=1`;

  const frame = {
    width: PAGE_W,
    height: PAGE_H,
    transform: `scale(${scale})`,
  };

  return (
    <div className={styles.wrap}>
      <p className={ui.label}>
        Receipt{sample ? " · sample booking, so a sample receipt" : ""}
      </p>
      <div
        ref={box}
        className={styles.paper}
        style={{ height: Math.round(PAGE_H * scale) }}
      >
        {sample ? (
          <div className={styles.frame} style={frame} aria-hidden='true'>
            <ReceiptDoc r={sample} embed />
          </div>
        ) : (
          <iframe
            src={`${path}&embed=1`}
            title='Receipt preview'
            className={styles.frame}
            style={frame}
            tabIndex={-1}
            loading='lazy'
          />
        )}
        <a
          href={view}
          target='_blank'
          rel='noopener noreferrer'
          className={styles.open}
          aria-label='Open the receipt full size'
        />
      </div>
      <div className={ui.btnRow} style={{ marginTop: "1.2rem" }}>
        <a href={pdf} download className={`${ui.btn} ${ui.small}`}>
          Download PDF
        </a>
        <a
          href={view}
          target='_blank'
          rel='noopener noreferrer'
          className={`${ui.btn} ${ui.ghost} ${ui.small}`}
        >
          Open
        </a>
      </div>
    </div>
  );
}

/** Text as base64url, for a link (works with any letters). */
function toBase64Url(text: string) {
  let bin = "";
  for (const byte of new TextEncoder().encode(text)) {
    bin += String.fromCharCode(byte);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
