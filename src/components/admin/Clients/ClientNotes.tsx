"use client";

import { useState } from "react";
import type { Client } from "@/lib/admin/data";
import { useAdmin } from "../store";
import { Card } from "../ui";
import ui from "../ui.module.css";
import styles from "./Clients.module.css";

/** Dionna's notes about a client (Square's memo, for imported clients). */
export default function ClientNotes({
  client,
  readOnly = false,
}: {
  client: Client;
  /** In Trash: shown, not changed. */
  readOnly?: boolean;
}) {
  const admin = useAdmin();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  const start = () => {
    setText(client.notes ?? "");
    setEditing(true);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    const done = await admin.saveClientNotes(client.id, text);
    setSaving(false);
    if (done.ok) setEditing(false);
  };

  return (
    <Card
      title='Notes'
      action={
        !editing &&
        !readOnly && (
          <button
            type='button'
            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            onClick={start}
          >
            {client.notes ? "Edit" : "Add notes"}
          </button>
        )
      }
    >
      {editing ? (
        <>
          <textarea
            className={ui.input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
            aria-label={`Notes about ${client.name}`}
            autoFocus
          />
          <div className={ui.formFoot}>
            <div className={ui.btnRow}>
              <button
                type='button'
                className={ui.btn}
                disabled={saving || text.trim() === (client.notes ?? "")}
                onClick={save}
              >
                {saving ? "Saving…" : "Save notes"}
              </button>
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost}`}
                onClick={() => setEditing(false)}
              >
                Never mind
              </button>
            </div>
          </div>
        </>
      ) : client.notes ? (
        <p className={styles.notes}>{client.notes}</p>
      ) : (
        <p className={ui.muted}>
          Nothing yet. Only your login sees these notes.
        </p>
      )}
    </Card>
  );
}
