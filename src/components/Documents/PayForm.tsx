"use client";

import { useCallback, useRef, useState } from "react";
import SquareCard, {
  type CardHandle,
} from "@/components/BookPage/BookWizard/SquareCard";
import { celebrate } from "@/lib/celebrate";
import styles from "./Doc.module.css";

/** The card form on a payment link: Square's own field, then one button.
 *  The amount is fixed on the server; this only sends the card token. */
export default function PayForm({
  token,
  amount,
  contact,
  receiptPath,
}: {
  token: string;
  amount: number;
  contact: { name: string; email: string; phone: string };
  receiptPath: string;
}) {
  const card = useRef<CardHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState<{ receiptUrl: string | null } | null>(null);

  const onReady = useCallback((handle: CardHandle | null) => {
    card.current = handle;
    setReady(Boolean(handle));
  }, []);

  const pay = async () => {
    if (!card.current || paying) return;
    setPaying(true);
    setError("");
    const [givenName, ...rest] = contact.name.trim().split(/\s+/);
    const tokenized = await card.current.tokenize({
      amount: amount.toFixed(2),
      currencyCode: "USD",
      intent: "CHARGE",
      customerInitiated: true,
      sellerKeyedIn: false,
      billingContact: {
        givenName,
        familyName: rest.join(" "),
        email: contact.email,
        phone: contact.phone,
      },
    });
    if ("error" in tokenized) {
      setError(tokenized.error);
      setPaying(false);
      return;
    }
    const res = await fetch(`/api/pay/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenized.token }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      receiptUrl?: string | null;
      error?: string;
    } | null;
    setPaying(false);
    if (!res?.ok) {
      setError(
        data?.error ??
          "We couldn't reach the payment service. Your card wasn't charged. Please try again.",
      );
      return;
    }
    setPaid({ receiptUrl: data?.receiptUrl ?? null });
    celebrate();
  };

  if (paid) {
    return (
      <div className={styles.paidBox} role='status'>
        <p className={styles.paidTitle}>Thank you, it&apos;s paid!</p>
        <p className={styles.text}>
          A receipt is on its way to your email.{" "}
          <a href={receiptPath} className={styles.inlineLink}>
            View or print your receipt
          </a>
          {paid.receiptUrl && (
            <>
              {" · "}
              <a
                href={paid.receiptUrl}
                className={styles.inlineLink}
                target='_blank'
                rel='noopener noreferrer'
              >
                Square receipt
              </a>
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <div>
      <SquareCard onReady={onReady} />
      {error && (
        <p className={styles.payError} role='alert'>
          {error}
        </p>
      )}
      <button
        type='button'
        className={styles.payBtn}
        disabled={!ready || paying}
        aria-busy={paying}
        onClick={pay}
      >
        {paying ? "Paying…" : `Pay $${amount.toLocaleString("en-US")}`}
      </button>
      <p className={styles.muted} style={{ marginTop: "1.2rem" }}>
        Payments go through Square, and your card number never touches this
        site. HSA and FSA cards work like any card.
      </p>
    </div>
  );
}
