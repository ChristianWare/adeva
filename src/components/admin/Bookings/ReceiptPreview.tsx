"use client";

import { useEffect, useRef, useState } from "react";
import ui from "../ui.module.css";
import styles from "./ReceiptPreview.module.css";

/** The receipt as a small page, once nothing is owed: the real receipt,
 *  shrunk to fit the card (tap it to open it full size), with a button
 *  to download the PDF. */

const PAGE_W = 800;
const PAGE_H = 1035;

export default function ReceiptPreview({ path }: { path: string }) {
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

  const pdf = path.replace(/^(\/receipt\/[^?]+)\?/, "$1/pdf?");
  const view = path;

  const frame = {
    width: PAGE_W,
    height: PAGE_H,
    transform: `scale(${scale})`,
  };

  return (
    <div className={styles.wrap}>
      <p className={ui.label}>
        Receipt
      </p>
      <div
        ref={box}
        className={styles.paper}
        style={{ height: Math.round(PAGE_H * scale) }}
      >
        <iframe
          src={`${path}&embed=1`}
          title='Receipt preview'
          className={styles.frame}
          style={frame}
          tabIndex={-1}
          loading='lazy'
        />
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
