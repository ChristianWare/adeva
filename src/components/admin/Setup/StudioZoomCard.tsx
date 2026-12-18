"use client";

import { useEffect, useState } from "react";
import AddressField from "@/components/admin/AddressField/AddressField";
import type { Venue } from "@/lib/venue";
import { useAdmin } from "../store";
import { Card, Field } from "../ui";
import ui from "../ui.module.css";

const EMPTY: Venue = {
  address: "",
  directions: "",
  zoomLink: "",
  zoomId: "",
  zoomPasscode: "",
  zoomNote: "",
};

/** The studio's full address and Dionna's Zoom details. Clients only get
 *  them in their emails (the confirmation, a new time, and the reminders),
 *  never on the website: the studio address for studio sessions, the Zoom
 *  link for Zoom sessions. */
export default function StudioZoomCard() {
  const { toast, user } = useAdmin();
  const owner = user.role === "owner";
  const [saved, setSaved] = useState<Venue | null>(null);
  const [v, setV] = useState<Venue>(EMPTY);
  const [fallback, setFallback] = useState({ address: false, zoomLink: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/admin/venue", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            venue: Venue;
            fallback: { address: boolean; zoomLink: boolean };
          } | null,
        ) => {
          if (!live || !data) return;
          setSaved(data.venue);
          setV(data.venue);
          setFallback(data.fallback);
        },
      )
      .catch(() => null);
    return () => {
      live = false;
    };
  }, []);

  const set = (key: keyof Venue, value: string) => {
    setV((prev) => ({ ...prev, [key]: value }));
    setError("");
  };
  const changed = saved !== null && JSON.stringify(v) !== JSON.stringify(saved);

  const save = async () => {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/venue", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      venue?: Venue;
      error?: string;
    } | null;
    setBusy(false);
    if (!res?.ok || !data?.venue) {
      const why = data?.error ?? "That couldn't be saved. Please try again.";
      setError(why);
      toast(why, "error");
      return;
    }
    setSaved(data.venue);
    setV(data.venue);
    toast("Studio and Zoom details saved");
  };

  return (
    <Card title='Studio & Zoom'>
      <p
        className={ui.muted}
        style={{ marginBottom: "1.6rem", hyphens: "none" }}
      >
        Clients only see these in their emails, after they book: the
        confirmation, a new time, and the reminders. Never on the website.
      </p>
      {saved === null ? (
        <p className={ui.muted}>Loading…</p>
      ) : (
        <div className={ui.fields}>
          <AddressField
            label='Studio address'
            hint={
              !v.address && fallback.address
                ? "Blank uses the address set up with the website."
                : "Goes to clients booking a studio session."
            }
            value={v.address}
            onChange={(x) => set("address", x)}
            placeholder='Start typing the address'
            classes={{ field: `${ui.field} ${ui.wide}` }}
          />
          <Field
            label='Directions and parking (optional)'
            hint='Under the address, for finding the door.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "8rem" }}
              value={v.directions}
              onChange={(e) => set("directions", e.target.value)}
              placeholder='e.g. Park in front. Suite 4, the second door on the left.'
              disabled={!owner}
            />
          </Field>
          <Field
            label='Zoom link'
            hint={
              !v.zoomLink && fallback.zoomLink
                ? "Blank uses the Zoom link set up with the website."
                : "Goes to clients booking a Zoom session. Copy it from Zoom."
            }
            wide
          >
            <input
              className={ui.input}
              type='url'
              inputMode='url'
              value={v.zoomLink}
              onChange={(e) => set("zoomLink", e.target.value)}
              placeholder='https://us02web.zoom.us/j/…'
              disabled={!owner}
            />
          </Field>
          <Field label='Meeting ID (optional)'>
            <input
              className={ui.input}
              value={v.zoomId}
              onChange={(e) => set("zoomId", e.target.value)}
              placeholder='123 456 7890'
              disabled={!owner}
            />
          </Field>
          <Field label='Passcode (optional)'>
            <input
              className={ui.input}
              value={v.zoomPasscode}
              onChange={(e) => set("zoomPasscode", e.target.value)}
              disabled={!owner}
            />
          </Field>
          <Field label='A note for Zoom clients (optional)' wide>
            <textarea
              className={ui.input}
              style={{ minHeight: "8rem" }}
              value={v.zoomNote}
              onChange={(e) => set("zoomNote", e.target.value)}
              placeholder='e.g. Find a quiet spot where you can lie down, with your camera on.'
              disabled={!owner}
            />
          </Field>
        </div>
      )}
      {error && (
        <p className={ui.muted} role='alert' style={{ color: "#9b3b2a" }}>
          {error}
        </p>
      )}
      <div className={ui.formFoot}>
        {owner ? (
          <button
            type='button'
            className={ui.btn}
            disabled={busy || !changed}
            onClick={save}
          >
            {busy ? "Saving…" : "Save studio & Zoom"}
          </button>
        ) : (
          <p className={ui.muted}>Only Dionna can change these.</p>
        )}
      </div>
    </Card>
  );
}
