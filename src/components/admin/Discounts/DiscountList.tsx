"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { money, shortDate } from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import {
  ruleLabel,
  type AdminDiscount,
  type DiscountRule,
} from "@/lib/discounts";
import DataTable, { type Column } from "../DataTable/DataTable";
import tbl from "../DataTable/DataTable.module.css";
import { IconPlus } from "../icons";
import { useAdmin } from "../store";
import { Card, Locked, PageHead } from "../ui";
import ui from "../ui.module.css";

/** The rule a code follows, for its label. */
export const ruleFor = (c: AdminDiscount): DiscountRule => ({
  kind: c.kind,
  percentOff: c.percentOff,
  amountOffCents: c.amountOff === null ? null : Math.round(c.amountOff * 100),
  maxOffCents: c.maxOff === null ? null : Math.round(c.maxOff * 100),
});

/** Active, Scheduled, Expired, Used up or Off, today. */
export function statusOf(c: AdminDiscount, today: string) {
  if (!c.active) return { label: "Off", tone: "" };
  if (c.bookUntil && today > c.bookUntil) return { label: "Expired", tone: "" };
  if (c.maxUses && c.uses >= c.maxUses) return { label: "Used up", tone: "" };
  if (c.bookFrom && today < c.bookFrom) {
    return { label: "Scheduled", tone: ui.warn };
  }
  return { label: "Active", tone: ui.completed };
}

const range = (from: string | null, until: string | null) =>
  from && until
    ? `${shortDate(from)} – ${shortDate(until)}`
    : from
      ? `From ${shortDate(from)}`
      : until
        ? `Until ${shortDate(until)}`
        : "Any time";

/** Discount codes: what each takes off, where it works, and how much it
 *  has been used. */
export default function DiscountList() {
  const { canSeeHealth, today, events, deletedEvents } = useAdmin();
  const [codes, setCodes] = useState<AdminDiscount[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/discounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { codes: AdminDiscount[] } | null) => {
        if (!live) return;
        if (data) setCodes(data.codes);
        else setFailed(true);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  if (!canSeeHealth) {
    return (
      <div>
        <PageHead title='Discount codes' />
        <Card>
          <Locked what='Discount codes' />
        </Card>
      </div>
    );
  }

  const eventTitle = (id: string) =>
    [...events, ...deletedEvents].find((e) => e.id === id)?.title ??
    "One event";
  const worksOn = (c: AdminDiscount) => {
    const sessions =
      c.sessionIds.length === 0
        ? "All sessions"
        : c.sessionIds.length === 1
          ? (sessionById(c.sessionIds[0] as never)?.name ?? "1 session")
          : `${c.sessionIds.length} sessions`;
    const tickets = c.eventId ? eventTitle(c.eventId) : "All event tickets";
    return c.appliesTo === "sessions"
      ? sessions
      : c.appliesTo === "tickets"
        ? tickets
        : `${sessions} and ${tickets.toLowerCase().startsWith("all") ? "all event tickets" : tickets}`;
  };

  const columns: Column<AdminDiscount>[] = [
    {
      key: "code",
      label: "Code",
      width: "minmax(0, 1.2fr)",
      phone: "main",
      phoneOrder: 1,
      sort: (c) => c.code,
      cell: (c) => (
        <span className={tbl.two}>
          <Link href={`/admin/discount-codes/${c.id}`}>{c.code}</Link>
          <small>
            {c.name !== c.code ? c.name : ""}
            {c.usableIn === "admin"
              ? `${c.name !== c.code ? " · " : ""}Admin only`
              : ""}
          </small>
        </span>
      ),
    },
    {
      key: "off",
      label: "Discount",
      width: "minmax(0, 0.9fr)",
      phoneOrder: 3,
      sort: (c) => c.percentOff ?? c.amountOff ?? 0,
      cell: (c) => ruleLabel(ruleFor(c)),
    },
    {
      key: "on",
      label: "Works on",
      width: "minmax(0, 1.3fr)",
      phone: "main",
      phoneOrder: 4,
      sort: (c) => c.appliesTo,
      cell: (c) => worksOn(c),
    },
    {
      key: "dates",
      label: "Can be used",
      width: "minmax(0, 1fr)",
      phoneLabel: true,
      phoneOrder: 5,
      sort: (c) => c.bookUntil ?? "9999",
      cell: (c) => range(c.bookFrom, c.bookUntil),
    },
    {
      key: "uses",
      label: "Uses",
      width: "6rem",
      align: "right",
      phoneLabel: true,
      phoneOrder: 6,
      sort: (c) => c.uses,
      firstDir: "desc",
      cell: (c) => (c.maxUses ? `${c.uses} of ${c.maxUses}` : c.uses),
    },
    {
      key: "given",
      label: "Taken off",
      width: "7rem",
      align: "right",
      phoneLabel: true,
      phoneOrder: 7,
      sort: (c) => c.given,
      firstDir: "desc",
      cell: (c) => money(c.given),
    },
    {
      key: "status",
      label: "Status",
      width: "7.5rem",
      phoneOrder: 2,
      phoneEnd: true,
      sort: (c) => statusOf(c, today).label,
      cell: (c) => {
        const s = statusOf(c, today);
        return <span className={`${ui.pill} ${s.tone}`}>{s.label}</span>;
      },
    },
  ];

  return (
    <div>
      <PageHead
        title='Discount codes'
        sub='Codes clients type in when they book a session or buy event tickets.'
      >
        <Link href='/admin/discount-codes/new' className={ui.btn}>
          <IconPlus /> New code
        </Link>
      </PageHead>
      <Card>
        {codes === null ? (
          <p className={ui.muted}>
            {failed
              ? "The codes couldn't be loaded. Refresh to try again."
              : "Loading…"}
          </p>
        ) : (
          <DataTable
            label='Discount codes'
            rows={codes}
            columns={columns}
            rowKey={(c) => c.id}
            rowHref={(c) => `/admin/discount-codes/${c.id}`}
            sort={{ key: "code", dir: "asc" }}
            empty='No codes yet. Make one with New code.'
            noun={["code", "codes"]}
          />
        )}
      </Card>
    </div>
  );
}
