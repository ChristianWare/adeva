"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "../store";
import { Card, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./EmailPreviews.module.css";

type Preview = {
  key: string;
  group: "To clients" | "To you";
  label: string;
  when: string;
  subject: string;
  html: string;
  text: string;
};

const GROUPS = ["To clients", "To you"] as const;

/** Every email the website sends, shown with sample details. Each can be
 *  sent to the booking-alert inbox to see it in a real email app. */
export default function EmailPreviews() {
  const { toast } = useAdmin();
  const [list, setList] = useState<Preview[] | null>(null);
  const [canSend, setCanSend] = useState(false);
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState("");
  const [plain, setPlain] = useState(false);
  const [height, setHeight] = useState(900);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/admin/emails", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { emails: Preview[]; canSend: boolean }) => {
        if (!live) return;
        setList(data.emails);
        setCanSend(data.canSend);
        setKey(data.emails[0]?.key ?? "");
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const shown = list?.find((p) => p.key === key);

  const pick = (k: string) => {
    setKey(k);
    setError("");
  };

  const send = async () => {
    if (!shown || sending) return;
    setSending(true);
    setError("");
    const res = await fetch("/api/admin/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: shown.key }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      error?: string;
    } | null;
    setSending(false);
    if (res?.ok) toast("Sent to your inbox");
    else {
      const why =
        data?.error ?? "The email couldn't be sent. Please try again.";
      setError(why);
      toast(why, "error");
    }
  };

  return (
    <div>
      <PageHead
        title='Emails'
        sub='Every email your website sends, filled in with sample details.'
        back={{ href: "/admin/settings", text: "Settings" }}
      />

      {failed && (
        <p className={ui.empty}>
          The emails couldn&apos;t be loaded. Refresh to try again.
        </p>
      )}
      {!list && !failed && <p className={ui.empty}>Loading…</p>}

      {list && shown && (
        <div className={styles.layout}>
          <nav className={styles.list} aria-label='Emails'>
            {GROUPS.map((g) => (
              <div key={g} className={styles.group}>
                <p className={styles.groupTitle}>{g}</p>
                {list
                  .filter((p) => p.group === g)
                  .map((p) => (
                    <button
                      key={p.key}
                      type='button'
                      className={`${styles.item} ${p.key === key ? styles.itemOn : ""}`}
                      aria-current={p.key === key || undefined}
                      onClick={() => pick(p.key)}
                    >
                      {p.label}
                    </button>
                  ))}
              </div>
            ))}
          </nav>

          <label className={styles.picker}>
            <span className={ui.label}>Email</span>
            <select
              className={ui.input}
              value={key}
              onChange={(e) => pick(e.target.value)}
            >
              {GROUPS.map((g) => (
                <optgroup key={g} label={g}>
                  {list
                    .filter((p) => p.group === g)
                    .map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>

          <Card>
            <div className={styles.head}>
              <div>
                <p className={styles.subject}>{shown.subject}</p>
                <p className={ui.muted}>{shown.when}</p>
              </div>
              <div className={ui.btnRow}>
                <div className={ui.chips}>
                  <button
                    type='button'
                    className={`${ui.chip} ${plain ? "" : ui.chipOn}`}
                    onClick={() => setPlain(false)}
                  >
                    Email
                  </button>
                  <button
                    type='button'
                    className={`${ui.chip} ${plain ? ui.chipOn : ""}`}
                    onClick={() => setPlain(true)}
                  >
                    Plain text
                  </button>
                </div>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.green} ${ui.small}`}
                  disabled={!canSend || sending}
                  title={
                    canSend
                      ? "Sends this sample to your booking-alert inbox"
                      : "Email isn't set up yet"
                  }
                  onClick={send}
                >
                  {sending ? "Sending…" : "Email me a copy"}
                </button>
              </div>
            </div>
            {error && (
              <p className={ui.formError} role='alert'>
                {error}
              </p>
            )}

            {plain ? (
              <pre className={styles.text}>{shown.text}</pre>
            ) : (
              <iframe
                key={shown.key}
                title={shown.label}
                className={styles.frame}
                srcDoc={shown.html}
                sandbox='allow-same-origin'
                style={{ height }}
                onLoad={(e) => {
                  const doc = e.currentTarget.contentDocument;
                  if (doc) setHeight(doc.documentElement.scrollHeight + 4);
                }}
              />
            )}
            <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
              Names, dates and amounts here are samples. Real emails use the
              client&apos;s own details.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
