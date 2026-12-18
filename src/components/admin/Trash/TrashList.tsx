"use client";

import Link from "next/link";
import { useState } from "react";
import {
  goneOn,
  KEEP_DELETED_DAYS,
  listNames,
  sessionShort,
  shortDate,
} from "@/lib/admin/data";
import { formatTime, todayAZ } from "@/lib/bookingTimes";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import DataTable, { type Column } from "../DataTable/DataTable";
import tbl from "../DataTable/DataTable.module.css";
import { IconSearch } from "../icons";
import { useAdmin, type TrashIds } from "../store";
import { Card, Locked, PageHead } from "../ui";
import ui from "../ui.module.css";
import SelectBar from "./SelectBar";
import styles from "./Trash.module.css";

type Kind = "booking" | "client" | "event";
type Tab = "all" | Kind;

type Item = {
  key: string;
  kind: Kind;
  id: string;
  name: string;
  detail: string;
  deletedAt: string;
  href: string;
};

const KINDS: Record<Kind, string> = {
  booking: "Booking",
  client: "Client",
  event: "Event",
};

/** Trash: the bookings, clients and events Dionna deleted, for 30 days.
 *  Open one to see it as it was; tick some to restore them or delete
 *  them for good. */
export default function TrashList() {
  const admin = useAdmin();
  const { deletedBookings, deletedClients, deletedEvents, client } = admin;
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState<"restore" | "forever" | "empty" | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!admin.canSeeHealth) {
    return (
      <div>
        <PageHead title='Trash' />
        <Card>
          <Locked what='Deleted bookings, clients and events' />
        </Card>
      </div>
    );
  }

  const items: Item[] = [
    ...deletedBookings.map((b): Item => {
      const cl = client(b.clientId);
      const withClient = cl?.deletedAt && cl.deletedAt === b.deletedAt;
      return {
        key: `b-${b.id}`,
        kind: "booking",
        id: b.id,
        name: cl?.name ?? "Client",
        detail: `${sessionShort(b.sessionId)} · ${shortDate(b.day, true)}, ${formatTime(b.start)}${withClient ? " · with the client" : ""}`,
        deletedAt: b.deletedAt!,
        href: `/admin/bookings/${b.id}`,
      };
    }),
    ...deletedClients.map((c): Item => {
      const n = deletedBookings.filter((b) => b.clientId === c.id).length;
      return {
        key: `c-${c.id}`,
        kind: "client",
        id: c.id,
        name: c.name,
        detail: [
          c.email || c.phone,
          n ? `${n} booking${n === 1 ? "" : "s"}` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        deletedAt: c.deletedAt!,
        href: `/admin/clients/${c.id}`,
      };
    }),
    ...deletedEvents.map((e): Item => ({
      key: `e-${e.id}`,
      kind: "event",
      id: e.id,
      name: e.title,
      detail: e.longDate,
      deletedAt: e.deletedAt!,
      href: `/admin/events/${encodeURIComponent(e.id)}`,
    })),
  ];

  const counts: Record<Tab, number> = {
    all: items.length,
    booking: items.filter((i) => i.kind === "booking").length,
    client: items.filter((i) => i.kind === "client").length,
    event: items.filter((i) => i.kind === "event").length,
  };
  const needle = q.trim().toLowerCase();
  const shown = items.filter(
    (i) =>
      (tab === "all" || i.kind === tab) &&
      `${i.name} ${i.detail}`.toLowerCase().includes(needle),
  );

  const chosen = items.filter((i) => picked.has(i.key));
  const idsOf = (list: Item[]): TrashIds => ({
    bookings: list.filter((i) => i.kind === "booking").map((i) => i.id),
    clients: list.filter((i) => i.kind === "client").map((i) => i.id),
    events: list.filter((i) => i.kind === "event").map((i) => i.id),
  });
  const names = listNames(
    chosen.map((i) => (i.kind === "booking" ? `${i.name}'s booking` : i.name)),
    5,
  );

  const close = () => {
    setAsking(null);
    setError("");
  };
  const go = async () => {
    if (!asking) return;
    setBusy(true);
    setError("");
    const done =
      asking === "empty"
        ? await admin.emptyTrash()
        : asking === "restore"
          ? await admin.restore(idsOf(chosen))
          : await admin.deleteForGood(idsOf(chosen));
    setBusy(false);
    if (!done.ok) {
      setError(done.error);
      return;
    }
    setAsking(null);
    setPicked(new Set());
  };

  const columns: Column<Item>[] = [
    {
      key: "name",
      label: "Item",
      width: "minmax(0, 2fr)",
      phone: "main",
      phoneOrder: 1,
      sort: (i) => i.name.toLowerCase(),
      cell: (i) => (
        <span className={tbl.two}>
          <Link href={i.href}>{i.name}</Link>
          <small>{i.detail}</small>
        </span>
      ),
    },
    {
      key: "kind",
      label: "Type",
      width: "7rem",
      phoneOrder: 2,
      sort: (i) => i.kind,
      cell: (i) => <span className={styles.kind}>{KINDS[i.kind]}</span>,
    },
    {
      key: "on",
      label: "Moved to Trash",
      width: "minmax(0, 0.8fr)",
      phoneLabel: true,
      phoneOrder: 3,
      sort: (i) => i.deletedAt,
      firstDir: "desc",
      cell: (i) => shortDate(todayAZ(new Date(i.deletedAt))),
    },
    {
      key: "gone",
      label: "Gone for good",
      width: "minmax(0, 0.8fr)",
      phoneLabel: true,
      phoneOrder: 4,
      phoneEnd: true,
      sort: (i) => goneOn(i.deletedAt),
      cell: (i) => shortDate(goneOn(i.deletedAt)),
    },
  ];

  const TABS: { key: Tab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "booking", label: "Bookings" },
    { key: "client", label: "Clients" },
    { key: "event", label: "Events" },
  ];

  return (
    <div>
      <PageHead
        title='Trash'
        sub={`Deleted bookings, clients and events wait here for ${KEEP_DELETED_DAYS} days, then they're deleted for good.`}
      >
        {items.length > 0 && (
          <button
            type='button'
            className={`${ui.btn} ${ui.ghost}`}
            onClick={() => setAsking("empty")}
          >
            Empty trash
          </button>
        )}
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
              <small>{counts[t.key]}</small>
            </button>
          ))}
        </div>
        <label className={ui.search}>
          <IconSearch />
          <input
            type='search'
            placeholder='Search Trash'
            aria-label='Search Trash'
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>

      <div style={{ marginBottom: chosen.length ? "1.6rem" : 0 }}>
        <SelectBar
          count={chosen.length}
          noun={["item", "items"]}
          onClear={() => setPicked(new Set())}
        >
          <button
            type='button'
            className={`${ui.btn} ${ui.small} ${styles.onDark}`}
            onClick={() => setAsking("restore")}
          >
            Restore
          </button>
          <button
            type='button'
            className={`${ui.btn} ${ui.danger} ${ui.small}`}
            onClick={() => setAsking("forever")}
          >
            Delete for good
          </button>
        </SelectBar>
      </div>

      <Card>
        <DataTable
          key={tab}
          label='Trash'
          rows={shown}
          columns={columns}
          rowKey={(i) => i.key}
          rowHref={(i) => i.href}
          sort={{ key: "on", dir: "desc" }}
          resetKey={needle}
          empty={
            items.length === 0
              ? `Trash is empty. Bookings, clients and events you delete wait here for ${KEEP_DELETED_DAYS} days.`
              : "Nothing in Trash matches."
          }
          noun={["item", "items"]}
          select={{ ids: picked, onChange: setPicked, name: (i) => i.name }}
        />
      </Card>

      {asking === "restore" && chosen.length > 0 && (
        <ConfirmDialog
          title={
            chosen.length === 1
              ? "Restore this?"
              : `Restore ${chosen.length} items?`
          }
          confirm='Restore'
          cancel='Not now'
          busyText='Restoring…'
          safe
          busy={busy}
          error={error}
          onConfirm={go}
          onCancel={close}
        >
          <p>
            <strong>{names}</strong> {chosen.length === 1 ? "comes" : "come"}{" "}
            out of Trash.
          </p>
          <ul className={styles.list}>
            {chosen.some((i) => i.kind === "client") && (
              <li>Clients come back with the bookings that went with them.</li>
            )}
            {chosen.some((i) => i.kind === "booking") && (
              <li>
                Bookings go back at the same time, if that time is still free.
              </li>
            )}
            {chosen.some((i) => i.kind === "event") && (
              <li>
                Events come back as drafts, off the site until you publish them.
              </li>
            )}
          </ul>
          <p>Nobody is emailed.</p>
        </ConfirmDialog>
      )}

      {asking === "forever" && chosen.length > 0 && (
        <ConfirmDialog
          title={
            chosen.length === 1
              ? "Delete this for good?"
              : `Delete ${chosen.length} items for good?`
          }
          confirm='Delete for good'
          busy={busy}
          error={error}
          onConfirm={go}
          onCancel={close}
        >
          <p>
            <strong>{names}</strong> can&apos;t be restored after this.
          </p>
          {chosen.some((i) => i.kind !== "booking") && (
            <ul className={styles.list}>
              {chosen.some((i) => i.kind === "client") && (
                <li>Clients go with all their bookings and signed forms.</li>
              )}
              {chosen.some((i) => i.kind === "event") && (
                <li>Events go with their list of who&apos;s coming.</li>
              )}
            </ul>
          )}
          <p>
            Any money paid stays in Payments and your accountant&apos;s
            spreadsheet.
          </p>
        </ConfirmDialog>
      )}

      {asking === "empty" && (
        <ConfirmDialog
          title='Empty the trash?'
          confirm='Empty trash'
          busy={busy}
          error={error}
          onConfirm={go}
          onCancel={close}
        >
          <p>
            <strong>
              Everything in Trash ({items.length}{" "}
              {items.length === 1 ? "item" : "items"})
            </strong>{" "}
            is deleted for good, and can&apos;t be restored.
          </p>
          <p>
            Any money paid stays in Payments and your accountant&apos;s
            spreadsheet.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
