import "server-only";
import type { Prisma } from "@prisma/client";
import { sessionShort } from "@/lib/admin/data";
import type { SessionId } from "@/lib/bookingConfig";
import type { BookingChange } from "@/lib/bookingChanges";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import { db } from "@/lib/db";
import {
  KEEP_HISTORY_DAYS,
  type HistoryArea,
  type HistoryEntry,
  type HistoryPage,
} from "@/lib/historyShared";

/** Change history: who changed what in the admin (the admin's routes call
 *  `record` after a change is saved). Nothing a client does on the
 *  website is recorded here, and no health details are written down. */

type Who = { id: string; name: string };

export type Change = {
  area: HistoryArea;
  targetId?: string | null;
  label: string;
  action: string;
};

/** Writes changes down. Never throws: a change that saved stays saved,
 *  even if its history can't be written. */
export async function record(me: Who, changes: Change | Change[]) {
  const list = Array.isArray(changes) ? changes : [changes];
  if (!list.length) return;
  try {
    await db.activity.createMany({
      data: list.map((c) => ({
        adminId: me.id,
        who: me.name,
        area: c.area,
        targetId: c.targetId ?? null,
        label: c.label.slice(0, 200),
        action: c.action.slice(0, 300),
      })),
    });
  } catch (error) {
    console.warn("[history]", error);
  }
}

// ---------- What a change was about ----------

/** "Jane Doe · Biomagnetic · First session · Thu, Dec 31" */
export async function bookingLabels(ids: string[]) {
  const rows = ids.length
    ? await db.booking.findMany({
        where: { id: { in: ids } },
        include: { client: { select: { name: true } } },
      })
    : [];
  return new Map(
    rows.map((b) => [
      b.id,
      `${b.client.name} · ${sessionShort(b.sessionId as SessionId) ?? "Session"} · ${formatDay(b.day)}`,
    ]),
  );
}

export async function clientLabels(ids: string[]) {
  const rows = ids.length
    ? await db.client.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true },
      })
    : [];
  return new Map(rows.map((c) => [c.id, c.name]));
}

export async function eventLabels(ids: string[]) {
  const rows = ids.length
    ? await db.event.findMany({
        where: { id: { in: ids } },
        select: { id: true, title: true },
      })
    : [];
  return new Map(rows.map((e) => [e.id, e.title]));
}

export const bookingLabel = async (id: string) =>
  (await bookingLabels([id])).get(id) ?? "A booking";
export const clientLabel = async (id: string) =>
  (await clientLabels([id])).get(id) ?? "A client";
export const eventLabel = async (id: string) =>
  (await eventLabels([id])).get(id) ?? "An event";

// ---------- Saying what was done ----------

/** A change on a booking's page, in a few words. Private notes and
 *  health details are never copied in. */
export function bookingChangeText(
  c: BookingChange,
  r: { emailed?: boolean; refunded?: number; priceWas?: number },
) {
  let text: string;
  switch (c.action) {
    case "status":
      text = {
        completed: "Marked done",
        "no-show": "Marked no-show",
        cancelled: "Cancelled",
        confirmed: "Set back to booked",
      }[c.status];
      if (r.refunded) text += ` and refunded $${r.refunded}`;
      break;
    case "reschedule":
      text = `Moved to ${formatDay(c.day)} at ${formatTime(c.time)}`;
      break;
    case "balance":
      text = `Marked the balance paid (${c.method})`;
      break;
    case "reviewed":
      text = "Marked the health notes reviewed";
      break;
    case "note":
      text = "Changed the private note";
      break;
    case "child":
      text =
        c.child && c.child !== "bad-dob"
          ? `Set who it's for: ${c.child.name}`
          : "Set it as for the client, not a child";
      break;
    case "price":
      text =
        (r.priceWas === undefined
          ? `Changed the price to $${c.price}`
          : `Changed the price from $${r.priceWas} to $${c.price}`) +
        (c.reason ? ` · ${c.reason}` : "");
      break;
  }
  return r.emailed ? `${text} · emailed the client` : text;
}

/** "Changed the name from Tina to Tina Morales", "Added the email …",
 *  "Turned on Biomagnetic follow-ups". */
export function detailChangeText(c: {
  field: string;
  from: string;
  to: string;
}) {
  if (c.field === "follow-ups") {
    return `Turned ${c.to} Biomagnetic follow-ups (had a first session before)`;
  }
  if (!c.from) return `Added the ${c.field} ${c.to}`;
  if (!c.to) return `Removed the ${c.field} ${c.from}`;
  return `Changed the ${c.field} from ${c.from} to ${c.to}`;
}

/** "deposit", "full price" or "balance". */
export const payKindText = (kind: string) =>
  kind === "full" ? "full price" : kind;

/** "Thu, Dec 24" or "Dec 24 – Jan 2" (time off). */
export const daysText = (from: string, to: string) =>
  from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;

/** Settings fields, as the Settings page names them. */
export const SITE_FIELDS: Record<string, string> = {
  phone: "text line",
  email: "email",
  area: "studio area",
  policy: "booking policy",
  fullPolicy: "full policy",
  ticketPolicy: "ticket policy",
  prepSteps: "before-your-session steps",
  prepBring: "what to bring",
  prepSkip: "what to skip",
  beforeHeading: "About page heading",
  beforeFacts: "About page facts",
  beforeText: "About page paragraph",
};

export const REMINDER_NAMES: Record<string, string> = {
  soon: "3 days before",
  tomorrow: "the day before",
  thankYou: "the day after",
};

/** "a", "a and b", "a, b and c" */
export const listText = (items: string[]) =>
  items.length < 2
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

// ---------- Reading it back ----------

const SETTINGS_PAGES: Record<string, string> = {
  hours: "/admin/hours",
  settings: "/admin/settings",
};

const PAGE = 50;

/** One page of history, newest first. `area` and `targetId` narrow it to
 *  one thing (the History card on a booking, client or event). */
export async function readHistory(q: {
  area?: string | null;
  targetId?: string | null;
  adminId?: string | null;
  before?: string | null;
  limit?: number;
}): Promise<HistoryPage> {
  const limit = Math.min(Math.max(q.limit ?? PAGE, 1), 200);
  // The last entry shown, as "time|id": changes saved together share a
  // time, so the id breaks the tie.
  const [beforeAt, beforeId] = (q.before ?? "").split("|");
  const before = beforeAt ? new Date(beforeAt) : null;
  const after: Prisma.ActivityWhereInput =
    before && !Number.isNaN(before.getTime())
      ? {
          OR: [
            { at: { lt: before } },
            ...(beforeId ? [{ at: before, id: { lt: beforeId } }] : []),
          ],
        }
      : {};
  const where: Prisma.ActivityWhereInput = {
    ...(q.area ? { area: q.area } : {}),
    ...(q.targetId ? { targetId: q.targetId } : {}),
    ...(q.adminId ? { adminId: q.adminId } : {}),
    ...after,
  };
  const [rows, people] = await Promise.all([
    db.activity.findMany({
      where,
      orderBy: [{ at: "desc" }, { id: "desc" }],
      take: limit + 1,
    }),
    db.activity.groupBy({
      by: ["adminId", "who"],
      where: { adminId: { not: null } },
    }),
  ]);
  const page = rows.slice(0, limit);

  // Links only to what's still there.
  const ids = (area: string) => [
    ...new Set(
      page.filter((r) => r.area === area && r.targetId).map((r) => r.targetId!),
    ),
  ];
  const [bookings, clients, events, codes] = await Promise.all([
    db.booking.findMany({
      where: { id: { in: ids("booking") } },
      select: { id: true },
    }),
    db.client.findMany({
      where: { id: { in: ids("client") } },
      select: { id: true },
    }),
    db.event.findMany({
      where: { id: { in: ids("event") } },
      select: { id: true },
    }),
    db.discountCode.findMany({
      where: { id: { in: ids("discount") } },
      select: { id: true },
    }),
  ]);
  const there = new Set(
    [...bookings, ...clients, ...events, ...codes].map((x) => x.id),
  );
  const hrefOf = (area: string, id: string | null): string | null => {
    if (!id) return null;
    if (area === "settings") return SETTINGS_PAGES[id] ?? null;
    if (!there.has(id)) return null;
    const base = {
      booking: "/admin/bookings/",
      client: "/admin/clients/",
      event: "/admin/events/",
      discount: "/admin/discount-codes/",
    }[area];
    return base ? `${base}${encodeURIComponent(id)}` : null;
  };

  // One name per login: the latest one used.
  const names = new Map<string, string>();
  for (const p of people) if (p.adminId) names.set(p.adminId, p.who);
  const logins = await db.adminUser.findMany({
    where: { id: { in: [...names.keys()] } },
    select: { id: true, name: true },
  });
  for (const l of logins) names.set(l.id, l.name);

  return {
    entries: page.map((r): HistoryEntry => ({
      id: r.id,
      at: r.at.toISOString(),
      who: r.who,
      adminId: r.adminId,
      area: r.area as HistoryArea,
      targetId: r.targetId,
      label: r.label,
      action: r.action,
      href: hrefOf(r.area, r.targetId),
    })),
    people: [...names].map(([id, name]) => ({ id, name })),
    more: rows.length > limit,
  };
}

/** Deletes history older than two years. Run with the Trash clean-up. */
export async function purgeHistory(now = new Date()) {
  const before = new Date(now.getTime() - KEEP_HISTORY_DAYS * 86_400_000);
  try {
    await db.activity.deleteMany({ where: { at: { lt: before } } });
  } catch (error) {
    console.warn("[history purge]", error);
  }
}

// ---------- Trash ----------

type Ids = { bookings: string[]; clients: string[]; events: string[] };

/** What each thing is called, read before it's moved or deleted. */
export async function trashLabels(ids: Ids) {
  const [bookings, clients, events] = await Promise.all([
    bookingLabels(ids.bookings),
    clientLabels(ids.clients),
    eventLabels(ids.events),
  ]);
  return { bookings, clients, events };
}

const TRASH_TEXT = {
  trash: "Moved to Trash",
  restore: "Restored from Trash",
  forever: "Deleted for good",
  empty: "Deleted for good (emptied Trash)",
} as const;

/** Writes down what a Trash action did: only the things it changed (a
 *  booking whose time was taken stays in Trash, so it isn't listed). */
export async function recordTrash(
  me: Who,
  action: keyof typeof TRASH_TEXT,
  ids: Ids,
  labels: Awaited<ReturnType<typeof trashLabels>>,
) {
  const find = { select: { id: true, deletedAt: true } } as const;
  const [bookings, clients, events] = await Promise.all([
    db.booking.findMany({ where: { id: { in: ids.bookings } }, ...find }),
    db.client.findMany({ where: { id: { in: ids.clients } }, ...find }),
    db.event.findMany({ where: { id: { in: ids.events } }, ...find }),
  ]);
  const now = new Map(
    [...bookings, ...clients, ...events].map((r) => [r.id, r.deletedAt]),
  );
  const done = (id: string) => {
    const there = now.has(id);
    if (action === "trash") return there && now.get(id) !== null;
    if (action === "restore") return there && now.get(id) === null;
    return !there;
  };
  const changes: Change[] = [];
  const add = (
    area: HistoryArea,
    list: string[],
    names: Map<string, string>,
    fallback: string,
  ) => {
    for (const id of list) {
      if (!done(id)) continue;
      changes.push({
        area,
        targetId: id,
        label: names.get(id) ?? fallback,
        action: TRASH_TEXT[action],
      });
    }
  };
  add("booking", ids.bookings, labels.bookings, "A booking");
  add("client", ids.clients, labels.clients, "A client");
  add("event", ids.events, labels.events, "An event");
  await record(me, changes);
}
