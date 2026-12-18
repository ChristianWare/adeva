import "server-only";
import { randomUUID } from "node:crypto";
import { todayAZ } from "@/lib/bookingTimes";
import { db, dbConfigured } from "@/lib/db";
import type { TimeOff } from "@/lib/hours";

/** The days Dionna is away (Hours & time off), saved as a Setting. Online
 *  booking offers no times on them. Days already over are dropped when
 *  the list is saved. */

const KEY = "timeOff";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function asList(v: unknown): TimeOff[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((t) =>
    t &&
    typeof t === "object" &&
    typeof t.id === "string" &&
    DAY.test(t.from) &&
    DAY.test(t.to) &&
    typeof t.label === "string"
      ? [{ id: t.id, from: t.from, to: t.to, label: t.label }]
      : [],
  );
}

/** Time off from today on, soonest first. */
export async function readTimeOff(): Promise<TimeOff[]> {
  if (!dbConfigured()) return [];
  try {
    const row = await db.setting.findUnique({ where: { key: KEY } });
    const today = todayAZ();
    return asList(row?.value)
      .filter((t) => t.to >= today)
      .sort((a, z) => a.from.localeCompare(z.from));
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
  return { ok: true, t: { from, to, label } };
}

export async function addTimeOff(t: Omit<TimeOff, "id">) {
  const list = await readTimeOff();
  return write(
    [...list, { ...t, id: randomUUID() }].sort((a, z) =>
      a.from.localeCompare(z.from),
    ),
  );
}

export async function removeTimeOff(id: string) {
  return write((await readTimeOff()).filter((t) => t.id !== id));
}
