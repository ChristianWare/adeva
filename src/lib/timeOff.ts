import "server-only";
import { randomUUID } from "node:crypto";
import { todayAZ } from "@/lib/bookingTimes";
import { db, dbConfigured } from "@/lib/db";
import { BLOCK_TIME_CHOICES, type TimeOff } from "@/lib/hours";

/** The times Dionna is away (Hours & time off), saved as a Setting: whole
 *  days, or part of one day. Online booking offers no times in them. Days
 *  already over are dropped when the list is saved. */

const KEY = "timeOff";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isTime = (n: unknown): n is number =>
  typeof n === "number" && BLOCK_TIME_CHOICES.includes(n);

function asList(v: unknown): TimeOff[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((t) => {
    if (
      !t ||
      typeof t !== "object" ||
      typeof t.id !== "string" ||
      !DAY.test(t.from) ||
      !DAY.test(t.to) ||
      typeof t.label !== "string"
    ) {
      return [];
    }
    const row: TimeOff = { id: t.id, from: t.from, to: t.to, label: t.label };
    if (isTime(t.start) && isTime(t.end) && t.end > t.start) {
      row.start = t.start;
      row.end = t.end;
    }
    return [row];
  });
}

/** Soonest first; on one day, whole days first, then by time. */
const soonest = (a: TimeOff, z: TimeOff) =>
  a.from.localeCompare(z.from) || (a.start ?? -1) - (z.start ?? -1);

/** Time off from today on, soonest first. */
export async function readTimeOff(): Promise<TimeOff[]> {
  if (!dbConfigured()) return [];
  try {
    const row = await db.setting.findUnique({ where: { key: KEY } });
    const today = todayAZ();
    return asList(row?.value)
      .filter((t) => t.to >= today)
      .sort(soonest);
  } catch (error) {
    console.error("[time off]", error);
    return [];
  }
}

async function write(list: TimeOff[]) {
  await db.setting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: list },
    update: { value: list },
  });
  return list;
}

/** Checks what the admin sent: the time off to add, or what's wrong. */
export function readTimeOffInput(
  v: unknown,
): { ok: true; t: Omit<TimeOff, "id"> } | { ok: false; error: string } {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const from = typeof b.from === "string" ? b.from : "";
  const to = typeof b.to === "string" && b.to ? b.to : from;
  const label =
    (typeof b.label === "string" ? b.label.trim().slice(0, 80) : "") ||
    "Time off";
  if (!DAY.test(from) || !DAY.test(to)) {
    return { ok: false, error: "Please choose the days." };
  }
  if (to < from) {
    return { ok: false, error: "The last day can't be before the first." };
  }
  if (to < todayAZ()) {
    return { ok: false, error: "Those days are already over." };
  }
  // Part of a day: from and to times, on one day.
  if (b.start !== undefined || b.end !== undefined) {
    const start = Number(b.start);
    const end = Number(b.end);
    if (!isTime(start) || !isTime(end)) {
      return { ok: false, error: "Please choose the times." };
    }
    if (end <= start) {
      return { ok: false, error: "The end time has to be after the start." };
    }
    return {
      ok: true,
      t: { from, to: from, label, start, end },
    };
  }
  return { ok: true, t: { from, to, label } };
}

export async function addTimeOff(t: Omit<TimeOff, "id">) {
  const list = await readTimeOff();
  return write([...list, { ...t, id: randomUUID() }].sort(soonest));
}

export async function removeTimeOff(id: string) {
  return write((await readTimeOff()).filter((t) => t.id !== id));
}
