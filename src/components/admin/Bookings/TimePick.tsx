"use client";

import type { TimeChoice } from "@/lib/admin/data";
import { formatTime } from "@/lib/bookingTimes";
import { Field } from "../ui";
import ui from "../ui.module.css";

/** The time picker for Add booking and Move booking. Times clients can
 *  book online come first; any other free time is under Other times, and
 *  picking one says why clients couldn't book it (Dionna still can). */
export default function TimePick({
  label,
  choices,
  value,
  onChange,
  hint,
  day,
}: {
  label: string;
  choices: TimeChoice[];
  value: string;
  onChange: (v: string) => void;
  hint: string;
  /** Picked yet? Without a day there's nothing to choose. */
  day: string;
}) {
  const usual = choices.filter((c) => !c.why);
  const other = choices.filter((c) => c.why);
  const picked = choices.find((c) => String(c.t) === value);
  return (
    <Field label={label} hint={picked?.why ? undefined : hint}>
      <select
        className={ui.input}
        value={value}
        disabled={!day || choices.length === 0}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value=''>
          {day && choices.length === 0
            ? "Nothing free that day"
            : "Choose a time"}
        </option>
        {usual.length > 0 && (
          <optgroup label='Your hours'>
            {usual.map((c) => (
              <option key={c.t} value={c.t}>
                {formatTime(c.t)}
              </option>
            ))}
          </optgroup>
        )}
        {other.length > 0 && (
          <optgroup label='Other times (only you can book these)'>
            {other.map((c) => (
              <option key={c.t} value={c.t}>
                {formatTime(c.t)}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      {picked?.why && (
        <span className={ui.offNote} role='status'>
          {picked.why}. Clients can&apos;t book this time online, but you can.
        </span>
      )}
    </Field>
  );
}
