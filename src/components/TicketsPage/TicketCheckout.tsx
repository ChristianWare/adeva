"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import SquareCard, {
  type CardHandle,
} from "@/components/BookPage/BookWizard/SquareCard";
import { eventPath, type ListedEvent } from "@/lib/events";
import {
  MAX_PER_ORDER,
  centsLabel,
  type TicketRequest,
  type TicketStatus,
} from "@/lib/tickets";
// The booking page's styles, so the two checkouts look alike.
import styles from "@/components/BookPage/BookWizard/BookWizard.module.css";
import own from "./TicketCheckout.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
import { centsOff } from "@/lib/discounts";
import DiscountCodeField, {
  type AppliedCode,
} from "@/components/shared/DiscountCode/DiscountCodeField";
import { typePhone } from "@/lib/phoneInput";

/** Buying tickets for an event, on the site: how many, who, then
 *  Square's card field. A free event skips the card. */

type Done = {
  id: string;
  quantity: number;
  paidCents: number;
  receiptUrl: string | null;
  testMode: boolean;
  emailed: boolean;
};

async function fetchStatus(id: string): Promise<TicketStatus | null> {
  try {
    const res = await fetch(`/api/events/${encodeURIComponent(id)}/tickets`, {
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as TicketStatus) : null;
  } catch {
    return null;
  }
}

export default function TicketCheckout({ event: e }: { event: ListedEvent }) {
  const site = useSite();
  const topRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<TicketStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [f, setF] = useState({ name: "", email: "", phone: "" });
  // A name for each ticket after the buyer's own (kept if the count
  // goes down and back up).
  const [guestNames, setGuestNames] = useState<string[]>([]);
  const [agree, setAgree] = useState(false);
  const [discount, setDiscount] = useState<AppliedCode | null>(null);
  const cardHandle = useRef<CardHandle | null>(null);
  const [cardReady, setCardReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const reload = () =>
    fetchStatus(e.id).then((s) => {
      if (!s) return setFailed(true);
      setStatus(s);
      setQuantity((q) => Math.max(1, Math.min(q, s.left)));
    });

  useEffect(() => {
    let live = true;
    fetchStatus(e.id).then((s) => {
      if (!live) return;
      if (s) setStatus(s);
      else setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [e.id]);

  const onCardReady = useCallback((handle: CardHandle | null) => {
    cardHandle.current = handle;
    setCardReady(Boolean(handle));
  }, []);

  const unit = status?.priceCents ?? e.tickets?.priceCents ?? 0;
  // A free event: no card, no codes.
  const freeEvent = unit === 0;
  const before = unit * quantity;
  const off = discount ? centsOff(discount.rule, before) : 0;
  const total = before - off;
  // Free, or a code that covers it all: no card.
  const free = total === 0;
  const most = Math.min(MAX_PER_ORDER, status?.left ?? MAX_PER_ORDER);
  const okContact =
    f.name.trim().length > 1 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()) &&
    f.phone.replace(/\D/g, "").length >= 10;
  const guests = Array.from(
    { length: quantity - 1 },
    (_, i) => guestNames[i] ?? "",
  );
  const okGuests = guests.every((g) => g.trim().length > 1);
  const ready = okContact && okGuests && agree && (free || cardReady);
  const setGuest = (i: number, v: string) =>
    setGuestNames((list) => {
      const next = [...list];
      next[i] = v;
      return next;
    });

  const set = (k: keyof typeof f, v: string) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const submit = async () => {
    if (!ready) {
      setTried(true);
      return;
    }
    setPaying(true);
    setError(null);

    let token = "";
    if (!free) {
      const [givenName, ...rest] = f.name.trim().split(/\s+/);
      const result = await cardHandle.current!.tokenize({
        amount: (total / 100).toFixed(2),
        currencyCode: "USD",
        intent: "CHARGE",
        customerInitiated: true,
        sellerKeyedIn: false,
        billingContact: {
          givenName,
          familyName: rest.join(" "),
          email: f.email.trim(),
          phone: f.phone.trim(),
        },
      });
      if ("error" in result) {
        setError(result.error);
        setPaying(false);
        return;
      }
      token = result.token;
    }

    const request: TicketRequest = {
      code: discount?.code ?? "",
      token,
      quantity,
      name: f.name,
      email: f.email,
      phone: f.phone,
      guests: guests.map((g) => g.trim()),
      agree,
    };
    try {
      const res = await fetch(
        `/api/events/${encodeURIComponent(e.id)}/tickets`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        },
      );
      const data = (await res.json().catch(() => ({}))) as Partial<Done> & {
        error?: string;
      };
      if (!res.ok || !data.id) {
        setError(data.error ?? "Something went wrong. Please try again.");
        if (res.status === 409) reload();
        setPaying(false);
        return;
      }
      setDone(data as Done);
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setError(
        "We couldn't reach the site. Please check your connection and try again.",
      );
      setPaying(false);
    }
  };

  /* ---------- Done ---------- */
  if (done) {
    const first = f.name.trim().split(/\s+/)[0];
    return (
      <section className={styles.section}>
        <div ref={topRef} className={styles.anchor} />
        <div className={styles.inner}>
          <div className={styles.doneCard}>
            <span className={styles.doneIcon} aria-hidden='true' />
            {done.testMode && (
              <p className={styles.preview}>Test mode · paid with a test card</p>
            )}
            <h2 className={`h3 ${styles.doneTitle}`}>You&apos;re in, {first}.</h2>
            <p className={styles.doneLead}>
              {e.title}
              <br />
              {e.longDate} · {e.time}
            </p>
            <ol className={styles.nextList}>
              <li>
                {done.emailed ? (
                  <>
                    <strong>Check your email.</strong> Your{" "}
                    {free ? "confirmation" : "tickets"} went to {f.email.trim()}
                    .
                  </>
                ) : (
                  <>
                    <strong>You&apos;re on the list.</strong> Your email
                    didn&apos;t go out, so save this page.
                  </>
                )}
              </li>
              <li>
                <strong>{free ? "Spots" : "Tickets"}:</strong> {done.quantity}
                {free ? (
                  ", free"
                ) : (
                  <>
                    , {centsLabel(done.paidCents)} paid.{" "}
                    {done.receiptUrl && (
                      <a
                        href={done.receiptUrl}
                        className={styles.receipt}
                        target='_blank'
                        rel='noopener noreferrer'
                      >
                        See your receipt
                      </a>
                    )}
                  </>
                )}
              </li>
              {guests.length > 0 && (
                <li>
                  <strong>Coming with you:</strong>{" "}
                  {guests.map((g) => g.trim()).join(", ")}
                </li>
              )}
              <li>
                <strong>Where:</strong> {e.venue}
                {e.address ? `, ${e.address}` : ""}
              </li>
              <li>
                <strong>Questions?</strong> Text Dionna at{" "}
                {site.phone}.
              </li>
            </ol>
            <div className={styles.doneActions}>
              <Link href={eventPath(e)} className={styles.linkBtn}>
                Back to the event
              </Link>
              <Link href='/events' className={styles.linkBtn}>
                More events
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ---------- Not on sale ---------- */
  const closed =
    failed ||
    (status &&
      (!status.selling || status.over || status.left === 0 || !status.canPay));
  if (closed) {
    const why = failed
      ? "Tickets couldn't be loaded. Please refresh the page."
      : !status!.selling
        ? "Tickets for this event aren't on sale here."
        : status!.over
          ? "This event has already started."
          : status!.left === 0
            ? "This event is sold out."
            : "Online payment isn't available right now.";
    return (
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.doneCard}>
            <h2 className={`h3 ${styles.doneTitle}`}>{why}</h2>
            <p className={styles.doneLead}>
              Questions? Text Dionna at{" "}
              <a href={site.sms} className={styles.policyLink}>
                {site.phone}
              </a>
              .
            </p>
            <div className={styles.doneActions}>
              <Link href={eventPath(e)} className={styles.linkBtn}>
                Back to the event
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ---------- Checkout ---------- */
  return (
    <section className={styles.section}>
      <div ref={topRef} className={styles.anchor} />
      <div className={styles.inner}>
        <div className={styles.main}>
          <div className={styles.pane}>
            <h2 className={styles.paneTitle}>
              {free ? "Save your spot" : "Your tickets"}
            </h2>
            <p className={styles.paneLead}>
              {status
                ? `${status.left} ${status.left === 1 ? "spot" : "spots"} left. Up to ${MAX_PER_ORDER} per order.`
                : "Checking spots…"}
            </p>

            <div className={styles.block}>
              <p className={styles.blockTitle}>How many?</p>
              <div className={own.stepper}>
                <button
                  type='button'
                  className={own.stepBtn}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label='One fewer'
                >
                  −
                </button>
                <span className={own.count} aria-live='polite'>
                  {quantity}
                  <span className={own.countLabel}>
                    {free
                      ? quantity === 1
                        ? "spot"
                        : "spots"
                      : quantity === 1
                        ? "ticket"
                        : "tickets"}
                  </span>
                </span>
                <button
                  type='button'
                  className={own.stepBtn}
                  onClick={() => setQuantity((q) => Math.min(most, q + 1))}
                  disabled={quantity >= most}
                  aria-label='One more'
                >
                  +
                </button>
              </div>
            </div>

            <div className={styles.block}>
              <p className={styles.blockTitle}>Your details</p>
              <div className={styles.fields}>
                <label className={`${styles.field} ${styles.wide}`}>
                  <span className={styles.label}>Full name</span>
                  <input
                    className={styles.input}
                    value={f.name}
                    onChange={(ev) => set("name", ev.target.value)}
                    autoComplete='name'
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.label}>Email</span>
                  <input
                    className={styles.input}
                    type='email'
                    value={f.email}
                    onChange={(ev) => set("email", ev.target.value)}
                    autoComplete='email'
                  />
                </label>
                <label className={styles.field}>
                  <span className={styles.label}>Mobile phone</span>
                  <input
                    className={styles.input}
                    type='tel'
                    inputMode='tel'
                    placeholder='(602) 555-5555'
                    value={f.phone}
                    onChange={(ev) => set("phone", typePhone(ev.target.value))}
                    autoComplete='tel'
                  />
                </label>
              </div>
            </div>

            {guests.length > 0 && (
              <div className={styles.block}>
                <p className={styles.blockTitle}>Who&apos;s coming with you?</p>
                <p className={own.guestLead}>
                  Their {guests.length === 1 ? "name" : "names"}, so Dionna
                  knows who to expect.
                </p>
                <div className={styles.fields}>
                  {guests.map((g, i) => (
                    <label key={i} className={`${styles.field} ${styles.wide}`}>
                      <span className={styles.label}>
                        Guest {i + 2}&apos;s full name
                      </span>
                      <input
                        className={styles.input}
                        value={g}
                        aria-invalid={
                          (tried && g.trim().length < 2) || undefined
                        }
                        onChange={(ev) => setGuest(i, ev.target.value)}
                        autoComplete='off'
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {!freeEvent && (
              <div className={styles.block}>
                <DiscountCodeField
                  applied={discount}
                  checkFor={{
                    key: e.id,
                    kind: "tickets",
                    eventId: e.id,
                    day: e.start.slice(0, 10),
                    email: f.email.trim(),
                  }}
                  onApply={setDiscount}
                  onRemove={() => setDiscount(null)}
                />
              </div>
            )}

            {!free && (
              <div className={styles.block}>
                <p className={styles.blockTitle}>Payment</p>
                <SquareCard onReady={onCardReady} />
                <p className={styles.secure}>
                  Payments go through Square, and your card number never
                  touches this site.
                </p>
              </div>
            )}

            <div className={styles.block}>
              {!free && <p className={styles.policy}>{site.ticketPolicy}</p>}
              <label className={styles.check}>
                <input
                  type='checkbox'
                  checked={agree}
                  onChange={(ev) => setAgree(ev.target.checked)}
                />
                <span>
                  {free
                    ? "I'll text Dionna if I can't make it, so someone else can have my spot."
                    : "I understand the refund policy."}
                </span>
              </label>
            </div>

            {error && (
              <div className={styles.payError} role='alert'>
                <p>{error}</p>
              </div>
            )}

            <div className={styles.nav}>
              <Link href={eventPath(e)} className={styles.backBtn}>
                Back
              </Link>
              <button
                type='button'
                className={styles.primaryBtn}
                onClick={submit}
                disabled={paying || !status}
                aria-busy={paying}
              >
                {paying
                  ? free
                    ? "Saving…"
                    : "Paying…"
                  : free
                    ? quantity === 1
                      ? "Save my spot"
                      : `Save ${quantity} spots`
                    : `Pay ${centsLabel(total)}`}
                <span className={styles.btnCircle} aria-hidden='true'>
                  <Arrow className={styles.btnArrow} />
                </span>
              </button>
            </div>
            {tried && !ready && (
              <p className={styles.error} role='alert'>
                {!okContact
                  ? "Please check your name, email and phone."
                  : !okGuests
                    ? "Please add each guest's name."
                    : !agree
                    ? free
                      ? "Please tick the box above."
                      : "Please agree to the refund policy."
                    : "The card form isn't ready yet."}
              </p>
            )}
          </div>
        </div>

        <aside className={styles.side} aria-label='Your order'>
          <div className={styles.sticky}>
            <div className={styles.summary}>
              <p className={styles.summaryTitle}>Your order</p>
              <dl className={styles.rows}>
                <div className={styles.row}>
                  <dt>Event</dt>
                  <dd>{e.title}</dd>
                </div>
                <div className={styles.row}>
                  <dt>When</dt>
                  <dd>
                    {e.date} · {e.time}
                  </dd>
                </div>
                <div className={styles.row}>
                  <dt>Where</dt>
                  <dd>{e.venue}</dd>
                </div>
              </dl>
              <dl className={styles.totals}>
                <div className={styles.row}>
                  <dt>{freeEvent ? "Spots" : "Price"}</dt>
                  <dd>
                    {freeEvent ? quantity : `${quantity} × ${centsLabel(unit)}`}
                  </dd>
                </div>
                {off > 0 && discount && (
                  <div className={styles.row}>
                    <dt>Discount ({discount.code})</dt>
                    <dd>−{centsLabel(off)}</dd>
                  </div>
                )}
                <div className={`${styles.row} ${styles.today}`}>
                  <dt>Total</dt>
                  <dd>{centsLabel(total)}</dd>
                </div>
              </dl>
            </div>
            <a href={site.sms} className={styles.help}>
              Questions? Text Dionna at {site.phone}
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
