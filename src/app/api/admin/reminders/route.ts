import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import {
  DEFAULT_REMINDERS,
  reminderSettings,
  runReminders,
  saveReminderSettings,
} from "@/lib/reminders";
import { record, REMINDER_NAMES } from "@/lib/history";

/** Which reminder emails are on (GET, PATCH), and sending today's now
 *  (POST) instead of waiting for the morning run. */

const DB_DOWN = "The admin can't reach its database right now.";

export async function GET() {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return json({ settings: DEFAULT_REMINDERS });
  try {
    return json({ settings: await reminderSettings() });
  } catch (error) {
    console.error("[reminder settings]", error);
    return fail(503, DB_DOWN);
  }
}

export async function PATCH(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  const b = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!b) return fail(400, "Something went wrong. Please try again.");
  try {
    const now = await reminderSettings();
    const settings = await saveReminderSettings({
      soon: typeof b.soon === "boolean" ? b.soon : now.soon,
      tomorrow: typeof b.tomorrow === "boolean" ? b.tomorrow : now.tomorrow,
      thankYou: typeof b.thankYou === "boolean" ? b.thankYou : now.thankYou,
    });
    const flipped = (["soon", "tomorrow", "thankYou"] as const).filter(
      (k) => settings[k] !== now[k],
    );
    if (flipped.length) {
      await record(me, {
        area: "settings",
        targetId: "settings",
        label: "Reminder emails",
        action: flipped
          .map(
            (k) =>
              `Turned ${settings[k] ? "on" : "off"} "${REMINDER_NAMES[k]}"`,
          )
          .join(", "),
      });
    }
    return json({ settings });
  } catch (error) {
    console.error("[reminder settings]", error);
    return fail(503, DB_DOWN);
  }
}

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can do that.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  try {
    const sent = await runReminders(siteOrigin(request));
    await record(me, {
      area: "settings",
      targetId: "settings",
      label: "Reminder emails",
      action: "Sent today's reminders now",
    });
    return json(sent);
  } catch (error) {
    console.error("[reminders now]", error);
    return fail(503, "The reminders couldn't be sent right now.");
  }
}
