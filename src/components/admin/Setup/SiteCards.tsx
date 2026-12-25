"use client";

import { useEffect, useState } from "react";
import type { SiteInfo } from "@/lib/siteInfo";
import { useAdmin } from "../store";
import { Card, Field } from "../ui";
import ui from "../ui.module.css";

/** Settings > Business details, Booking policy, Before you come and About
 *  page. What Dionna saves here
 *  shows across the whole site at once: the pages, every email, receipts
 *  and signed forms (see lib/siteSettings.ts). */

type Editable =
  | "phone"
  | "email"
  | "area"
  | "policy"
  | "fullPolicy"
  | "ticketPolicy"
  | "prepSteps"
  | "prepBring"
  | "prepSkip"
  | "beforeHeading"
  | "beforeFacts"
  | "beforeText";

/** The saved details, and saving some of them. */
function useSiteSettings(keys: Editable[]) {
  const { toast, user } = useAdmin();
  const [saved, setSaved] = useState<SiteInfo | null>(null);
  const [v, setV] = useState<Partial<Record<Editable, string>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/admin/site", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { site: SiteInfo } | null) => {
        if (!live || !data) return;
        setSaved(data.site);
        setV(Object.fromEntries(keys.map((k) => [k, data.site[k]])));
      })
      .catch(() => null);
    return () => {
      live = false;
    };
    // The keys are fixed for each card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (key: Editable, value: string) => {
    setV((prev) => ({ ...prev, [key]: value }));
    setError("");
  };
  const changed = saved !== null && keys.some((k) => (v[k] ?? "") !== saved[k]);

  const save = async (done: string) => {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      site?: SiteInfo;
      error?: string;
    } | null;
    setBusy(false);
    if (!res?.ok || !data?.site) {
      const why = data?.error ?? "That couldn't be saved. Please try again.";
      setError(why);
      toast(why, "error");
      return;
    }
    const site = data.site;
    setSaved(site);
    setV(Object.fromEntries(keys.map((k) => [k, site[k]])));
    toast(`${done} · updated across the site`);
  };

  return {
    owner: user.role === "owner",
    saved,
    v,
    set,
    changed,
    busy,
    error,
    save,
  };
}

function Foot({
  owner,
  busy,
  changed,
  error,
  label,
  onSave,
}: {
  owner: boolean;
  busy: boolean;
  changed: boolean;
  error: string;
  label: string;
  onSave: () => void;
}) {
  return (
    <>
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
            onClick={onSave}
          >
            {busy ? "Saving…" : label}
          </button>
        ) : (
          <p className={ui.muted}>Only Dionna can change these.</p>
        )}
      </div>
    </>
  );
}

export function BusinessCard() {
  const s = useSiteSettings(["phone", "email", "area"]);
  return (
    <Card title='Business details'>
      {s.saved === null ? (
        <p className={ui.muted}>Loading…</p>
      ) : (
        <div className={ui.fields}>
          <Field
            label='Business name'
            hint='Your legal name, on receipts and signed forms. Site support can change it.'
            wide
          >
            <input
              className={ui.input}
              value='Adeva4Wellness LLC'
              readOnly
              aria-readonly='true'
            />
          </Field>
          <Field
            label='Text line'
            hint='Texts only. On the site, in emails and on receipts.'
          >
            <input
              className={ui.input}
              type='tel'
              inputMode='tel'
              value={s.v.phone ?? ""}
              onChange={(e) => s.set("phone", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field label='Email' hint='On the site, in emails and on receipts.'>
            <input
              className={ui.input}
              type='email'
              value={s.v.email ?? ""}
              onChange={(e) => s.set("email", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='Shown on the site'
            hint='Where the studio is. The public pages only ever show the area, never the address.'
            wide
          >
            <input
              className={ui.input}
              value={s.v.area ?? ""}
              onChange={(e) => s.set("area", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
        </div>
      )}
      <Foot
        owner={s.owner}
        busy={s.busy}
        changed={s.changed}
        error={s.error}
        label='Save business details'
        onSave={() => s.save("Business details saved")}
      />
    </Card>
  );
}

export function PolicyCard() {
  const s = useSiteSettings(["policy", "fullPolicy", "ticketPolicy"]);
  return (
    <Card title='Booking policy'>
      {s.saved === null ? (
        <p className={ui.muted}>Loading…</p>
      ) : (
        <div className={ui.fields}>
          <Field
            label='Shown before paying, in every confirmation and reminder, and on the Policies page'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "14rem" }}
              value={s.v.policy ?? ""}
              onChange={(e) => s.set("policy", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='Added for sessions paid in full'
            hint='Shown when someone pays in full (and for Zoom sessions).'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "9rem" }}
              value={s.v.fullPolicy ?? ""}
              onChange={(e) => s.set("fullPolicy", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='Event tickets'
            hint='Shown at checkout and in the ticket email, for paid events.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "7rem" }}
              value={s.v.ticketPolicy ?? ""}
              onChange={(e) => s.set("ticketPolicy", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
        </div>
      )}
      <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
        This changes the words clients see, not how refunds work. The rules
        themselves (24 hours, the deposit kept, what&apos;s refunded) are built
        in, so ask site support if those need to change. Event tickets are never
        refunded by the site: refunds are yours to give in Square.
      </p>
      <Foot
        owner={s.owner}
        busy={s.busy}
        changed={s.changed}
        error={s.error}
        label='Save booking policy'
        onSave={() => s.save("Booking policy saved")}
      />
    </Card>
  );
}

export function PrepCard() {
  const s = useSiteSettings(["prepSteps", "prepBring", "prepSkip"]);
  return (
    <Card title='Before you come'>
      {s.saved === null ? (
        <p className={ui.muted}>Loading…</p>
      ) : (
        <div className={ui.fields}>
          <Field
            label='How to prepare'
            hint='One per line. Each line is a bullet in the email.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "14rem" }}
              value={s.v.prepSteps ?? ""}
              onChange={(e) => s.set("prepSteps", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='What to bring (Biomagnetic sessions)'
            hint='Leave it empty to leave it out.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "7rem" }}
              value={s.v.prepBring ?? ""}
              onChange={(e) => s.set("prepBring", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='Please skip'
            hint='One per line. Shown as one line: “Skip: …”. Leave it empty to leave it out.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "9rem" }}
              value={s.v.prepSkip ?? ""}
              onChange={(e) => s.set("prepSkip", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
        </div>
      )}
      <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
        In the confirmation, reminder and rescheduled emails for Biomagnetic and
        Fascia sessions in the studio. See them in Emails.
      </p>
      <Foot
        owner={s.owner}
        busy={s.busy}
        changed={s.changed}
        error={s.error}
        label='Save Before you come'
        onSave={() => s.save("Before you come saved")}
      />
    </Card>
  );
}

export function AboutCard() {
  const s = useSiteSettings(["beforeHeading", "beforeFacts", "beforeText"]);
  return (
    <Card
      title='About page'
      action={
        <a
          href='/about'
          target='_blank'
          rel='noopener noreferrer'
          className={ui.link}
        >
          See the page
        </a>
      }
    >
      {s.saved === null ? (
        <p className={ui.muted}>Loading…</p>
      ) : (
        <div className={ui.fields}>
          <Field
            label='Before this: heading'
            hint='The large sentence at the top of the section.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "9rem" }}
              value={s.v.beforeHeading ?? ""}
              onChange={(e) => s.set("beforeHeading", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='Before this: facts'
            hint='One per line, with a colon between the big part and the small part, like “20+ years: As a cosmetologist before biomagnetism”. Up to 6.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "9rem" }}
              value={s.v.beforeFacts ?? ""}
              onChange={(e) => s.set("beforeFacts", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
          <Field
            label='Before this: paragraph'
            hint='The words beside the photo.'
            wide
          >
            <textarea
              className={ui.input}
              style={{ minHeight: "9rem" }}
              value={s.v.beforeText ?? ""}
              onChange={(e) => s.set("beforeText", e.target.value)}
              disabled={!s.owner}
            />
          </Field>
        </div>
      )}
      <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
        The “Before this” section of your About page. Save and the page updates.
      </p>
      <Foot
        owner={s.owner}
        busy={s.busy}
        changed={s.changed}
        error={s.error}
        label='Save About page'
        onSave={() => s.save("About page saved")}
      />
    </Card>
  );
}
