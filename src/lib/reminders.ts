import "server-only";
import type { Prisma } from "@prisma/client";
import { addDays } from "@/lib/admin/data";
import { isTestEnv, sessionById } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";
import { asChild } from "@/lib/bookings";
import { formPath, formState } from "@/lib/intake";
import { getVenue } from "@/lib/venue";
import { db } from "@/lib/db";
import {
  reminderSoonEmail,
  reminderTomorrowEmail,
  thankYouEmail,
  type ReminderData,
} from "@/lib/email/reminders";
import { sendEmail, type Email } from "@/lib/email/send";
import { primeSite } from "@/lib/siteSettings";

/** The emails that go out on their own, once a day (see vercel.json, 9am
 *  Arizona time): a reminder 3 days before a session, another the day
 *  before, and a thank-you the day after.
 *
 *  - Each is sent once at most: the booking is marked first, so a second
 *    run can't send it again, and unmarked if the send fails.
 *  - Cancelled bookings get none. No-shows don't get the thank-you.
 *  - Someone who books inside a reminder's window doesn't get it: their
 *    confirmation just told them the same. Booking 3 days or less ahead
 *    skips the 3-day reminder; booking the day before skips both.
 *  - If a day's run is missed, the next one catches up: the 3-day
 *    reminder still goes 2 days before, the thank-you 2 days after.
 *
 *  The same run marks sessions from before today as done, so Dionna only
 *  has to step in for a no-show. */

export type ReminderSettings = {
  soon: boolean;
  tomorrow: boolean;
  thankYou: boolean;
};

export const DEFAULT_REMINDERS: ReminderSettings = {
  soon: true,
  tomorrow: true,
  thankYou: true,
};

const KEY = "reminders";

export async function reminderSettings(): Promise<ReminderSettings> {
  const row = await db.setting.findUnique({ where: { key: KEY } });
  const v = (row?.value ?? {}) as Partial<
    Record<keyof ReminderSettings, unknown>
  >;
  return {
    soon: v.soon !== false,
    tomorrow: v.tomorrow !== false,
    thankYou: v.thankYou !== false,
  };
}

export async function saveReminderSettings(s: ReminderSettings) {
  await db.setting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: s },
    update: { value: s },
  });
  return s;
}

type Field = "remindSoonAt" | "remindTomorrowAt" | "thankYouAt";

type Kind = {
  setting: keyof ReminderSettings;
  field: Field;
  /** Session days this run covers (YYYY-MM-DD, inclusive). */
  from: string;
  to: string;
  statuses: string[];
  /** Skip bookings made on or after this day (from the session day):
   *  their confirmation came too close to need this one. */
  bookedBy?: (day: string) => string;
  build: (d: ReminderData) => Email;
};

export type ReminderRun = {
  /** Past sessions marked as done. */
  done: number;
  soon: number;
  tomorrow: number;
  thankYou: number;
  failed: number;
};

export async function runReminders(
  origin: string,
  now = new Date(),
): Promise<ReminderRun> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const settings = await reminderSettings();
  const venue = await getVenue();
  const today = todayAZ(now);

  const kinds: Kind[] = [
    {
      setting: "soon",
      field: "remindSoonAt",
      from: addDays(today, 2),
      to: addDays(today, 3),
      statuses: ["confirmed"],
      bookedBy: (day) => addDays(day, -3),
      build: reminderSoonEmail,
    },
    {
      setting: "tomorrow",
      field: "remindTomorrowAt",
      from: addDays(today, 1),
      to: addDays(today, 1),
      statuses: ["confirmed"],
      bookedBy: (day) => addDays(day, -1),
      build: reminderTomorrowEmail,
    },
    {
      setting: "thankYou",
      field: "thankYouAt",
      from: addDays(today, -2),
      to: addDays(today, -1),
      statuses: ["confirmed", "completed"],
      build: thankYouEmail,
    },
  ];

  // Sessions from before today count as done unless Dionna said
  // otherwise (a no-show, or cancelled).
  const marked = await db.booking.updateMany({
    where: { status: "confirmed", day: { lt: today }, deletedAt: null },
    data: { status: "completed" },
  });

  const run: ReminderRun = {
    done: marked.count,
    soon: 0,
    tomorrow: 0,
    thankYou: 0,
    failed: 0,
  };

  for (const k of kinds) {
    if (!settings[k.setting]) continue;
    const where: Prisma.BookingWhereInput = {
      day: { gte: k.from, lte: k.to },
      status: { in: k.statuses },
      deletedAt: null,
      [k.field]: null,
      client: { email: { not: null } },
    };
    const due = await db.booking.findMany({
      where,
      include: { client: true },
      orderBy: [{ day: "asc" }, { start: "asc" }],
    });

    for (const b of due) {
      const session = sessionById(b.sessionId);
      if (!session || !b.client.email) continue;
      if (k.bookedBy && todayAZ(b.createdAt) >= k.bookedBy(b.day)) continue;
      // Mark it first, so a second run at the same time can't send it too.
      const claimed = await db.booking.updateMany({
        where: { id: b.id, [k.field]: null },
        data: { [k.field]: now },
      });
      if (claimed.count === 0) continue;

      const child = asChild(b.child);
      const sent = await sendEmail(
        k.build({
          session,
          day: b.day,
          time: b.start,
          location: b.location === "zoom" ? "zoom" : "studio",
          name: b.client.name,
          email: b.client.email,
          child: child?.name ? { name: child.name } : null,
          price: b.price,
          paid: b.paid,
          testMode: isTestEnv(b.environment),
          origin,
          venue,
          // Before the session, a form that isn't on file is asked for.
          formLink:
            k.setting !== "thankYou" && formState(b.client).state !== "valid"
              ? {
                  url: `${origin}${formPath(b.client.id, b.id)}`,
                  state: formState(b.client).state,
                }
              : undefined,
        }),
      );
      if (sent) {
        run[k.setting] += 1;
      } else {
        run.failed += 1;
        await db.booking
          .update({ where: { id: b.id }, data: { [k.field]: null } })
          .catch(() => null);
      }
    }
  }

  return run;
}
