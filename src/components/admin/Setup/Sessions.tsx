"use client";

import { useState } from "react";
import { SESSIONS, ZOOM_PAID_IN_FULL } from "@/lib/bookingConfig";
import { useAdmin } from "../store";
import { Card, Field, PageHead, Toggle } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";

/** Sessions, lengths, prices and deposits, all editable by Dionna. */
export default function Sessions() {
  const { toast } = useAdmin();
  const [rows, setRows] = useState(() =>
    SESSIONS.map((s) => ({
      id: s.id,
      group: s.group,
      name: s.name,
      length: String(s.length),
      price: String(s.price),
      deposit: String(s.deposit),
      online: true,
      zoom: Boolean(s.zoom),
      placeholder: s.id === "babies",
    })),
  );
  const [zoomFull, setZoomFull] = useState(ZOOM_PAID_IN_FULL);

  const set = (id: string, change: Partial<(typeof rows)[number]>) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const groups = [...new Set(rows.map((r) => r.group))];

  return (
    <div>
      <PageHead
        title='Sessions & prices'
        sub='What clients can book, how long it runs and what it costs. Prices show at checkout only.'
      >
        <button
          type='button'
          className={ui.btn}
          onClick={() => toast("Saved for this preview")}
        >
          Save changes
        </button>
      </PageHead>

      <div className={ui.stack}>
        {groups.map((g) => (
          <Card key={g} title={g}>
            <div className={styles.sessions}>
              {rows
                .filter((r) => r.group === g)
                .map((r) => (
                  <div key={r.id} className={styles.session}>
                    <div className={styles.sessionHead}>
                      <span className={styles.sessionName}>{r.name}</span>
                      {r.placeholder && (
                        <span className={`${ui.pill} ${ui.warn}`}>
                          To confirm
                        </span>
                      )}
                      {r.zoom && (
                        <span className={ui.pill}>Studio or Zoom</span>
                      )}
                    </div>
                    <div className={`${ui.fields} ${ui.fields3}`}>
                      <Field label='Length (minutes)'>
                        <input
                          className={ui.input}
                          inputMode='numeric'
                          value={r.length}
                          onChange={(e) =>
                            set(r.id, { length: e.target.value })
                          }
                        />
                      </Field>
                      <Field label='Price'>
                        <span className={ui.prefix}>
                          <span>$</span>
                          <input
                            className={ui.input}
                            inputMode='numeric'
                            value={r.price}
                            onChange={(e) =>
                              set(r.id, { price: e.target.value })
                            }
                          />
                        </span>
                      </Field>
                      <Field label='Deposit'>
                        <span className={ui.prefix}>
                          <span>$</span>
                          <input
                            className={ui.input}
                            inputMode='numeric'
                            value={r.deposit}
                            onChange={(e) =>
                              set(r.id, { deposit: e.target.value })
                            }
                          />
                        </span>
                      </Field>
                    </div>
                    <Toggle
                      title='Can be booked online'
                      note='Turn off to pause it without deleting it.'
                      checked={r.online}
                      onChange={(on) => set(r.id, { online: on })}
                    />
                  </div>
                ))}
            </div>
          </Card>
        ))}

        <Card title='Zoom sessions'>
          <Toggle
            title='Paid in full when booking'
            note='There is no visit to collect a balance at, so the whole price is charged online.'
            checked={zoomFull}
            onChange={setZoomFull}
          />
        </Card>
      </div>
    </div>
  );
}
