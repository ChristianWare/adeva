"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { money } from "@/lib/admin/data";
import { SESSIONS } from "@/lib/bookingConfig";
import {
  cleanCode,
  ruleLabel,
  type AdminDiscount,
  type AppliesTo,
} from "@/lib/discounts";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import DateField from "../DateField/DateField";
import { useAdmin } from "../store";
import { Card, Field, Locked, PageHead, Toggle } from "../ui";
import ui from "../ui.module.css";
import { ruleFor, statusOf } from "./DiscountList";
import styles from "./Discounts.module.css";

type Form = {
  code: string;
  name: string;
  kind: "percent" | "amount";
  value: string;
  maxOff: string;
  appliesTo: AppliesTo;
  sessionIds: string[];
  eventId: string;
  bookFrom: string;
  bookUntil: string;
  forFrom: string;
  forUntil: string;
  maxUses: string;
  maxPerClient: string;
  usableIn: "all" | "admin";
  active: boolean;
  notes: string;
};

const BLANK: Form = {
  code: "",
  name: "",
  kind: "percent",
  value: "",
  maxOff: "",
  appliesTo: "both",
  sessionIds: [],
  eventId: "",
  bookFrom: "",
  bookUntil: "",
  forFrom: "",
  forUntil: "",
  maxUses: "",
  maxPerClient: "",
  usableIn: "all",
  active: true,
  notes: "",
};

const toForm = (c: AdminDiscount): Form => ({
  code: c.code,
  name: c.name === c.code ? "" : c.name,
  kind: c.kind,
  value: String(
    c.kind === "percent" ? (c.percentOff ?? "") : (c.amountOff ?? ""),
  ),
  maxOff: c.maxOff === null ? "" : String(c.maxOff),
  appliesTo: c.appliesTo,
  sessionIds: c.sessionIds,
  eventId: c.eventId ?? "",
  bookFrom: c.bookFrom ?? "",
  bookUntil: c.bookUntil ?? "",
  forFrom: c.forFrom ?? "",
  forUntil: c.forUntil ?? "",
  maxUses: c.maxUses === null ? "" : String(c.maxUses),
  maxPerClient: c.maxPerClient === null ? "" : String(c.maxPerClient),
  usableIn: c.usableIn,
  active: c.active,
  notes: c.notes,
});

/** Add or edit a discount code. */
export default function DiscountForm({ id }: { id?: string }) {
  const admin = useAdmin();
  const router = useRouter();
  const [f, setF] = useState<Form>(BLANK);
  const [saved, setSaved] = useState<AdminDiscount | null>(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");

  useEffect(() => {
    if (!id) return;
    let live = true;
    fetch("/api/admin/discounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { codes: AdminDiscount[] } | null) => {
        if (!live) return;
        const c = data?.codes.find((x) => x.id === id);
        if (c) {
          setSaved(c);
          setF(toForm(c));
        } else setMissing(true);
        setLoading(false);
      })
      .catch(() => {
        if (live) {
          setMissing(true);
          setLoading(false);
        }
      });
    return () => {
      live = false;
    };
  }, [id]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setError("");
  };

  if (!admin.canSeeHealth) {
    return (
      <div>
        <PageHead
          title='Discount codes'
          back={{ href: "/admin/discount-codes", text: "Discount codes" }}
        />
        <Card>
          <Locked what='Discount codes' />
        </Card>
      </div>
    );
  }
  if (loading || missing) {
    return (
      <div>
        <PageHead
          title={missing ? "Code not found" : "Loading…"}
          back={{ href: "/admin/discount-codes", text: "Discount codes" }}
        />
        {missing && (
          <p className={ui.empty}>This code may have been deleted.</p>
        )}
      </div>
    );
  }

  const events = admin.events.filter((e) => e.saved);
  const value = Number(f.value.replace(/[$,%\s]/g, ""));
  const preview =
    value > 0
      ? ruleLabel(
          ruleFor({
            kind: f.kind,
            percentOff: f.kind === "percent" ? value : null,
            amountOff: f.kind === "amount" ? value : null,
            maxOff:
              f.kind === "percent" && Number(f.maxOff) > 0
                ? Number(f.maxOff)
                : null,
          } as AdminDiscount),
        )
      : "";
  const ready = cleanCode(f.code).length >= 3 && value > 0;

  const save = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        id
          ? `/api/admin/discounts/${encodeURIComponent(id)}`
          : "/api/admin/discounts",
        {
          method: id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(f),
        },
      );
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(
          data?.error ?? "The code couldn't be saved. Please try again.",
        );
        setBusy(false);
        return;
      }
      admin.toast(id ? "Code saved" : `${cleanCode(f.code)} is ready to use`);
      router.push("/admin/discount-codes");
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!id) return;
    setBusy(true);
    setAskError("");
    const res = await fetch(`/api/admin/discounts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      error?: string;
    } | null;
    setBusy(false);
    if (!res?.ok) {
      setAskError(data?.error ?? "That didn't work. Please try again.");
      return;
    }
    setAsking(false);
    admin.toast("Code deleted");
    router.push("/admin/discount-codes");
  };

  const toggleSession = (sid: string) =>
    set(
      "sessionIds",
      f.sessionIds.includes(sid)
        ? f.sessionIds.filter((x) => x !== sid)
        : [...f.sessionIds, sid],
    );

  const status = saved ? statusOf(saved, admin.today) : null;

  return (
    <div>
      <PageHead
        title={id ? `Edit ${saved?.code ?? "code"}` : "New discount code"}
        sub={
          saved
            ? `Used ${saved.uses} time${saved.uses === 1 ? "" : "s"} · ${money(saved.given)} taken off so far`
            : "Clients type it in when they book or buy tickets."
        }
        back={{ href: "/admin/discount-codes", text: "Discount codes" }}
      >
        {status && (
          <span className={`${ui.pill} ${status.tone}`}>{status.label}</span>
        )}
      </PageHead>

      <div className={ui.cols}>
        <div className={ui.stack}>
          <Card title='The code'>
            <div className={ui.fields}>
              <Field
                label='Code'
                hint='What clients type. Letters, numbers and dashes, like SPRING20.'
              >
                <input
                  className={`${ui.input} ${styles.codeInput}`}
                  value={f.code}
                  maxLength={30}
                  onChange={(e) => set("code", cleanCode(e.target.value))}
                  autoComplete='off'
                />
              </Field>
              <Field label='Name (just for you)' hint='Like "Spring promo".'>
                <input
                  className={ui.input}
                  value={f.name}
                  maxLength={120}
                  onChange={(e) => set("name", e.target.value)}
                />
              </Field>
            </div>

            <div className={styles.kinds}>
              {(
                [
                  ["percent", "% off"],
                  ["amount", "$ off"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type='button'
                  className={`${ui.chip} ${f.kind === k ? ui.chipOn : ""}`}
                  onClick={() => set("kind", k)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className={ui.fields}>
              <Field
                label={f.kind === "percent" ? "Percent off" : "Amount off"}
              >
                <span className={ui.prefix}>
                  <span>{f.kind === "percent" ? "%" : "$"}</span>
                  <input
                    className={ui.input}
                    inputMode='decimal'
                    value={f.value}
                    onChange={(e) => set("value", e.target.value)}
                  />
                </span>
              </Field>
              {f.kind === "percent" && (
                <Field
                  label='Up to (optional)'
                  hint='The most it takes off, in dollars.'
                >
                  <span className={ui.prefix}>
                    <span>$</span>
                    <input
                      className={ui.input}
                      inputMode='decimal'
                      value={f.maxOff}
                      onChange={(e) => set("maxOff", e.target.value)}
                    />
                  </span>
                </Field>
              )}
            </div>
            {preview && (
              <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
                Clients see: <span className={ui.strong}>{preview}</span>. For
                sessions, the deposit stays the same and the discount comes off
                what&apos;s due at the visit. At $0, no card is asked for.
              </p>
            )}
          </Card>

          <Card title='Works on'>
            <div className={ui.chips}>
              {(
                [
                  ["both", "Sessions and event tickets"],
                  ["sessions", "Sessions"],
                  ["tickets", "Event tickets"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type='button'
                  className={`${ui.chip} ${f.appliesTo === k ? ui.chipOn : ""}`}
                  onClick={() => set("appliesTo", k)}
                >
                  {label}
                </button>
              ))}
            </div>
            {f.appliesTo !== "tickets" && (
              <div className={styles.group}>
                <p className={styles.groupTitle}>Sessions</p>
                <p className={ui.hint}>
                  Leave them all unticked for every session.
                </p>
                <div className={styles.sessionList}>
                  {SESSIONS.map((s) => (
                    <label key={s.id} className={styles.sessionPick}>
                      <input
                        type='checkbox'
                        checked={f.sessionIds.includes(s.id)}
                        onChange={() => toggleSession(s.id)}
                      />
                      <span>
                        {s.group} · {s.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {f.appliesTo !== "sessions" && (
              <div className={styles.group}>
                <Field label='Event'>
                  <select
                    className={ui.input}
                    value={f.eventId}
                    onChange={(e) => set("eventId", e.target.value)}
                  >
                    <option value=''>
                      Every event that sells tickets here
                    </option>
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title} · {e.longDate}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            )}
          </Card>
        </div>

        <div className={ui.stack}>
          <Card title='Dates'>
            <p className={styles.groupTitle}>When it can be used</p>
            <div className={ui.fields}>
              <DateField
                label='First day'
                value={f.bookFrom}
                onChange={(d) => set("bookFrom", d)}
                optional
                placeholder='Any time'
              />
              <DateField
                label='Last day'
                value={f.bookUntil}
                onChange={(d) => set("bookUntil", d)}
                optional
                placeholder='No end'
              />
            </div>
            <p className={styles.groupTitle} style={{ marginTop: "1.6rem" }}>
              Session or event dates it covers
            </p>
            <div className={ui.fields}>
              <DateField
                label='From'
                value={f.forFrom}
                onChange={(d) => set("forFrom", d)}
                optional
                placeholder='Any date'
              />
              <DateField
                label='Until'
                value={f.forUntil}
                onChange={(d) => set("forUntil", d)}
                optional
                placeholder='Any date'
              />
            </div>
          </Card>

          <Card title='Limits'>
            <div className={ui.fields}>
              <Field
                label='Most uses (optional)'
                hint='In all. Empty is no limit.'
              >
                <input
                  className={ui.input}
                  inputMode='numeric'
                  value={f.maxUses}
                  onChange={(e) =>
                    set("maxUses", e.target.value.replace(/\D/g, ""))
                  }
                />
              </Field>
              <Field
                label='Uses per client (optional)'
                hint='Matched by email.'
              >
                <input
                  className={ui.input}
                  inputMode='numeric'
                  value={f.maxPerClient}
                  onChange={(e) =>
                    set("maxPerClient", e.target.value.replace(/\D/g, ""))
                  }
                />
              </Field>
            </div>
            <div style={{ marginTop: "1.4rem" }}>
              <Toggle
                title='Admin only'
                note='Only you can use it, in Add booking. It never works on the website, so it can be your family code.'
                checked={f.usableIn === "admin"}
                onChange={(on) => set("usableIn", on ? "admin" : "all")}
              />
              <Toggle
                title='On'
                note='Turned off, it stops working straight away.'
                checked={f.active}
                onChange={(on) => set("active", on)}
              />
            </div>
            <Field label='Notes (optional)' wide>
              <textarea
                className={ui.input}
                value={f.notes}
                maxLength={1000}
                onChange={(e) => set("notes", e.target.value)}
              />
            </Field>

            {error && (
              <p className={ui.formError} role='alert'>
                {error}
              </p>
            )}
            <div className={ui.formFoot}>
              <div className={ui.btnRow}>
                <button
                  type='button'
                  className={ui.btn}
                  disabled={!ready || busy}
                  onClick={save}
                >
                  {busy ? "Saving…" : id ? "Save code" : "Make code"}
                </button>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost}`}
                  onClick={() => router.push("/admin/discount-codes")}
                >
                  Never mind
                </button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {saved && saved.uses === 0 && (
        <div className={ui.deleteRow}>
          <button
            type='button'
            className={`${ui.btn} ${ui.danger}`}
            onClick={() => setAsking(true)}
          >
            Delete code
          </button>
        </div>
      )}
      {asking && saved && (
        <ConfirmDialog
          title='Delete this code?'
          confirm='Delete code'
          busy={busy}
          error={askError}
          onConfirm={remove}
          onCancel={() => {
            setAsking(false);
            setAskError("");
          }}
        >
          <p>
            <strong>{saved.code}</strong> stops working and is removed. It
            hasn&apos;t been used yet.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
