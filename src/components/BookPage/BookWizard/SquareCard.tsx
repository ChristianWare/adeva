"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./BookWizard.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

/** Square's own card field. The card number is typed into Square's frame
 *  and never reaches this site: Square hands back a one-time token, which
 *  the server uses to charge the card. */

type SquareConfig = {
  ready: boolean;
  environment: "sandbox" | "production";
  applicationId: string | null;
  locationId: string | null;
};

type TokenResult = {
  status: string;
  token?: string;
  errors?: { message?: string }[];
};

type SquareCardInstance = {
  attach: (selector: string | HTMLElement) => Promise<void>;
  tokenize: (details?: unknown) => Promise<TokenResult>;
  destroy: () => Promise<boolean>;
};

declare global {
  interface Window {
    Square?: {
      payments: (
        appId: string,
        locationId: string,
      ) => { card: (options?: unknown) => Promise<SquareCardInstance> };
    };
  }
}

export type VerificationDetails = {
  amount: string;
  currencyCode: "USD";
  intent: "CHARGE";
  customerInitiated: true;
  /** True when Dionna types in a card for a client on the phone. */
  sellerKeyedIn: boolean;
  billingContact: {
    givenName: string;
    familyName: string;
    email: string;
    phone: string;
  };
};

export type CardHandle = {
  /** The token, or a message to show when the card details aren't right. */
  tokenize: (
    details: VerificationDetails,
  ) => Promise<{ token: string } | { error: string }>;
};

const SCRIPT = {
  sandbox: "https://sandbox.web.squarecdn.com/v1/square.js",
  production: "https://web.squarecdn.com/v1/square.js",
};

/** Loads Square's script once per page. */
function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (window.Square) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`,
    );
    const script = existing ?? document.createElement("script");
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener("error", () => reject(new Error("load")), {
      once: true,
    });
    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

/** The look of Square's field, in the site's colours. */
const CARD_STYLE = {
  ".input-container": {
    borderColor: "#e3d7c9",
    borderRadius: "12px",
  },
  ".input-container.is-focus": { borderColor: "#633b2c" },
  ".input-container.is-error": { borderColor: "#9b3b2a" },
  ".message-text": { color: "#7a685d" },
  ".message-icon": { color: "#7a685d" },
  ".message-text.is-error": { color: "#9b3b2a" },
  ".message-icon.is-error": { color: "#9b3b2a" },
  input: { color: "#0f0f11", fontSize: "16px" },
  "input::placeholder": { color: "#a8998e" },
};

type State = "loading" | "ready" | "off" | "broken";

export default function SquareCard({
  onReady,
}: {
  /** Called with the field's handle once it's there, or null when it
   *  can't be shown or is taken away. */
  onReady: (handle: CardHandle | null) => void;
}) {
  const site = useSite();
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>("loading");
  const [testMode, setTestMode] = useState(false);
  const report = useRef(onReady);
  useEffect(() => {
    report.current = onReady;
  });

  useEffect(() => {
    let card: SquareCardInstance | null = null;
    let gone = false;

    (async () => {
      try {
        const res = await fetch("/api/book/config", { cache: "no-store" });
        const config = (await res.json()) as SquareConfig;
        if (gone) return;
        if (!config.ready || !config.applicationId || !config.locationId) {
          setState("off");
          report.current(null);
          return;
        }
        const test = config.environment === "sandbox";
        setTestMode(test);
        await loadScript(SCRIPT[config.environment]);
        if (gone || !window.Square || !box.current) return;
        const payments = window.Square.payments(
          config.applicationId,
          config.locationId,
        );
        // If Square ever refuses a style, show its plain field instead.
        card = await payments
          .card({ style: CARD_STYLE })
          .catch(() => payments.card());
        if (gone) {
          await card.destroy();
          return;
        }
        await card.attach(box.current);
        const ready = card;
        const cardHandle: CardHandle = {
          tokenize: async (details) => {
            try {
              const result = await ready.tokenize(details);
              if (result.status === "OK" && result.token) {
                return { token: result.token };
              }
              return {
                error:
                  result.errors?.[0]?.message ??
                  "Please check your card details.",
              };
            } catch {
              return { error: "Please check your card details." };
            }
          },
        };
        setState("ready");
        report.current(cardHandle);
      } catch (error) {
        console.error("[card]", error);
        if (gone) return;
        setState("broken");
        report.current(null);
      }
    })();

    return () => {
      gone = true;
      report.current(null);
      card?.destroy().catch(() => null);
    };
  }, []);

  if (state === "off" || state === "broken") {
    return (
      <div className={styles.cardOff} role='status'>
        <p>
          {state === "off"
            ? "Online payment isn't available right now."
            : "The card form couldn't load."}{" "}
          Please text Dionna at{" "}
          <a href={site.sms} className={styles.policyLink}>
            {site.phone}
          </a>{" "}
          to book{state === "broken" ? ", or refresh the page" : ""}.
        </p>
      </div>
    );
  }

  return (
    <>
      {testMode && (
        <p className={styles.preview}>
          Test mode · use card 4111 1111 1111 1111, CVV 111, any future date
          and ZIP 94103
        </p>
      )}
      <div
        ref={box}
        className={styles.squareCard}
        aria-busy={state === "loading"}
      />
      {state === "loading" && (
        <p className={styles.cardLoading}>Loading the secure card form…</p>
      )}
    </>
  );
}
