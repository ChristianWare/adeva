import "server-only";
import type { DiscountCode, Prisma } from "@prisma/client";
import { SESSIONS } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";
import { db } from "@/lib/db";
import {
  cleanCode,
  ruleLabel,
  type AdminDiscount,
  type AppliesTo,
  type DiscountRule,
} from "@/lib/discounts";

/** Discount codes Dionna sets up: saving them, and whether one can be
 *  used for a session or for event tickets (lib/discounts.ts has the
 *  arithmetic). Every check is made again on the server when paying. */

type Db = Prisma.TransactionClient | typeof db;

export const ruleOf = (c: DiscountCode): DiscountRule => ({
  kind: c.kind === "amount" ? "amount" : "percent",
  percentOff: c.percentOff,
  amountOffCents: c.amountOffCents,
  maxOffCents: c.maxOffCents,
});

/** Bookings and ticket orders that count as using a code: everything but
 *  a payment that was given up on. */
const liveBookings = (now: Date): Prisma.BookingWhereInput => ({
  OR: [{ status: { not: "holding" } }, { holdUntil: { gt: now } }],
});
const liveOrders = (now: Date): Prisma.TicketOrderWhereInput => ({
  OR: [{ status: "paid" }, { status: "holding", holdUntil: { gt: now } }],
});

async function usesOf(tx: Db, codeId: string, now: Date, email?: string) {
  const [b, o] = await Promise.all([
    tx.booking.count({
      where: {
        discountCodeId: codeId,
        ...liveBookings(now),
        ...(email ? { client: { email } } : {}),
      },
    }),
    tx.ticketOrder.count({
      where: {
        discountCodeId: codeId,
        ...liveOrders(now),
        ...(email ? { email } : {}),
      },
    }),
  ]);
  return b + o;
}

export type CodeUse =
  | { kind: "session"; sessionId: string; day: string }
  | { kind: "tickets"; eventId: string; day: string };

/** Whether a code can be used here, and the code if so. The messages are
 *  safe to show: an admin-only code looks like no code on the website. */
export async function findUsable(
  typed: string,
  use: CodeUse,
  opts: { email?: string; admin?: boolean; now?: Date; tx?: Db } = {},
): Promise<{ ok: true; row: DiscountCode } | { ok: false; error: string }> {
  const tx = opts.tx ?? db;
  const now = opts.now ?? new Date();
  const code = cleanCode(typed);
  const nope = { ok: false as const, error: "That code isn't valid." };
  if (!code) return nope;
  const row = await tx.discountCode.findUnique({ where: { code } });
  if (!row || !row.active) return nope;
  if (row.usableIn === "admin" && !opts.admin) return nope;

  const sessions = use.kind === "session";
  if (
    (sessions && row.appliesTo === "tickets") ||
    (!sessions && row.appliesTo === "sessions")
  ) {
    return {
      ok: false,
      error: sessions
        ? "That code is for event tickets."
        : "That code is for sessions, not event tickets.",
    };
  }
  if (
    sessions &&
    row.sessionIds.length &&
    !row.sessionIds.includes(use.sessionId)
  ) {
    return { ok: false, error: "That code isn't for this session." };
  }
  if (!sessions && row.eventId && row.eventId !== use.eventId) {
    return { ok: false, error: "That code is for a different event." };
  }

  const today = todayAZ(now);
  if (row.bookFrom && today < row.bookFrom) {
    return { ok: false, error: "That code can't be used yet." };
  }
  if (row.bookUntil && today > row.bookUntil) {
    return { ok: false, error: "That code has expired." };
  }
  if (
    (row.forFrom && use.day < row.forFrom) ||
    (row.forUntil && use.day > row.forUntil)
  ) {
    return {
      ok: false,
      error: sessions
        ? "That code isn't for sessions on this date."
        : "That code isn't for this event's date.",
    };
  }
  if (row.maxUses && (await usesOf(tx, row.id, now)) >= row.maxUses) {
    return { ok: false, error: "That code has been used up." };
  }
  if (
    row.maxPerClient &&
    opts.email &&
    (await usesOf(tx, row.id, now, opts.email)) >= row.maxPerClient
  ) {
    return { ok: false, error: "You've already used that code." };
  }
  return { ok: true, row };
}

/* ---------- The admin ---------- */

export async function listCodes(now = new Date()): Promise<AdminDiscount[]> {
  const rows = await db.discountCode.findMany({
    orderBy: { createdAt: "desc" },
  });
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [b, o] = await Promise.all([
    db.booking.groupBy({
      by: ["discountCodeId"],
      where: { discountCodeId: { in: ids }, ...liveBookings(now) },
      _count: { _all: true },
      _sum: { discount: true },
    }),
    db.ticketOrder.groupBy({
      by: ["discountCodeId"],
      where: { discountCodeId: { in: ids }, ...liveOrders(now) },
      _count: { _all: true },
      _sum: { discountCents: true },
    }),
  ]);
  return rows.map((r) => {
    const bb = b.find((x) => x.discountCodeId === r.id);
    const oo = o.find((x) => x.discountCodeId === r.id);
    return toAdminDiscount(
      r,
      (bb?._count._all ?? 0) + (oo?._count._all ?? 0),
      (bb?._sum.discount ?? 0) + (oo?._sum.discountCents ?? 0) / 100,
    );
  });
}

export function toAdminDiscount(
  r: DiscountCode,
  uses = 0,
  given = 0,
): AdminDiscount {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    kind: r.kind === "amount" ? "amount" : "percent",
    percentOff: r.percentOff,
    amountOff: r.amountOffCents === null ? null : r.amountOffCents / 100,
    maxOff: r.maxOffCents === null ? null : r.maxOffCents / 100,
    appliesTo: (["sessions", "tickets"].includes(r.appliesTo)
      ? r.appliesTo
      : "both") as AppliesTo,
    sessionIds: r.sessionIds,
    eventId: r.eventId,
    bookFrom: r.bookFrom,
    bookUntil: r.bookUntil,
    forFrom: r.forFrom,
    forUntil: r.forUntil,
    maxUses: r.maxUses,
    maxPerClient: r.maxPerClient,
    usableIn: r.usableIn === "admin" ? "admin" : "all",
    active: r.active,
    notes: r.notes ?? "",
    uses,
    given,
  };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Checks the form: the data to save, or what's wrong. */
export function readCodeInput(
  v: unknown,
):
  | {
      ok: true;
      data: Omit<Prisma.DiscountCodeCreateInput, "bookings" | "orders">;
    }
  | { ok: false; error: string } {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const str = (x: unknown, max = 200) =>
    typeof x === "string" ? x.trim().slice(0, max) : "";
  const num = (x: unknown) => {
    if (x === null || x === undefined || x === "") return null;
    const n = Number(typeof x === "string" ? x.replace(/[$,%\s]/g, "") : x);
    return Number.isFinite(n) ? n : NaN;
  };
  const day = (x: unknown) => {
    const d = str(x, 10);
    return DAY.test(d) ? d : null;
  };

  const code = cleanCode(str(b.code, 40));
  if (code.length < 3) {
    return { ok: false, error: "Give the code at least 3 letters or numbers." };
  }
  const name = str(b.name, 120) || code;
  const kind = b.kind === "amount" ? "amount" : "percent";
  const value = num(b.value);
  if (value === null || Number.isNaN(value) || value <= 0) {
    return {
      ok: false,
      error:
        kind === "percent"
          ? "Enter how many percent it takes off."
          : "Enter how much it takes off.",
    };
  }
  if (kind === "percent" && (value > 100 || !Number.isInteger(value))) {
    return { ok: false, error: "Use a whole percent from 1 to 100." };
  }
  const maxOff = kind === "percent" ? num(b.maxOff) : null;
  if (Number.isNaN(maxOff) || (maxOff !== null && maxOff <= 0)) {
    return { ok: false, error: "Check the most it can take off." };
  }
  const appliesTo = (
    ["sessions", "tickets"].includes(str(b.appliesTo))
      ? str(b.appliesTo)
      : "both"
  ) as AppliesTo;
  const known = new Set(SESSIONS.map((s) => s.id as string));
  const sessionIds = Array.isArray(b.sessionIds)
    ? b.sessionIds.filter(
        (x): x is string => typeof x === "string" && known.has(x),
      )
    : [];
  const eventId = str(b.eventId, 120) || null;
  const [bookFrom, bookUntil, forFrom, forUntil] = [
    day(b.bookFrom),
    day(b.bookUntil),
    day(b.forFrom),
    day(b.forUntil),
  ];
  if (bookFrom && bookUntil && bookUntil < bookFrom) {
    return { ok: false, error: "The last day to use it is before the first." };
  }
  if (forFrom && forUntil && forUntil < forFrom) {
    return {
      ok: false,
      error: "The dates it covers end before they start.",
    };
  }
  const whole = (x: unknown, label: string) => {
    const n = num(x);
    if (n === null) return { n: null };
    if (Number.isNaN(n) || n < 1 || !Number.isInteger(n)) {
      return { error: `${label} should be a whole number, or left empty.` };
    }
    return { n };
  };
  const maxUses = whole(b.maxUses, "The most uses");
  if ("error" in maxUses) return { ok: false, error: maxUses.error! };
  const maxPerClient = whole(b.maxPerClient, "Uses per client");
  if ("error" in maxPerClient) {
    return { ok: false, error: maxPerClient.error! };
  }

  return {
    ok: true,
    data: {
      code,
      name,
      kind,
      percentOff: kind === "percent" ? value : null,
      amountOffCents: kind === "amount" ? Math.round(value * 100) : null,
      maxOffCents: maxOff === null ? null : Math.round(maxOff * 100),
      appliesTo,
      sessionIds: appliesTo === "tickets" ? [] : sessionIds,
      eventId: appliesTo === "sessions" ? null : eventId,
      bookFrom,
      bookUntil,
      forFrom,
      forUntil,
      maxUses: maxUses.n,
      maxPerClient: maxPerClient.n,
      usableIn: b.usableIn === "admin" ? "admin" : "all",
      active: b.active !== false,
      notes: str(b.notes, 1000) || null,
    },
  };
}

/** A clash with another code's name, said kindly. */
export async function codeTaken(code: string, exceptId?: string) {
  const other = await db.discountCode.findUnique({ where: { code } });
  return Boolean(other && other.id !== exceptId);
}

/** Used codes can only be turned off, so their records stay. */
export async function deleteCode(id: string, now = new Date()) {
  if ((await usesOf(db, id, now)) > 0) {
    return {
      ok: false as const,
      error:
        "This code has been used, so it can't be deleted. Turn it off instead.",
    };
  }
  await db.discountCode.deleteMany({ where: { id } });
  return { ok: true as const };
}

export { ruleLabel };
