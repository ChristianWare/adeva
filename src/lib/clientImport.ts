import "server-only";
import type { Prisma } from "@prisma/client";
import type { Client } from "@/lib/admin/data";
import { digits, isEmail } from "@/lib/bookingRequest";
import { toAdminClient } from "@/lib/bookings";
import { db } from "@/lib/db";
import { asStoredIntake, formState, paperIntake } from "@/lib/intake";
import { IMPORT_MAX, type ImportPlan } from "@/lib/squareImport";

/** Adds clients from Square's customer export. Someone already on the
 *  site (same email, or same phone number) isn't added twice: the file
 *  only fills in what's missing, and never changes what's there. Safe to
 *  run again with the same file. */

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** The last ten digits: the same number however it was typed. */
const phoneKey = (v: string) => {
  const d = digits(v);
  return d.length >= 10 ? d.slice(-10) : "";
};

/** "+1 602-555-0101" or "6025550101" as (602) 555-0101, the way the
 *  booking form saves it. Any other number with enough digits (one from
 *  abroad) is kept as written. */
function asPhone(v: string) {
  let d = digits(v);
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length === 10)
    return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
  return d.length >= 10 ? v : "";
}

type Existing = Prisma.ClientGetPayload<object>;

type Result =
  | { ok: true; plan: ImportPlan; clients?: Client[] }
  | { ok: false; error: string };

export async function importClients(
  body: unknown,
  opts: { canSeeHealth: boolean; now?: Date },
): Promise<Result> {
  const b = (body && typeof body === "object" ? body : {}) as Record<
    string,
    unknown
  >;
  const list = Array.isArray(b.rows) ? b.rows : null;
  if (!list?.length) return { ok: false, error: "There's nobody to import." };
  if (list.length > IMPORT_MAX) {
    return {
      ok: false,
      error: `One import takes up to ${IMPORT_MAX.toLocaleString()} people.`,
    };
  }
  /** Mark everyone without a form as signed on paper. */
  const paper = b.paper === true;
  const save = b.save === true;
  const now = opts.now ?? new Date();

  const existing = await db.client.findMany();
  const byEmail = new Map<string, Existing>();
  const byPhone = new Map<string, Existing>();
  for (const c of existing) {
    if (c.email) byEmail.set(c.email, c);
    const k = phoneKey(c.phone);
    if (k && !byPhone.has(k)) byPhone.set(k, c);
  }

  const plan: ImportPlan = { added: [], updated: [], same: [], skipped: [] };
  const creates: Prisma.ClientCreateManyInput[] = [];
  const updates: { id: string; data: Prisma.ClientUpdateInput }[] = [];
  const seenEmail = new Map<string, number>();
  const seenPhone = new Map<string, number>();
  const touched = new Set<string>();

  list.forEach((raw, i) => {
    const r = (raw && typeof raw === "object" ? raw : {}) as Record<
      string,
      unknown
    >;
    const line =
      typeof r.line === "number" && Number.isFinite(r.line) ? r.line : i + 2;
    const name = text(r.name, 120).replace(/\s+/g, " ");
    let email = text(r.email, 200).toLowerCase();
    if (email && !isEmail(email)) email = "";
    const phone = asPhone(text(r.phone, 40));
    const notes = text(r.notes, 5000);
    const skip = (why: string) =>
      plan.skipped.push({ line, name: name || "No name", why });

    if (name.length < 2) return skip("No name");
    if (!email && !phone) return skip("No email or phone number");
    const pk = phoneKey(phone);
    const twice =
      (email && seenEmail.get(email)) || (pk && seenPhone.get(pk)) || 0;
    if (twice) return skip(`Same person as row ${twice}`);
    if (email) seenEmail.set(email, line);
    if (pk) seenPhone.set(pk, line);

    const found = (email && byEmail.get(email)) || (pk && byPhone.get(pk));
    if (found) {
      // A client can come up twice through a different email and phone.
      if (touched.has(found.id)) return skip("Same person as another row");
      if (found.deletedAt) return skip("In Trash: restore them instead");
      touched.add(found.id);
      const data: Prisma.ClientUpdateInput = {};
      if (!found.email && email && !byEmail.has(email)) data.email = email;
      if (!phoneKey(found.phone) && phone) data.phone = phone;
      if (!found.notes?.trim() && notes) data.notes = notes;
      if (paper && formState(found, now).state === "none") {
        data.intake = paperIntake(
          asStoredIntake(found.intake),
          now,
        ) as Prisma.InputJsonValue;
        data.intakeSignedAt = now;
      }
      if (Object.keys(data).length) {
        updates.push({ id: found.id, data });
        plan.updated.push(found.name);
      } else plan.same.push(found.name);
      return;
    }

    creates.push({
      name,
      email: email || null,
      phone,
      notes: notes || null,
      ...(paper && {
        intake: paperIntake(null, now) as Prisma.InputJsonValue,
        intakeSignedAt: now,
      }),
    });
    plan.added.push(name);
  });

  if (!save) return { ok: true, plan };

  const [created] = await db.$transaction([
    // Someone who books online while this runs keeps their own record.
    db.client.createManyAndReturn({ data: creates, skipDuplicates: true }),
    ...updates.map((u) =>
      db.client.update({ where: { id: u.id }, data: u.data }),
    ),
  ]);
  const changed = updates.length
    ? await db.client.findMany({
        where: { id: { in: updates.map((u) => u.id) } },
      })
    : [];
  return {
    ok: true,
    plan,
    clients: [...created, ...changed].map((c) =>
      toAdminClient(c, opts.canSeeHealth),
    ),
  };
}

/** Dionna's notes about a client. */
export async function saveClientNotes(
  id: string,
  body: unknown,
): Promise<
  { ok: true; notes: string } | { ok: false; status: number; error: string }
> {
  const b = (body && typeof body === "object" ? body : {}) as Record<
    string,
    unknown
  >;
  if (typeof b.notes !== "string") {
    return {
      ok: false,
      status: 400,
      error: "Something went wrong. Please try again.",
    };
  }
  const notes = b.notes.trim();
  if (notes.length > 5000) {
    return {
      ok: false,
      status: 400,
      error: "Notes can be up to 5,000 characters.",
    };
  }
  const c = await db.client.findUnique({ where: { id }, select: { id: true } });
  if (!c) return { ok: false, status: 404, error: "That client wasn't found." };
  await db.client.update({ where: { id }, data: { notes: notes || null } });
  return { ok: true, notes };
}
