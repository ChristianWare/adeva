"use client";

import { useState } from "react";
import type { DiscountRule } from "@/lib/discounts";
import styles from "./DiscountCodeField.module.css";

/** A code that works here: what it is, what it takes off, and what it
 *  was checked for (a change there means checking it again). */
export type AppliedCode = {
  code: string;
  label: string;
  rule: DiscountRule;
  key: string;
};

/** "Have a discount code?" on the booking page and at ticket checkout.
 *  The code is checked by the site (api/discount), and again when paying. */
export default function DiscountCodeField({
  applied,
  checkFor,
  onApply,
  onRemove,
}: {
  applied: AppliedCode | null;
  /** What it's for: a session on a day, or tickets for an event. */
  checkFor: {
    key: string;
    kind: "session" | "tickets";
    sessionId?: string;
    eventId?: string;
    day: string;
    email?: string;
    /** From the admin's Add booking: admin-only codes work. */
    admin?: boolean;
  };
  onApply: (code: AppliedCode) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const apply = async () => {
    if (!typed.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...checkFor, code: typed }),
      });
      const data = (await res.json().catch(() => null)) as {
        code?: string;
        label?: string;
        rule?: DiscountRule;
        error?: string;
      } | null;
      if (!res.ok || !data?.code || !data.rule) {
        setError(
          data?.error ?? "That code couldn't be checked. Please try again.",
        );
      } else {
        onApply({
          code: data.code,
          label: data.label ?? "",
          rule: data.rule,
          key: checkFor.key,
        });
        setTyped("");
        setOpen(false);
      }
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
    }
    setBusy(false);
  };

  if (applied) {
    return (
      <div className={styles.applied} role='status'>
        <span className={styles.tag}>{applied.code}</span>
        <span className={styles.label}>{applied.label}</span>
        <button type='button' className={styles.link} onClick={onRemove}>
          Remove
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type='button'
        className={styles.link}
        onClick={() => setOpen(true)}
      >
        Have a discount code?
      </button>
    );
  }

  return (
    <div className={styles.box}>
      <label className={styles.field}>
        <span className={styles.fieldLabel}>Discount code</span>
        <span className={styles.row}>
          <input
            className={styles.input}
            value={typed}
            autoCapitalize='characters'
            autoComplete='off'
            spellCheck={false}
            maxLength={30}
            onChange={(e) => {
              setTyped(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void apply();
              }
            }}
          />
          <button
            type='button'
            className={styles.apply}
            disabled={!typed.trim() || busy}
            onClick={apply}
          >
            {busy ? "Checking…" : "Apply"}
          </button>
        </span>
      </label>
      {error && (
        <p className={styles.error} role='alert'>
          {error}
        </p>
      )}
    </div>
  );
}
