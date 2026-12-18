"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  centsOff,
  cleanCode,
  ruleLabel,
  type AdminDiscount,
  type DiscountRule,
} from "@/lib/discounts";
import { ruleFor, statusOf } from "../Discounts/DiscountList";
import { useAdmin } from "../store";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

/** A code typed on a new event: it's saved once the event is. */
export type NewEventCode = {
  code: string;
  kind: "percent" | "amount";
  value: string;
};

/** What a new code sends to /api/admin/discounts: tickets for this event
 *  only, usable on the website. */
export const codeBody = (c: NewEventCode, eventId: string, title: string) => ({
  code: c.code,
  name: `${title.trim() || "Event"} tickets`.slice(0, 120),
  kind: c.kind,
  value: c.value,
  appliesTo: "tickets",
  eventId,
  usableIn: "all",
});

/** Saves the codes typed on a new event, once it has an id. Returns the
 *  codes that didn't save, with why. */
export async function saveNewCodes(
  codes: NewEventCode[],
  eventId: string,
  title: string,
) {
  const failed: string[] = [];
  for (const c of codes) {
    const res = await fetch("/api/admin/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(codeBody(c, eventId, title)),
    }).catch(() => null);
    if (!res?.ok) {
      const data = (await res?.json().catch(() => null)) as {
        error?: string;
      } | null;
      failed.push(`${c.code}: ${data?.error ?? "couldn't be saved"}`);
    }
  }
  return failed;
}

const ruleOfNew = (c: NewEventCode): DiscountRule => {
  const n = Number(c.value.replace(/[$,%\s]/g, ""));
  return {
    kind: c.kind,
    percentOff: c.kind === "percent" ? n : null,
    amountOffCents: c.kind === "amount" ? Math.round(n * 100) : null,
    maxOffCents: null,
  };
};

const money = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

/** The ticket price in cents, or 0 when it's empty or not a number. */
const priceCents = (price: string) => {
  const n = Number(price.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
};

/** "A $75 ticket comes to $67.50." */
const after = (rule: DiscountRule, cents: number) =>
  cents > 0
    ? `A ${money(cents)} ticket comes to ${money(cents - centsOff(rule, cents))}.`
    : "";

/** Discount codes for an event's tickets, next to the ticket price: the
 *  codes made for this event, any that work on every event, and a quick
 *  way to add one. On a new event the codes wait until it's saved. */
export default function EventCodes({
  eventId,
  title,
  price,
  pending,
  onPending,
}: {
  eventId?: string;
  title: string;
  price: string;
  pending: NewEventCode[];
  onPending: (codes: NewEventCode[]) => void;
}) {
  const { canSeeHealth: owner, today, toast } = useAdmin();
  const [codes, setCodes] = useState<AdminDiscount[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<NewEventCode>({
    code: "",
    kind: "percent",
    value: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch("/api/admin/discounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { codes?: AdminDiscount[] } | null) => setCodes(d?.codes ?? []))
      .catch(() => setCodes([]));

  useEffect(() => {
    if (owner) load();
  }, [owner]);

  if (!owner) return null;

  const cents = priceCents(price);
  const mine = (codes ?? []).filter((c) => eventId && c.eventId === eventId);
  const everyEvent = (codes ?? []).filter(
    (c) =>
      !c.eventId &&
      c.appliesTo !== "sessions" &&
      c.usableIn === "all" &&
      statusOf(c, today).label === "Active",
  );

  const check = (): string => {
    const code = cleanCode(draft.code);
    if (code.length < 3) return "Give the code at least 3 letters or numbers.";
    const taken =
      (codes ?? []).some((c) => c.code === code) ||
      pending.some((c) => c.code === code);
    if (taken) return "There's already a code with that name.";
    const n = Number(draft.value.replace(/[$,%\s]/g, ""));
    if (!draft.value.trim() || !Number.isFinite(n) || n <= 0) {
      return draft.kind === "percent"
        ? "Enter how many percent it takes off."
        : "Enter how much it takes off.";
    }
    if (draft.kind === "percent" && (n > 100 || !Number.isInteger(n))) {
      return "Use a whole percent from 1 to 100.";
    }
    return "";
  };

  const close = () => {
    setAdding(false);
    setError("");
    setDraft({ code: "", kind: "percent", value: "" });
  };

  const add = async () => {
    const problem = check();
    if (problem) {
      setError(problem);
      return;
    }
    const code = { ...draft, code: cleanCode(draft.code) };
    if (!eventId) {
      onPending([...pending, code]);
      close();
      return;
    }
    setBusy(true);
    const failed = await saveNewCodes([code], eventId, title);
    setBusy(false);
    if (failed.length) {
      setError(failed[0].replace(/^[^:]+: /, ""));
      return;
    }
    toast(`${code.code} added`);
    close();
    load();
  };

  const turn = async (c: AdminDiscount) => {
    const res = await fetch(
      `/api/admin/discounts/${encodeURIComponent(c.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !c.active }),
      },
    ).catch(() => null);
    if (!res?.ok) {
      toast("That didn't work just now. Please try again.", "error");
      return;
    }
    toast(c.active ? `${c.code} turned off` : `${c.code} turned on`);
    load();
  };

  return (
    <div className={`${ui.field} ${ui.wide} ${styles.codes}`}>
      <span className={ui.label}>Discount codes</span>
      <span className={ui.hint}>
        People type the code when they buy tickets. It comes off the ticket
        price.
      </span>

      {(mine.length > 0 || pending.length > 0) && (
        <ul className={styles.codeList}>
          {mine.map((c) => {
            const status = statusOf(c, today);
            return (
              <li key={c.id} className={styles.codeRow}>
                <span className={styles.codeName}>{c.code}</span>
                <span className={styles.codeRule}>
                  {ruleLabel(ruleFor(c))}
                  {status.label !== "Active" && (
                    <span className={`${ui.pill} ${status.tone}`}>
                      {status.label}
                    </span>
                  )}
                  <small>{after(ruleFor(c), cents)}</small>
                </span>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                  onClick={() => turn(c)}
                >
                  {c.active ? "Turn off" : "Turn on"}
                </button>
              </li>
            );
          })}
          {pending.map((c) => (
            <li key={c.code} className={styles.codeRow}>
              <span className={styles.codeName}>{c.code}</span>
              <span className={styles.codeRule}>
                {ruleLabel(ruleOfNew(c))}
                <small>
                  {[after(ruleOfNew(c), cents), "Saves with the event."]
                    .filter(Boolean)
                    .join(" ")}
                </small>
              </span>
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                onClick={() =>
                  onPending(pending.filter((p) => p.code !== c.code))
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <div className={styles.codeAdd}>
          <div className={styles.codeKinds}>
            {(
              [
                ["percent", "% off"],
                ["amount", "$ off"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type='button'
                className={`${ui.chip} ${draft.kind === k ? ui.chipOn : ""}`}
                onClick={() => {
                  setDraft((d) => ({ ...d, kind: k }));
                  setError("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className={styles.codeInputs}>
            <input
              className={`${ui.input} ${styles.codeType}`}
              aria-label='Code'
              placeholder='Code, like FRIENDS10'
              value={draft.code}
              maxLength={30}
              autoComplete='off'
              autoFocus
              onChange={(e) => {
                setDraft((d) => ({ ...d, code: cleanCode(e.target.value) }));
                setError("");
              }}
            />
            <span className={ui.prefix}>
              <span>{draft.kind === "percent" ? "%" : "$"}</span>
              <input
                className={ui.input}
                aria-label={
                  draft.kind === "percent" ? "Percent off" : "Amount off"
                }
                inputMode='decimal'
                placeholder={draft.kind === "percent" ? "10" : "5"}
                value={draft.value}
                onChange={(e) => {
                  setDraft((d) => ({ ...d, value: e.target.value }));
                  setError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    add();
                  }
                }}
              />
            </span>
          </div>
          {error && (
            <p className={styles.formError} role='alert'>
              {error}
            </p>
          )}
          <div className={ui.btnRow}>
            <button
              type='button'
              className={`${ui.btn} ${ui.small}`}
              onClick={add}
              disabled={busy}
            >
              {busy ? "Adding…" : "Add code"}
            </button>
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
              onClick={close}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div>
          <button
            type='button'
            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            onClick={() => setAdding(true)}
          >
            + Add a code
          </button>
        </div>
      )}

      {everyEvent.length > 0 && (
        <span className={ui.hint}>
          Also works here: {everyEvent.map((c) => c.code).join(", ")} (set for
          every event).
        </span>
      )}
      <span className={ui.hint}>
        Dates, limits and more are on the{" "}
        <Link href='/admin/discount-codes' className={ui.link}>
          Discount codes
        </Link>{" "}
        page.
      </span>
    </div>
  );
}
