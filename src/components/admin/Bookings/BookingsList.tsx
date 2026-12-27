"use client";

import Link from "next/link";
import { useState } from "react";
import {
  atMs,
  endOf,
  flagsOf,
  listNames,
  shortDate,
  money,
  owed,
  priceOf,
  sessionShort,
  type AdminBooking,
} from "@/lib/admin/data";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import DataTable, { type Column } from "../DataTable/DataTable";
import tbl from "../DataTable/DataTable.module.css";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import { IconFlag, IconPlus, IconSearch } from "../icons";
import SelectBar from "../Trash/SelectBar";
import { useAdmin } from "../store";
import { Card, PageHead, StatusPill, Where } from "../ui";
import ui from "../ui.module.css";

type Tab = "upcoming" | "past" | "cancelled" | "all";

export default function BookingsList() {
  const admin = useAdmin();
  const { bookings, client, now, canSeeHealth } = admin;
  const [tab, setTab] = useState<Tab>("upcoming");
  const [q, setQ] = useState("");
  // Ticked bookings, and moving them to Trash (the owner's login only).
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState("");

  const isPast = (b: (typeof bookings)[number]) =>
    atMs(b.day, endOf(b)) < now || b.status !== "confirmed";

  const sets: Record<Tab, typeof bookings> = {
    upcoming: bookings.filter((b) => b.status === "confirmed" && !isPast(b)),
    past: bookings.filter((b) => b.status !== "cancelled" && isPast(b)),
    cancelled: bookings.filter((b) => b.status === "cancelled"),
    all: bookings,
  };

  const needle = q.trim().toLowerCase();
  const shown = sets[tab].filter((b) => {
    if (!needle) return true;
    const cl = client(b.clientId);
    return `${cl?.name} ${b.child?.name ?? cl?.child?.name ?? ""} ${sessionShort(b.sessionId)}`
      .toLowerCase()
      .includes(needle);
  });

  const nameOf = (b: AdminBooking) => client(b.clientId)?.name ?? "Client";
  const paidOf = (b: AdminBooking) =>
    b.depositPaid + (b.balance ? priceOf(b) - b.depositPaid : 0);

  const columns: Column<AdminBooking>[] = [
    {
      key: "date",
      phoneOrder: 3,
      label: "Date",
      width: "9rem",
      sort: (b) => `${b.day} ${String(b.start).padStart(4, "0")}`,
      firstDir: "desc",
      cell: (b) => formatDay(b.day),
    },
    {
      key: "time",
      phoneOrder: 4,
      phoneEnd: true,
      label: "Time",
      width: "8rem",
      sort: (b) => b.start,
      cell: (b) => (
        <span className={tbl.two}>
          {formatTime(b.start)}
          <small>to {formatTime(endOf(b))}</small>
        </span>
      ),
    },
    {
      key: "client",
      phoneOrder: 1,
      label: "Client",
      width: "minmax(0, 1.3fr)",
      sort: (b) => nameOf(b).toLowerCase(),
      cell: (b) => {
        const cl = client(b.clientId);
        const flags = flagsOf(cl);
        return (
          <span className={tbl.two}>
            <Link href={`/admin/bookings/${b.id}`}>{nameOf(b)}</Link>
            {(b.child || (cl?.child && b.sessionId === "babies")) && (
              <small>For {(b.child ?? cl?.child)!.name.split(" ")[0]}</small>
            )}
            {flags.length > 0 && b.status === "confirmed" && (
              <span className={`${ui.flag} ${tbl.flagLine}`}>
                <IconFlag />
                {canSeeHealth
                  ? flags.length === 1
                    ? flags[0]
                    : `${flags.length} health notes`
                  : "Health note"}
              </span>
            )}
          </span>
        );
      },
    },
    {
      key: "session",
      phone: "main",
      phoneOrder: 5,
      label: "Session",
      width: "minmax(0, 1.4fr)",
      sort: (b) => sessionShort(b.sessionId),
      cell: (b) => sessionShort(b.sessionId),
    },
    {
      key: "where",
      phoneOrder: 6,
      label: "Where",
      width: "7rem",
      sort: (b) => b.location,
      cell: (b) => <Where b={b} />,
    },
    {
      key: "status",
      phoneOrder: 2,
      phoneEnd: true,
      label: "Status",
      width: "8.5rem",
      sort: (b) => b.status,
      cell: (b) => <StatusPill status={b.status} />,
    },
    {
      key: "paid",
      phoneOrder: 7,
      phoneEnd: true,
      label: "Paid",
      width: "8rem",
      align: "right",
      sort: (b) => owed(b),
      firstDir: "desc",
      cell: (b) => {
        const due = owed(b);
        return (
          <span className={`${tbl.two} ${tbl.end}`}>
            {money(paidOf(b))}
            <small className={due > 0 ? ui.owed : undefined}>
              {due > 0
                ? `${money(due)} due`
                : priceOf(b) === 0
                  ? "No charge"
                  : b.status === "cancelled" || b.status === "no-show"
                    ? "Nothing due"
                    : "Paid in full"}
            </small>
          </span>
        );
      },
    },
  ];

  const TABS: { key: Tab; label: string }[] = [
    { key: "upcoming", label: "Upcoming" },
    { key: "past", label: "Past" },
    { key: "cancelled", label: "Cancelled" },
    { key: "all", label: "All" },
  ];

  const chosen = bookings.filter((b) => picked.has(b.id));
  const comingUp = chosen.filter((b) => b.status === "confirmed" && !isPast(b));
  const paidIn = chosen.reduce((sum, b) => sum + paidOf(b), 0);
  const moveToTrash = async () => {
    setMoving(true);
    setMoveError("");
    const done = await admin.trash({ bookings: chosen.map((b) => b.id) });
    setMoving(false);
    if (!done.ok) {
      setMoveError(done.error);
      return;
    }
    setAsking(false);
    setPicked(new Set());
  };
  const label = (b: AdminBooking) =>
    `${nameOf(b)} · ${shortDate(b.day)}, ${formatTime(b.start)}`;

  return (
    <div>
      <PageHead title='Bookings' sub='Every session, with what it needs.'>
        <Link href='/admin/bookings/new' className={ui.btn}>
          <IconPlus /> Add booking
        </Link>
      </PageHead>

      <div className={ui.bar}>
        <div className={ui.chips}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type='button'
              className={`${ui.chip} ${tab === t.key ? ui.chipOn : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <small>{sets[t.key].length}</small>
            </button>
          ))}
        </div>
        <label className={ui.search}>
          <IconSearch />
          <input
            type='search'
            placeholder='Search by client or session'
            aria-label='Search bookings'
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>

      <div style={{ marginBottom: chosen.length ? "1.6rem" : 0 }}>
        <SelectBar
          count={chosen.length}
          noun={["booking", "bookings"]}
          onClear={() => setPicked(new Set())}
        >
          <button
            type='button'
            className={`${ui.btn} ${ui.danger} ${ui.small}`}
            onClick={() => setAsking(true)}
          >
            Delete
          </button>
        </SelectBar>
      </div>

      <Card>
        <DataTable
          key={tab}
          label='Bookings'
          rows={shown}
          columns={columns}
          rowKey={(b) => b.id}
          rowHref={(b) => `/admin/bookings/${b.id}`}
          // Upcoming reads soonest first; everything else newest first.
          sort={{ key: "date", dir: tab === "upcoming" ? "asc" : "desc" }}
          resetKey={needle}
          empty='No bookings match.'
          noun={["booking", "bookings"]}
          select={
            canSeeHealth
              ? { ids: picked, onChange: setPicked, name: label }
              : undefined
          }
        />
      </Card>

      {asking && chosen.length > 0 && (
        <ConfirmDialog
          title={
            chosen.length === 1
              ? "Move this booking to Trash?"
              : `Move ${chosen.length} bookings to Trash?`
          }
          confirm='Move to Trash'
          busyText='Moving…'
          busy={moving}
          error={moveError}
          onConfirm={moveToTrash}
          onCancel={() => {
            setAsking(false);
            setMoveError("");
          }}
        >
          <p>
            <strong>{listNames(chosen.map(label), 5)}</strong>{" "}
            {chosen.length === 1 ? "moves" : "move"} to Trash, and{" "}
            {chosen.length === 1 ? "its time opens" : "their times open"} up on
            your website. You can restore {chosen.length === 1 ? "it" : "them"}{" "}
            from Trash for 30 days, then{" "}
            {chosen.length === 1 ? "it's" : "they're"} deleted for good.
          </p>
          {comingUp.length > 0 && (
            <p>
              <strong>
                {comingUp.length === 1
                  ? "1 of these is still coming up."
                  : `${comingUp.length} of these are still coming up.`}
              </strong>{" "}
              {comingUp.length === 1 ? "It isn't" : "They aren't"} cancelled or
              refunded, and nobody is emailed.
            </p>
          )}
          {paidIn > 0 && (
            <p>{money(paidIn)} paid for these stays in Payments.</p>
          )}
          <p>The clients stay in Clients.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
