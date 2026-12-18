"use client";

import { useCallback, useRef, useState } from "react";
import SquareCard, {
  type CardHandle,
} from "@/components/BookPage/BookWizard/SquareCard";
import {
  PAY_METHODS,
  money,
  owed,
  priceOf,
  shortDate,
  type AdminBooking,
  type PayMethod,
} from "@/lib/admin/data";
import { sessionById, ZOOM_PAID_IN_FULL } from "@/lib/bookingConfig";
import { IconCheck } from "../icons";
import { useAdmin, type PayKind } from "../store";
import { Field } from "../ui";
import ui from "../ui.module.css";

/** Taking money for a saved booking: a link the client pays online, a
 *  card Dionna types in while they're on the phone, or a payment taken
 *  in person (card reader, cash, Zelle, HSA/FSA). Also the open link, if
 *  one was sent, to copy or email again. */

type Mode = "link" | "card" | "person";

const KIND_NAME: Record<PayKind, string> = {
  deposit: "Deposit",
  full: "Full price",
  balance: "Balance",
};

/** What can be paid now, like lib/payments.ts on the server. */
export function kindsFor(b: AdminBooking): PayKind[] {
  if (b.status === "cancelled" || b.status === "no-show" || b.balance) {
    return [];
  }
  const s = sessionById(b.sessionId);
  const price = priceOf(b);
  // No charge: nothing to take.
  if (!s || price <= 0) return [];
  if (b.depositPaid === 0) {
    const zoomFull = b.location === "zoom" && ZOOM_PAID_IN_FULL;
    return zoomFull || s.deposit >= price ? ["full"] : ["deposit", "full"];
  }
  return b.depositPaid < price ? ["balance"] : [];
}

export function amountOf(b: AdminBooking, kind: PayKind) {
  const price = priceOf(b);
  if (kind === "full") return price;
  if (kind === "deposit") return sessionById(b.sessionId)?.deposit ?? 0;
  return price - b.depositPaid;
}

export default function TakePayment({
  b,
  first,
  email,
}: {
  b: AdminBooking;
  first: string;
  email: string;
}) {
  const admin = useAdmin();
  const kinds = kindsFor(b);
  const [mode, setMode] = useState<Mode | null>(null);
  const [picked, setPicked] = useState<PayKind | null>(null);
  const kind = picked && kinds.includes(picked) ? picked : kinds[0];
  const amount = kind ? amountOf(b, kind) : 0;
  const due = owed(b);

  const canEmail = Boolean(email);
  const [message, setMessage] = useState("");
  const [method, setMethod] = useState<PayMethod>("Card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const card = useRef<CardHandle | null>(null);
  const [cardReady, setCardReady] = useState(false);
  const onCardReady = useCallback((handle: CardHandle | null) => {
    card.current = handle;
    setCardReady(Boolean(handle));
  }, []);

  const fullUrl = (path: string) =>
    typeof window === "undefined" ? path : `${window.location.origin}${path}`;

  const copy = async (path: string) => {
    try {
      await navigator.clipboard.writeText(fullUrl(path));
      admin.toast("Link copied. Paste it in a text to them.");
    } catch {
      window.prompt("Copy this link:", fullUrl(path));
    }
  };

  const choose = (m: Mode) => {
    setMode(mode === m ? null : m);
    setError("");
    setMessage("");
  };

  const run = async (go: () => Promise<{ ok: boolean; error?: string }>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await go();
    setBusy(false);
    if (result.ok) setMode(null);
    else setError(result.error ?? "Something went wrong. Please try again.");
  };

  const makeLink = (sendIt: boolean) =>
    run(async () => {
      const r = await admin.sendPayLink(b.id, kind!, {
        email: sendIt,
        message: message.trim(),
      });
      if (r.ok && !sendIt) await copy(new URL(r.url).pathname);
      return r;
    });

  const charge = () =>
    run(async () => {
      if (!card.current)
        return { ok: false, error: "The card form isn't ready." };
      const tokenized = await card.current.tokenize({
        amount: amount.toFixed(2),
        currencyCode: "USD",
        intent: "CHARGE",
        customerInitiated: true,
        sellerKeyedIn: true,
        billingContact: {
          givenName: first,
          familyName: "",
          email,
          phone: "",
        },
      });
      if ("error" in tokenized) return { ok: false, error: tokenized.error };
      return admin.chargeCard(b.id, kind!, tokenized.token);
    });

  const markPaid = () => run(() => admin.payBalance(b.id, method));

  return (
    <div>
      {b.payLink && (
        <div className={ui.noteItem} style={{ marginTop: "2rem" }}>
          <small>Payment link sent · not paid yet</small>
          {money(b.payLink.amount)} {KIND_NAME[b.payLink.kind].toLowerCase()} ·
          made {shortDate(b.payLink.on)}
          {b.payLink.emailed ? " · emailed" : ""}
          <div className={ui.btnRow} style={{ marginTop: "1.2rem" }}>
            <button
              type='button'
              className={`${ui.btn} ${ui.small}`}
              onClick={() => copy(b.payLink!.path)}
            >
              Copy link
            </button>
            {canEmail && (
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                disabled={busy}
                onClick={() =>
                  run(() =>
                    admin.sendPayLink(b.id, b.payLink!.kind, {
                      email: true,
                      message: "",
                    }),
                  )
                }
              >
                Email it {b.payLink.emailed ? "again" : `to ${first}`}
              </button>
            )}
          </div>
        </div>
      )}

      {kinds.length > 0 && (
        <div style={{ marginTop: "2rem" }}>
          <p className={ui.label} style={{ marginBottom: "1rem" }}>
            Take a payment
          </p>
          <div className={ui.btnRow}>
            {(
              [
                ["link", "Send a payment link"],
                ["card", "Take a card now"],
                ["person", "Paid in person"],
              ] as [Mode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type='button'
                className={`${ui.btn} ${ui.small} ${mode === m ? ui.green : ui.ghost}`}
                aria-pressed={mode === m}
                onClick={() => choose(m)}
              >
                {label}
              </button>
            ))}
          </div>

          {mode && (
            <div className={ui.noteItem} style={{ marginTop: "1.4rem" }}>
              {mode !== "person" && kinds.length > 1 && (
                <div className={ui.chips} style={{ marginBottom: "1.2rem" }}>
                  {kinds.map((k) => (
                    <button
                      key={k}
                      type='button'
                      className={`${ui.chip} ${kind === k ? ui.chipOn : ""}`}
                      style={
                        kind === k
                          ? undefined
                          : { backgroundColor: "var(--secondary4)" }
                      }
                      onClick={() => setPicked(k)}
                    >
                      {KIND_NAME[k]} {money(amountOf(b, k))}
                    </button>
                  ))}
                </div>
              )}

              {mode === "link" && (
                <>
                  <small>
                    A {money(amount)} link they pay online. The time stays
                    theirs meanwhile.
                  </small>
                  {canEmail && (
                    <Field label='Add a note to the email (optional)'>
                      <textarea
                        className={ui.input}
                        value={message}
                        maxLength={1000}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={`Anything you'd like ${first} to know`}
                      />
                    </Field>
                  )}
                  <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                    {canEmail && (
                      <button
                        type='button'
                        className={ui.btn}
                        disabled={busy}
                        onClick={() => makeLink(true)}
                      >
                        {busy ? "Sending…" : `Email it to ${first}`}
                      </button>
                    )}
                    <button
                      type='button'
                      className={`${ui.btn} ${canEmail ? ui.ghost : ""}`}
                      disabled={busy}
                      onClick={() => makeLink(false)}
                    >
                      Copy link to text it
                    </button>
                  </div>
                </>
              )}

              {mode === "card" && (
                <>
                  <small>
                    Type in their card while they&apos;re on the phone.
                  </small>
                  <div style={{ marginTop: "1rem" }}>
                    <SquareCard onReady={onCardReady} />
                  </div>
                  <ReceiptNote email={email} />
                  <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.green}`}
                      disabled={busy || !cardReady}
                      onClick={charge}
                    >
                      {busy ? "Charging…" : `Charge ${money(amount)}`}
                    </button>
                  </div>
                </>
              )}

              {mode === "person" && (
                <>
                  <small>How did they pay the {money(due)}?</small>
                  <div className={ui.chips} style={{ marginTop: "0.8rem" }}>
                    {PAY_METHODS.map((m) => (
                      <button
                        key={m}
                        type='button'
                        className={`${ui.chip} ${method === m ? ui.chipOn : ""}`}
                        style={
                          method === m
                            ? undefined
                            : { backgroundColor: "var(--secondary4)" }
                        }
                        onClick={() => setMethod(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <ReceiptNote email={email} />
                  <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.green}`}
                      disabled={busy}
                      onClick={markPaid}
                    >
                      <IconCheck /> Mark {money(due)} paid
                    </button>
                  </div>
                </>
              )}

              {error && (
                <p className={ui.formError} role='alert'>
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Under a payment: where the receipt goes. It always goes; there's no
 *  switch. */
function ReceiptNote({ email }: { email: string }) {
  return (
    <p className={ui.muted} style={{ marginTop: "1.2rem", fontSize: "13px" }}>
      {email
        ? `Their thank-you and receipt (a PDF) go to ${email} as soon as it's paid.`
        : "There's no email on file, so no receipt is emailed."}
    </p>
  );
}
