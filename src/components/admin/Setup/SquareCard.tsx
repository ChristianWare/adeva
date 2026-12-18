"use client";

import { useCallback, useEffect, useState } from "react";
import type { SquareStatus } from "@/lib/square/types";
import { IconCheck, IconLock, IconX } from "../icons";
import { useAdmin } from "../store";
import { Card } from "../ui";
import ui from "../ui.module.css";
import styles from "./SquareCard.module.css";

type Load =
  | { state: "loading" }
  | { state: "error" }
  | { state: "ready"; status: SquareStatus };

/** What Square's Allow screen asks for, in plain words. Keep this in step
 *  with SQUARE_SCOPES in lib/square/config.ts. */
const ALLOWS = [
  "See your business name and locations",
  "Take card payments and refund them",
  "Look up a payment",
  "Add clients to your Square customer list, and look them up",
];

/** Where the trip to Square ended, sent back as ?square=… */
const NOTICES: Record<string, { text: string; good?: boolean }> = {
  connected: { text: "Square is connected.", good: true },
  denied: {
    text: "Square wasn't connected, because access wasn't allowed. Nothing changed.",
  },
  state: {
    text: "That connection attempt ran out of time. Press Connect Square to start again.",
  },
  failed: {
    text: "Square couldn't finish connecting, so nothing changed. Try again in a minute.",
  },
  forbidden: { text: "Only the owner can connect Square." },
  setup: { text: "Square isn't fully set up on this site yet." },
};

const day = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Phoenix",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const dayTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Phoenix",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Reads the ?square= result once, when the card first shows. */
function arrivedWith() {
  if (typeof window === "undefined") return null;
  const key = new URLSearchParams(window.location.search).get("square");
  return key && NOTICES[key] ? key : null;
}

type Reply = { ok: boolean; status: number; data: Record<string, unknown> };

async function send(method: string, url: string, body?: unknown) {
  try {
    const response = await fetch(url, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await response.json().catch(() => ({}))) as Reply["data"];
    return { ok: response.ok, status: response.status, data } as Reply;
  } catch {
    return {
      ok: false,
      status: 0,
      data: { error: "Couldn't reach the site. Check your connection." },
    } as Reply;
  }
}

/** The Square connection in Settings. The owner presses Connect, signs in
 *  at Square and taps Allow; from then on payments go to that account.
 *  No keys are typed or shown here. */
export default function SquareCard() {
  const { toast } = useAdmin();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [notice, setNotice] = useState<string | null>(arrivedWith);
  const [busy, setBusy] = useState<"check" | "location" | "disconnect" | null>(
    null,
  );
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const reply = await send("GET", "/api/admin/square");
    setLoad(
      reply.ok
        ? { state: "ready", status: reply.data as unknown as SquareStatus }
        : { state: "error" },
    );
  }, []);

  useEffect(() => {
    // The answer arrives later, so this sets nothing during the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  // Tidy the address bar, so a refresh doesn't show the notice again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("square")) return;
    url.searchParams.delete("square");
    window.history.replaceState(null, "", url.pathname + url.search);
  }, []);

  const status = load.state === "ready" ? load.status : null;
  const connection = status?.connection ?? null;
  const test = status?.environment === "sandbox";

  const check = async () => {
    setBusy("check");
    setError("");
    const reply = await send("POST", "/api/admin/square/check");
    if (reply.ok) toast("Square is connected and working");
    // 409: access is gone. The card says so itself once it reloads.
    else if (reply.status !== 409) {
      const why = String(reply.data.error ?? "That didn't work.");
      setError(why);
      toast(why, "error");
    }
    await refresh();
    setBusy(null);
  };

  const pick = async (locationId: string) => {
    setBusy("location");
    setError("");
    const reply = await send("PATCH", "/api/admin/square", { locationId });
    if (reply.ok) toast("Location saved");
    else {
      const why = String(reply.data.error ?? "That didn't work.");
      setError(why);
      toast(why, "error");
    }
    await refresh();
    setBusy(null);
  };

  const disconnect = async () => {
    setBusy("disconnect");
    setError("");
    const reply = await send("DELETE", "/api/admin/square");
    if (reply.ok) {
      toast("Square disconnected");
      setConfirming(false);
      setNotice(null);
    } else {
      const why = String(reply.data.error ?? "That didn't work.");
      setError(why);
      toast(why, "error");
    }
    await refresh();
    setBusy(null);
  };

  const mode = status ? (
    <span className={`${ui.pill} ${test ? ui.warn : ui.completed}`}>
      {test ? "Test mode" : "Live"}
    </span>
  ) : undefined;

  const connectLink = (text: string) => (
    <a
      className={`${ui.btn} ${ui.green}`}
      href='/api/admin/square/connect'
      data-square-connect
    >
      {text}
    </a>
  );

  const ownerOnly = (
    <p className={ui.locked}>
      <IconLock />
      <span>
        Only Dionna can connect or disconnect Square. This login can see the
        connection, but can&apos;t change it.
      </span>
    </p>
  );

  const usable = connection?.locations.filter((l) => l.active && l.cards) ?? [];
  const chosen = connection?.locations.find(
    (l) => l.id === connection.locationId,
  );

  return (
    <Card title='Square payments' action={mode}>
      <div className={styles.body}>
        {notice && (
          <p
            className={`${styles.notice} ${NOTICES[notice].good ? styles.good : ""}`}
            role='status'
          >
            <span className={styles.noticeText}>
              {NOTICES[notice].good && <IconCheck />}
              {NOTICES[notice].text}
            </span>
            <button
              type='button'
              className={styles.dismiss}
              aria-label='Dismiss'
              onClick={() => setNotice(null)}
            >
              <IconX />
            </button>
          </p>
        )}

        {load.state === "loading" && (
          <p className={ui.muted}>Checking the connection…</p>
        )}

        {load.state === "error" && (
          <div className={styles.block}>
            <p className={ui.muted}>
              The Square connection couldn&apos;t be loaded right now.
            </p>
            <div className={ui.btnRow}>
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                onClick={() => {
                  setLoad({ state: "loading" });
                  void refresh();
                }}
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {status && !status.ready && (
          <div className={styles.block}>
            <p className={ui.muted}>
              <span className={ui.strong}>
                Square isn&apos;t set up on this site yet.
              </span>{" "}
              This part is done by site support. Once it is, a Connect Square
              button shows here.
            </p>
            <ul className={styles.list}>
              {status.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        {status?.ready && !connection && (
          <div className={styles.block}>
            <p className={ui.muted}>
              <span className={ui.strong}>Not connected yet.</span> Connect your
              Square account and deposits and ticket payments go straight into
              it. You&apos;ll sign in at Square and tap Allow. Your Square
              password is never shared with this site.
            </p>
            <div>
              <p className={styles.listHead}>
                What the site will be able to do
              </p>
              <ul className={styles.list}>
                {ALLOWS.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
            {test && (
              <p className={styles.tip}>
                <span className={ui.strong}>Test mode.</span> Connect a Square
                test account, not the real one. Open that test account&apos;s
                Square Dashboard from the Square developer site first, in this
                same browser, then press Connect Square.
              </p>
            )}
            {status.canManage ? (
              <div className={ui.btnRow}>{connectLink("Connect Square")}</div>
            ) : (
              ownerOnly
            )}
          </div>
        )}

        {status?.ready && connection?.status === "revoked" && (
          <div className={styles.block}>
            <div className={styles.account}>
              <span className={styles.name}>{connection.businessName}</span>
              <span className={`${ui.pill} ${ui.noshow}`}>
                Needs reconnecting
              </span>
            </div>
            <p className={ui.muted}>
              <span className={ui.strong}>
                {connection.lastError ??
                  "Square says this site no longer has access."}
              </span>{" "}
              Card payments are paused until Square is connected again. Money
              already paid is safe in the Square account.
            </p>
            {status.canManage ? (
              <div className={ui.btnRow}>
                {connectLink("Connect again")}
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost}`}
                  disabled={busy !== null}
                  onClick={disconnect}
                >
                  {busy === "disconnect" ? "Removing…" : "Remove"}
                </button>
              </div>
            ) : (
              ownerOnly
            )}
          </div>
        )}

        {status?.ready && connection?.status === "active" && (
          <div className={styles.block}>
            <div className={styles.account}>
              <span className={styles.name}>{connection.businessName}</span>
              <span className={`${ui.pill} ${ui.confirmed}`}>
                <IconCheck /> Connected
              </span>
            </div>

            <dl className={ui.dl}>
              <div>
                <dt>Payments go to</dt>
                <dd>
                  {usable.length === 0 ? (
                    "No location can take cards yet"
                  ) : status.canManage && usable.length > 1 ? (
                    <select
                      className={ui.input}
                      aria-label='Location payments go to'
                      value={connection.locationId ?? ""}
                      disabled={busy !== null}
                      onChange={(e) => pick(e.target.value)}
                    >
                      {!chosen && <option value=''>Choose a location</option>}
                      {usable.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                          {l.place ? ` · ${l.place}` : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      {chosen?.name ?? usable[0].name}
                      {(chosen ?? usable[0]).place
                        ? ` · ${(chosen ?? usable[0]).place}`
                        : ""}
                    </>
                  )}
                </dd>
              </div>
              <div>
                <dt>Connected</dt>
                <dd>
                  {day.format(new Date(connection.connectedAt))} by{" "}
                  {connection.connectedBy}
                </dd>
              </div>
              <div>
                <dt>Access</dt>
                <dd>
                  Renews on its own. Last renewed{" "}
                  {day.format(new Date(connection.refreshedAt))}.
                </dd>
              </div>
              {connection.lastCheckedAt && (
                <div>
                  <dt>Last checked</dt>
                  <dd>{dayTime.format(new Date(connection.lastCheckedAt))}</dd>
                </div>
              )}
            </dl>

            {usable.length === 0 && (
              <p className={styles.tip}>
                <span className={ui.strong}>
                  This Square account can&apos;t take card payments yet.
                </span>{" "}
                Finish setting the account up in Square, then press Check
                connection.
              </p>
            )}

            {connection.lastError && (
              <p className={styles.tip}>
                <span className={ui.strong}>{connection.lastError}</span> The
                site will keep trying on its own.
              </p>
            )}

            <p className={ui.muted}>
              {test
                ? "Test mode: the booking page takes test cards only, and no real money moves."
                : "Deposits, payments and ticket sales from the website go to this Square account."}
            </p>

            {confirming ? (
              <div className={styles.confirm} role='group'>
                <p>
                  <span className={ui.strong}>Disconnect Square?</span> The site
                  won&apos;t be able to take card payments until you connect
                  again. Money already paid stays in your Square account.
                </p>
                <div className={ui.btnRow}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={busy !== null}
                    onClick={disconnect}
                  >
                    {busy === "disconnect"
                      ? "Disconnecting…"
                      : "Yes, disconnect"}
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    disabled={busy !== null}
                    onClick={() => setConfirming(false)}
                  >
                    Keep it connected
                  </button>
                </div>
              </div>
            ) : (
              <div className={ui.btnRow}>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                  disabled={busy !== null}
                  onClick={check}
                >
                  {busy === "check" ? "Checking…" : "Check connection"}
                </button>
                {status.canManage && (
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    disabled={busy !== null}
                    onClick={() => {
                      setError("");
                      setConfirming(true);
                    }}
                  >
                    Disconnect
                  </button>
                )}
              </div>
            )}

            {!status.canManage && ownerOnly}
          </div>
        )}

        {error && (
          <p className={styles.error} role='alert'>
            {error}
          </p>
        )}

        {status && (
          <details className={styles.details}>
            <summary>Setup details for site support</summary>
            <dl className={ui.dl}>
              <div>
                <dt>Mode</dt>
                <dd>
                  {test
                    ? "Sandbox (test). No real card is charged."
                    : "Production (live)."}
                </dd>
              </div>
              <div>
                <dt>Redirect URL</dt>
                <dd>
                  <code className={styles.code}>{status.redirectUrl}</code>
                  <span className={ui.hint}>
                    Enter exactly this as the Redirect URL on the app&apos;s
                    OAuth page in the Square developer site.
                  </span>
                </dd>
              </div>
            </dl>
          </details>
        )}
      </div>
    </Card>
  );
}
