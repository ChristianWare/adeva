"use client";

import { useId, useState } from "react";
import { pad } from "@/lib/bookingTimes";
import styles from "@/components/BookPage/BookWizard/BookWizard.module.css";

/** The booking form's inputs, shared by the booking tool and the intake
 *  form page, so both look the same. */

/* ---------- A labelled input ---------- */
export function Field({
  label,
  value,
  onChange,
  type = "text",
  wide,
  optional,
  textarea,
  signature,
  invalid,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  wide?: boolean;
  optional?: boolean;
  textarea?: boolean;
  signature?: boolean;
  /** Still needed after a Continue: rings the box in pulsing red. */
  invalid?: boolean;
  autoComplete?: string;
  inputMode?: "numeric" | "text" | "tel";
  placeholder?: string;
}) {
  return (
    <label className={`${styles.field} ${wide ? styles.wide : ""}`}>
      <span className={styles.label}>{label}</span>
      {textarea ? (
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
        />
      ) : (
        <input
          className={`${styles.input} ${signature ? styles.signature : ""} ${invalid ? styles.inputMissing : ""}`}
          type={type}
          value={value}
          required={!optional}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          {...rest}
        />
      )}
    </label>
  );
}

/* ---------- A date of birth, as month, day and year menus ---------- */
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const daysIn = (month: number, year: number) =>
  new Date(year || 2000, month, 0).getDate();

/** Three menus that add up to one YYYY-MM-DD value, the same format the
 *  date box gave. The value is only passed up once all three are picked;
 *  until then it's "", so the step still counts it as missing. `years` is
 *  how many years back the Year menu goes, newest first. */
export function DateSelect({
  label,
  value,
  onChange,
  invalid,
  years = 100,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  years?: number;
}) {
  const id = useId();
  const [y0, m0, d0] = value ? value.split("-").map(Number) : [0, 0, 0];
  const [parts, setParts] = useState({ m: m0, d: d0, y: y0 });
  const thisYear = new Date().getFullYear();
  const maxDay = daysIn(parts.m || 1, parts.y);

  const pick = (key: "m" | "d" | "y", v: number) => {
    const next = { ...parts, [key]: v };
    // A day past the end of the new month (Feb 30) is cleared.
    if (next.d > daysIn(next.m || 1, next.y)) next.d = 0;
    setParts(next);
    onChange(
      next.m && next.d && next.y
        ? `${next.y}-${pad(next.m)}-${pad(next.d)}`
        : "",
    );
  };

  const cls = `${styles.input} ${styles.select} ${invalid ? styles.inputMissing : ""}`;

  return (
    <div className={styles.field} role='group' aria-labelledby={id}>
      <span id={id} className={styles.label}>
        {label}
      </span>
      <div className={styles.dateRow}>
        <select
          className={cls}
          value={parts.m || ""}
          onChange={(e) => pick("m", Number(e.target.value))}
          aria-label='Month'
          aria-invalid={invalid || undefined}
          required
        >
          <option value='' disabled>
            Month
          </option>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select
          className={cls}
          value={parts.d || ""}
          onChange={(e) => pick("d", Number(e.target.value))}
          aria-label='Day'
          aria-invalid={invalid || undefined}
          required
        >
          <option value='' disabled>
            Day
          </option>
          {Array.from({ length: maxDay }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
        <select
          className={cls}
          value={parts.y || ""}
          onChange={(e) => pick("y", Number(e.target.value))}
          aria-label='Year'
          aria-invalid={invalid || undefined}
          required
        >
          <option value='' disabled>
            Year
          </option>
          {Array.from({ length: years }, (_, i) => thisYear - i).map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
