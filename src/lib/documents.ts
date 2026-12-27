import "server-only";
import { Prisma } from "@prisma/client";
import { shortDate } from "@/lib/admin/data";
import { isTestEnv, sessionById } from "@/lib/bookingConfig";
import { formatTime, todayAZ } from "@/lib/bookingTimes";
import { asChild } from "@/lib/bookings";
import { LEGACY_CONSENT } from "@/lib/consent";
import { asStoredIntake, type StoredIntake } from "@/lib/intake";
import { db } from "@/lib/db";
import { primeSite, site as business } from "@/lib/siteSettings";

/** The papers the site makes: a receipt for each booking, and the signed
 *  intake and consent form for each client. */

/* ---------- Receipts ---------- */

export type ReceiptLine = {
  on: string;
  label: string;
  method: string;
  amount: number;
};

export type Receipt = {
  number: string;
  issued: string;
  client: { name: string; email: string };
  session: string;
  forChild: string | null;
  when: string;
  location: string;
  status: string;
  /** The price after any discount code. */
  price: number;
  /** A discount code used, and the dollars it took off. */
  discount: { code: string; amount: number } | null;
  payments: ReceiptLine[];
  paid: number;
  due: number;
  testMode: boolean;
};

const AZ_DAY = (d: Date) => todayAZ(d);

export async function loadReceipt(id: string): Promise<Receipt | null> {
  // The studio's area, as set in Settings.
  await primeSite();
  const b = await db.booking.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!b || b.status === "holding") return null;
  const session = sessionById(b.sessionId);
  if (!session) return null;

  const payments: ReceiptLine[] = [];
  if (b.paid > 0) {
    payments.push({
      on: AZ_DAY(b.createdAt),
      label: b.paid >= b.price ? "Paid in full" : "Deposit",
      method: b.payMethod ?? "Card (online, Square)",
      amount: b.paid,
    });
  }
  if (b.balancePaidAt && b.balanceMethod) {
    payments.push({
      on: AZ_DAY(b.balancePaidAt),
      label: "Balance",
      method: b.balanceSquareId ? "Card (online, Square)" : b.balanceMethod,
      amount: b.price - b.paid,
    });
  }
  if (b.refunded > 0 && b.refundedAt) {
    payments.push({
      on: AZ_DAY(b.refundedAt),
      label: "Refund",
      method: "Back to the card",
      amount: -b.refunded,
    });
  }
  const paid = payments.reduce((s, p) => s + p.amount, 0);
  const cancelled = b.status === "cancelled" || b.status === "no-show";
  const child = asChild(b.child);

  return {
    number: `A4W-${b.id.slice(-8).toUpperCase()}`,
    issued: todayAZ(),
    client: { name: b.client.name, email: b.client.email ?? "" },
    session: `${session.group}: ${session.name}`,
    forChild: child?.name ?? null,
    when: `${shortDate(b.day, true)} at ${formatTime(b.start)}`,
    location:
      b.location === "zoom" ? "Online (Zoom)" : business().area,
    status:
      b.status === "cancelled"
        ? "Cancelled"
        : b.status === "no-show"
          ? "Missed"
          : b.status === "completed"
            ? "Done"
            : "Booked",
    price: b.price,
    discount:
      b.discount > 0 && b.discountCode
        ? { code: b.discountCode, amount: b.discount }
        : null,
    payments,
    paid,
    due: cancelled ? 0 : Math.max(0, b.price - paid),
    testMode: isTestEnv(b.environment),
  };
}

/* ---------- Signed intake and consent ---------- */

/** "December 17, 2026 at 3:15 pm (Arizona time)". */
export function signedText(iso: string) {
  const d = new Date(iso);
  const AZ = "America/Phoenix";
  return `${d.toLocaleDateString("en-US", {
    timeZone: AZ,
    month: "long",
    day: "numeric",
    year: "numeric",
  })} at ${d
    .toLocaleTimeString("en-US", {
      timeZone: AZ,
      hour: "numeric",
      minute: "2-digit",
    })
    .toLowerCase()} (Arizona time)`;
}

export type SignedForm = {
  /** The client's id. */
  id: string;
  name: string;
  email: string;
  phone: string;
  child: { name: string; dob: string } | null;
  intake: StoredIntake;
  signedAt: string;
  consent: string[];
  /** True when the form was signed before the wording was saved with
   *  it: the wording shown is today's. */
  consentFromToday: boolean;
};

export async function loadSignedForm(
  clientId: string,
): Promise<SignedForm | null> {
  const c = await db.client.findUnique({ where: { id: clientId } });
  const intake = asStoredIntake(c?.intake);
  // Forms signed on paper are Dionna's paper copy: nothing to show here.
  if (!c || !intake || intake.how === "paper") return null;
  // A child's details are on the booking the form was signed with:
  // one booked online. (A child Dionna adds to a booking in the admin
  // says nothing about who the parent's own form is for.)
  const first = await db.booking.findFirst({
    where: {
      clientId,
      child: { not: Prisma.DbNull },
      environment: { not: "admin" },
    },
    orderBy: { createdAt: "asc" },
    select: { child: true },
  });
  const child = asChild(first?.child ?? null);
  return {
    id: c.id,
    name: c.name,
    email: c.email ?? "",
    phone: c.phone,
    child:
      child?.name && child.dob ? { name: child.name, dob: child.dob } : null,
    intake,
    signedAt:
      intake.signedAt ??
      c.intakeSignedAt?.toISOString() ??
      c.createdAt.toISOString(),
    consent: intake.consent?.length ? intake.consent : LEGACY_CONSENT,
    consentFromToday: !intake.consent?.length,
  };
}
