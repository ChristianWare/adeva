"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import {
  readExport,
  type ImportPlan,
  type ImportRow,
} from "@/lib/squareImport";
import { IconUpload } from "../icons";
import { useAdmin } from "../store";
import { Card, Toggle } from "../ui";
import ui from "../ui.module.css";
import styles from "./Clients.module.css";

const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** The first few names, then "and 12 more". */
function names(list: string[], show = 8) {
  const head = list.slice(0, show).join(", ");
  return list.length > show
    ? `${head}, and ${(list.length - show).toLocaleString()} more`
    : head;
}

/** Clients > Import from Square: choose the export, see what will happen,
 *  then import. */
export default function ImportClients({ onClose }: { onClose: () => void }) {
  const admin = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState("");
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [paper, setPaper] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<ImportPlan | null>(null);
  const [showSkipped, setShowSkipped] = useState(false);
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  // A file dropped just outside the box mustn't open in the tab (and
  // leave the admin).
  useEffect(() => {
    const stop = (e: globalThis.DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);

  const check = async (list: ImportRow[], onPaper: boolean) => {
    setBusy(true);
    const got = await admin.importClients(list, {
      paper: onPaper,
      save: false,
    });
    setBusy(false);
    if (got.ok) setPlan(got.plan);
    else setError(got.error);
  };

  const choose = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    setPlan(null);
    setRows([]);
    setFile(f.name);
    if (!/\.(csv|txt)$/i.test(f.name)) {
      setError(
        "Please choose the CSV file. Square's export downloads as a .csv file.",
      );
      return;
    }
    const read = readExport(await f.text());
    if (!read.ok) {
      setError(read.error);
      return;
    }
    setRows(read.rows);
    await check(read.rows, paper);
  };

  /** Dragging a file over the box, and dropping it. */
  const hasFile = (e: DragEvent) => e.dataTransfer.types.includes("Files");
  const drag = {
    onDragEnter: (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      depth.current += 1;
      setOver(true);
    },
    onDragOver: (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: () => {
      depth.current = Math.max(0, depth.current - 1);
      if (!depth.current) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      if (!busy) choose(e.dataTransfer.files[0]);
    },
  };

  const flip = (on: boolean) => {
    setPaper(on);
    if (rows.length) check(rows, on);
  };

  const save = async () => {
    if (!plan || busy) return;
    setBusy(true);
    setError("");
    const got = await admin.importClients(rows, { paper, save: true });
    setBusy(false);
    if (!got.ok) return;
    setDone(got.plan);
    const n = got.plan.added.length;
    admin.toast(
      got.plan.updated.length
        ? `${plural(n, "client", "clients")} added · ${plural(got.plan.updated.length, "client", "clients")} updated`
        : `${plural(n, "client", "clients")} added`,
    );
  };

  const again = () => {
    setFile("");
    setRows([]);
    setPlan(null);
    setError("");
    setShowSkipped(false);
    if (input.current) input.current.value = "";
    input.current?.click();
  };

  if (done) {
    return (
      <Card title='Import from Square'>
        <dl className={ui.dl}>
          <div>
            <dt>Added</dt>
            <dd>{plural(done.added.length, "new client", "new clients")}</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>
              {done.updated.length
                ? `${plural(done.updated.length, "client", "clients")} already here, with missing details filled in`
                : "Nobody"}
            </dd>
          </div>
          {done.skipped.length > 0 && (
            <div>
              <dt>Skipped</dt>
              <dd>{plural(done.skipped.length, "row", "rows")}</dd>
            </div>
          )}
        </dl>
        <div className={ui.formFoot}>
          <button type='button' className={ui.btn} onClick={onClose}>
            Done
          </button>
        </div>
      </Card>
    );
  }

  const count = plan ? plan.added.length + plan.updated.length : 0;
  const withNotes = rows.some((r) => r.notes);

  return (
    <Card title='Import from Square'>
      {!plan && (
        <ol className={styles.steps}>
          <li>
            In Square, go to <strong>Customers</strong>, then{" "}
            <strong>Directory</strong>, <strong>Import/Export</strong> and{" "}
            <strong>Export customers</strong>.
          </li>
          <li>
            Choose <strong>All customers</strong>, then download the CSV file.
          </li>
          <li>
            Drag that file into the box below, or choose it. Nothing is saved
            until you say so.
          </li>
        </ol>
      )}

      <input
        ref={input}
        type='file'
        accept='.csv,text/csv'
        className={styles.file}
        aria-label='Square customer export (CSV)'
        onChange={(e) => choose(e.target.files?.[0])}
      />

      {!plan && (
        <>
          <div
            className={`${styles.drop} ${over ? styles.dropOver : ""}`}
            data-testid='import-drop'
            {...drag}
          >
            <span className={styles.dropIcon} aria-hidden='true'>
              <IconUpload />
            </span>
            <strong className={styles.dropTitle}>
              {busy
                ? "Checking…"
                : over
                  ? "Drop it here"
                  : "Drag the CSV file here"}
            </strong>
            <span className={styles.dropOr}>or</span>
            <button
              type='button'
              className={ui.btn}
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              Choose the file
            </button>
          </div>
          <div className={ui.btnRow} style={{ marginTop: "1.6rem" }}>
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost}`}
              onClick={onClose}
            >
              Never mind
            </button>
          </div>
        </>
      )}

      {plan && (
        <>
          <p className={ui.muted} style={{ marginBottom: "1.6rem" }}>
            From <strong>{file}</strong>. Nothing is saved yet.
          </p>
          <dl className={ui.dl}>
            <div>
              <dt>New clients</dt>
              <dd>
                {plan.added.length ? (
                  <>
                    <strong>{plan.added.length.toLocaleString()}</strong>
                    <span className={styles.names}>{names(plan.added)}</span>
                  </>
                ) : (
                  "None"
                )}
              </dd>
            </div>
            <div>
              <dt>Already here</dt>
              <dd>
                {plan.updated.length || plan.same.length ? (
                  <>
                    {plan.updated.length > 0 && (
                      <span className={styles.line}>
                        {plural(plan.updated.length, "client", "clients")} will
                        get missing details filled in: {names(plan.updated, 5)}
                      </span>
                    )}
                    {plan.same.length > 0 && (
                      <span className={styles.line}>
                        {plural(plan.same.length, "client", "clients")} with
                        nothing to add
                      </span>
                    )}
                    <span className={styles.names}>
                      Nothing they already have is changed.
                    </span>
                  </>
                ) : (
                  "Nobody"
                )}
              </dd>
            </div>
            {plan.skipped.length > 0 && (
              <div>
                <dt>Skipped</dt>
                <dd>
                  {plural(plan.skipped.length, "row", "rows")}{" "}
                  <button
                    type='button'
                    className={styles.linkBtn}
                    onClick={() => setShowSkipped((v) => !v)}
                    aria-expanded={showSkipped}
                  >
                    {showSkipped ? "Hide" : "See why"}
                  </button>
                  {showSkipped && (
                    <ul className={styles.skipped}>
                      {plan.skipped.slice(0, 50).map((s) => (
                        <li key={s.line}>
                          Row {s.line} · {s.name} · {s.why}
                        </li>
                      ))}
                      {plan.skipped.length > 50 && (
                        <li>
                          and {(plan.skipped.length - 50).toLocaleString()} more
                        </li>
                      )}
                    </ul>
                  )}
                </dd>
              </div>
            )}
          </dl>

          <div className={styles.options}>
            <Toggle
              title='They’ve signed your intake form on paper'
              note='Everyone imported without a form is marked as signed on paper, so they aren’t asked for it when they book. Like any form, it’s good for a year.'
              checked={paper}
              onChange={flip}
            />
          </div>
          {withNotes && (
            <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
              Notes from Square (the Memo) go in each client&apos;s Notes, which
              only {admin.canSeeHealth ? "your" : "Dionna\u2019s"} login sees.
            </p>
          )}
        </>
      )}

      {error && (
        <p className={ui.formError} role='alert'>
          {error}
        </p>
      )}

      {plan && (
        <div className={ui.formFoot}>
          <div className={ui.btnRow}>
            <button
              type='button'
              className={ui.btn}
              disabled={busy || count === 0}
              onClick={save}
            >
              {busy
                ? "Working…"
                : count === 0
                  ? "Nothing to import"
                  : `Import ${plural(count, "client", "clients")}`}
            </button>
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost}`}
              disabled={busy}
              onClick={again}
            >
              Choose another file
            </button>
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost}`}
              onClick={onClose}
            >
              Never mind
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
