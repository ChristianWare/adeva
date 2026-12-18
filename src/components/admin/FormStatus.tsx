"use client";

import { useState } from "react";
import { addDays, shortDate, type Client } from "@/lib/admin/data";
import { sampleFormLink } from "@/lib/admin/sampleForm";
import { FORM_NAME } from "@/lib/consent";
import { IconFile } from "./icons";
import { useAdmin } from "./store";
import ui from "./ui.module.css";

/** A client's Intake, Consent & Release form, in the admin: whether it's
 *  on file and good to use, and what Dionna can do about it (view or
 *  download it, email or copy the link to fill it in, or mark it signed
 *  on paper). `bookingId` puts that booking at the top of the form page. */
export default function FormStatus({
  client: c,
  bookingId,
}: {
  client: Client | undefined;
  bookingId?: string;
}) {
  const admin = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!c) return null;

  const f = c.form;
  const state = f?.state ?? (c.intakeSignedOn ? "valid" : "none");
  const signedOn = f?.signedOn ?? c.intakeSignedOn;
  const online = Boolean(c.online);

  const note =
    state === "valid"
      ? f?.paper
        ? `Signed on paper ${shortDate(signedOn!, true)}`
        : signedOn
          ? `Signed ${shortDate(signedOn, true)} · good until ${shortDate(addDays(signedOn, 365), true)}`
          : "Signed"
      : state === "expired"
        ? `Signed ${shortDate(signedOn!, true)} · more than a year ago, so it needs a new one`
        : state === "outdated"
          ? `Signed ${shortDate(signedOn!, true)} on the old form · needs the new one`
          : "Not signed yet";

  const fullLink = () =>
    `${window.location.origin}${f?.link ?? ""}${bookingId ? `&b=${encodeURIComponent(bookingId)}` : ""}`;

  const copy = async () => {
    const url = fullLink();
    try {
      await navigator.clipboard.writeText(url);
      admin.toast("Form link copied. Paste it into a text.");
    } catch {
      window.prompt("Copy this link:", url);
    }
  };

  const act = async (go: () => Promise<{ ok: boolean; error?: string }>) => {
    setBusy(true);
    setError("");
    const r = await go();
    setBusy(false);
    if (!r.ok) setError(r.error ?? "That didn't work. Please try again.");
  };

  const hasCopy = online && !f?.paper && state !== "none";

  return (
    <div className={ui.todo} style={{ flexWrap: "wrap" }}>
      <span className={ui.todoText}>
        <span className={ui.todoTitle}>{FORM_NAME}</span>
        <span className={ui.todoNote}>{note}</span>
        {error && (
          <span
            className={ui.todoNote}
            role='alert'
            style={{ color: "#9b3b2a" }}
          >
            {error}
          </span>
        )}
      </span>
      <span className={ui.btnRow}>
        {hasCopy && (
          <>
            <a
              href={`/forms/${c.id}`}
              target='_blank'
              rel='noopener noreferrer'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            >
              <IconFile /> {state === "valid" ? "View form" : "Last form"}
            </a>
            <a
              href={`/api/admin/clients/${encodeURIComponent(c.id)}/form/pdf`}
              download
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            >
              PDF
            </a>
          </>
        )}
        {!online && state === "valid" && (
          // A sample client: a sample form, made from their sample details.
          <>
            <a
              href={sampleFormLink(c, true)}
              target='_blank'
              rel='noopener noreferrer'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            >
              <IconFile /> View form
            </a>
            <a
              href={sampleFormLink(c, false)}
              download
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            >
              PDF
            </a>
          </>
        )}
        {state !== "valid" && (
          <>
            {c.email && (
              <button
                type='button'
                className={`${ui.btn} ${ui.small}`}
                disabled={busy}
                onClick={() => act(() => admin.sendFormLink(c.id, bookingId))}
              >
                {busy ? "Sending…" : "Email form link"}
              </button>
            )}
            {online && f?.link && (
              <button
                type='button'
                className={`${ui.btn} ${c.email ? ui.ghost : ""} ${ui.small}`}
                onClick={copy}
              >
                Copy link
              </button>
            )}
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
              disabled={busy}
              onClick={() => act(() => admin.markSigned(c.id))}
            >
              Signed on paper
            </button>
          </>
        )}
      </span>
    </div>
  );
}
