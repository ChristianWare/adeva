"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import {
  PlacesSession,
  placesKey,
  type PickedPlace,
  type Suggestion,
} from "@/lib/googlePlaces";
import ui from "../ui.module.css";
import pop from "../DateField/DateField.module.css";
import styles from "./AddressField.module.css";

/** An address box that suggests real addresses and places from Google as
 *  you type. Picking one fills in the full address. Without a Google key,
 *  or if Google can't be reached, it's a plain text box. */
export default function AddressField({
  label,
  hint,
  value,
  onChange,
  onPick,
  placeholder,
  invalid,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (address: string) => void;
  /** Called with the details of a picked suggestion. */
  onPick?: (place: PickedPlace) => void;
  placeholder?: string;
  /** Marks the field red: it needs filling in. */
  invalid?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const session = useRef<PlacesSession | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const [list, setList] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const enabled = Boolean(placesKey());

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const search = (text: string) => {
    if (timer.current) clearTimeout(timer.current);
    if (!enabled || text.trim().length < 3) {
      setList([]);
      setOpen(false);
      return;
    }
    // Wait for a short pause in typing before asking Google.
    timer.current = setTimeout(async () => {
      const mine = ++request.current;
      try {
        session.current ??= new PlacesSession();
        const found = await session.current.suggest(text.trim());
        if (mine !== request.current) return;
        setList(found);
        setActive(-1);
        setOpen(found.length > 0);
      } catch (error) {
        if (mine !== request.current) return;
        console.warn("[address search]", error);
        setList([]);
        setOpen(false);
      }
    }, 220);
  };

  const pick = async (s: Suggestion) => {
    setOpen(false);
    request.current += 1;
    onChange([s.main, s.secondary].filter(Boolean).join(", "));
    try {
      const place = await session.current!.pick(s);
      onChange(place.address);
      onPick?.(place);
    } catch (error) {
      console.warn("[address search]", error);
    }
    setList([]);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!open || list.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % list.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + list.length) % list.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(list[active >= 0 ? active : 0]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div className={`${ui.field} ${pop.wrap}`}>
      <label className={ui.label} htmlFor={`${id}-input`}>
        {label}
      </label>
      <input
        id={`${id}-input`}
        className={ui.input}
        aria-invalid={invalid || undefined}
        value={value}
        placeholder={placeholder}
        autoComplete='off'
        role={enabled ? "combobox" : undefined}
        aria-autocomplete={enabled ? "list" : undefined}
        aria-expanded={enabled ? open : undefined}
        aria-controls={enabled ? listId : undefined}
        aria-activedescendant={
          open && active >= 0 ? `${listId}-${active}` : undefined
        }
        onChange={(e) => {
          onChange(e.target.value);
          search(e.target.value);
        }}
        onKeyDown={onKey}
        onBlur={() => setOpen(false)}
        onFocus={() => list.length > 0 && setOpen(true)}
      />
      {hint && <span className={ui.hint}>{hint}</span>}

      {open && (
        <div className={styles.menu}>
          <ul id={listId} role='listbox' className={styles.list}>
            {list.map((s, i) => (
              <li
                key={`${s.main}-${s.secondary}-${i}`}
                id={`${listId}-${i}`}
                role='option'
                aria-selected={i === active}
                className={styles.item}
                // Picking must happen before the input loses focus.
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(s);
                }}
                onMouseEnter={() => setActive(i)}
              >
                <span className={styles.main}>{s.main}</span>
                {s.secondary && (
                  <span className={styles.secondary}>{s.secondary}</span>
                )}
              </li>
            ))}
          </ul>
          <p className={styles.foot}>Powered by Google</p>
        </div>
      )}
    </div>
  );
}
