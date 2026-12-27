"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  dueNow,
  endOf,
  flagsOf,
  money,
  sessionShort,
  type AdminBooking,
  type BookingStatus,
} from "@/lib/admin/data";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import { IconChevron, IconFlag, IconLock, IconPin, IconVideo } from "./icons";
import { PageHelpButton } from "./Guide/Guide";
import { useAdmin } from "./store";
import ui from "./ui.module.css";

export function PageHead({
  title,
  note,
  sub,
  back,
  children,
}: {
  title: string;
  /** Beside the title, smaller: "(Currently in trash)". */
  note?: string;
  sub?: ReactNode;
  back?: { href: string; text: string };
  children?: ReactNode;
}) {
  return (
    <div>
      {back && (
        <Link href={back.href} className={ui.back}>
          <IconChevron /> {back.text}
        </Link>
      )}
      <div className={ui.head}>
        <div>
          <div className={ui.titleRow}>
            <h1 className={ui.title}>
              {title}
              {note && <span className={ui.titleNote}>{note}</span>}
            </h1>
            <PageHelpButton />
          </div>
          {sub && <p className={ui.sub}>{sub}</p>}
        </div>
        {children && <div className={ui.actions}>{children}</div>}
      </div>
    </div>
  );
}

export function Card({
  title,
  count,
  mark,
  action,
  green,
  order,
  children,
}: {
  title?: string;
  count?: number;
  /** Shown right after the title, e.g. the "needs attention" mark. */
  mark?: ReactNode;
  action?: ReactNode;
  green?: boolean;
  /** Where the card sits once the page's columns stack (with ui.flat). */
  order?: 1 | 2 | 3 | 4 | 5 | 6;
  children: ReactNode;
}) {
  return (
    <section
      className={`${ui.card} ${green ? ui.cardGreen : ""} ${order ? ui[`o${order}`] : ""}`}
    >
      {(title || action) && (
        <div className={ui.cardHead}>
          {title && (
            <h2 className={ui.cardTitle}>
              {title}
              {count ? <span className={ui.count}>{count}</span> : null}
              {mark ? <span className={ui.titleMark}>{mark}</span> : null}
            </h2>
          )}
          {action}
        </div>
      )}
      <div>{children}</div>
    </section>
  );
}

const STATUS: Record<BookingStatus, { text: string; cls: string }> = {
  confirmed: { text: "Confirmed", cls: ui.confirmed },
  completed: { text: "Done", cls: ui.completed },
  cancelled: { text: "Cancelled", cls: ui.cancelled },
  "no-show": { text: "No-show", cls: ui.noshow },
};

export function StatusPill({ status }: { status: BookingStatus }) {
  const s = STATUS[status];
  return <span className={`${ui.pill} ${s.cls}`}>{s.text}</span>;
}

export function Flags({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <span className={ui.flags}>
      {items.map((f) => (
        <span key={f} className={ui.flag}>
          <IconFlag /> {f}
        </span>
      ))}
    </span>
  );
}

/** Shown to the support login in place of health details. */
export function Locked({ what = "Health details" }: { what?: string }) {
  return (
    <p className={ui.locked}>
      <IconLock />
      <span>
        {what} are visible to Dionna only. This login can&apos;t open them.
      </span>
    </p>
  );
}

export function Where({ b }: { b: AdminBooking }) {
  return (
    <span className={ui.where}>
      {b.location === "zoom" ? <IconVideo /> : <IconPin />}
      {b.location === "zoom" ? "Zoom" : "Studio"}
    </span>
  );
}

/** One booking in a list: time, who, what, where, and anything to note. */
export function BookingRow({
  b,
  showDay,
}: {
  b: AdminBooking;
  showDay?: boolean;
}) {
  const { client, canSeeHealth, now } = useAdmin();
  const cl = client(b.clientId);
  const flags = flagsOf(cl);
  const due = dueNow(b, now);
  return (
    <Link href={`/admin/bookings/${b.id}`} className={ui.row}>
      <span className={ui.rowTime}>
        {formatTime(b.start)}
        <small>
          {showDay ? formatDay(b.day) : `to ${formatTime(endOf(b))}`}
        </small>
      </span>
      <span className={ui.rowMain}>
        {/* For a child: the child's name, with the parent under it. */}
        <span className={ui.rowName}>
          {b.child ? b.child.name : (cl?.name ?? "Client")}
          {!b.child && cl?.child && b.sessionId === "babies"
            ? ` · for ${cl.child.name.split(" ")[0]}`
            : ""}
        </span>
        <span className={ui.rowMeta}>
          {b.child && <span>With {cl?.name ?? "a parent"}</span>}
          {sessionShort(b.sessionId)}
          <Where b={b} />
        </span>
      </span>
      <span className={ui.rowEnd}>
        <StatusPill status={b.status} />
        {flags.length > 0 && b.status === "confirmed" && (
          <span className={ui.flag}>
            <IconFlag />
            {canSeeHealth
              ? flags.length === 1
                ? flags[0]
                : `${flags.length} health notes`
              : "Health note"}
          </span>
        )}
        {due > 0 && <span className={ui.owed}>{money(due)} owed</span>}
      </span>
    </Link>
  );
}

export function Toggle({
  title,
  note,
  checked,
  onChange,
}: {
  title: string;
  note?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className={ui.toggle}>
      <span className={ui.toggleText}>
        {title}
        {note && <small>{note}</small>}
      </span>
      <input
        type='checkbox'
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={ui.switch} aria-hidden='true' />
    </label>
  );
}

export function Field({
  label,
  hint,
  wide,
  children,
}: {
  label: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`${ui.field} ${wide ? ui.wide : ""}`}>
      <span className={ui.label}>{label}</span>
      {children}
      {hint && <span className={ui.hint}>{hint}</span>}
    </label>
  );
}
