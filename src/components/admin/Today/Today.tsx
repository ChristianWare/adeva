"use client";

import Image from "next/image";
import Link from "next/link";
import {
  addDays,
  atMs,
  byWhen,
  dueNow,
  flagsOf,
  money,
  paymentsFrom,
  sessionShort,
  shortDate,
} from "@/lib/admin/data";
import { formatDay } from "@/lib/bookingTimes";
import { IconCalendar, IconPlus, IconTicket } from "../icons";
import SetupChecklist from "../Guide/SetupChecklist";
import { useAdmin } from "../store";
import { BookingRow, Card, PageHead } from "../ui";
import ui from "../ui.module.css";
import NewSince from "./NewSince";
import styles from "./Today.module.css";

type Todo = {
  key: string;
  title: string;
  note: string;
  href: string;
  action?: { text: string; run: () => void };
  /** The button's words when it opens the booking. */
  open?: string;
};

/** How many balances to collect are listed before the rest fold into
 *  one line. */
const OWING_SHOWN = 5;

function greeting(now: number) {
  const h = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Phoenix",
      hour: "numeric",
      hour12: false,
    }).format(new Date(now)),
  );
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Today() {
  const {
    user,
    now,
    today,
    bookings,
    clients,
    client,
    events,
    canSeeHealth,
    markReviewed,
    toast,
  } = useAdmin();

  const live = bookings.filter((b) => b.status !== "cancelled");
  const todays = live.filter((b) => b.day === today).sort(byWhen);
  const weekEnd = addDays(today, 7);
  const ahead = live
    .filter((b) => b.day > today && b.day <= weekEnd)
    .sort(byWhen);
  const aheadDays = [...new Set(ahead.map((b) => b.day))];

  // Things for Dionna to act on. Sessions count as done on their own once
  // they're over, so only what needs her shows here.
  const todos: Todo[] = [];
  // Balances are listed most recent first, a few at a time; the rest are
  // one line that opens Payments.
  const owing: { todo: Todo; amount: number }[] = [];
  for (const b of [...bookings].sort(byWhen)) {
    const cl = client(b.clientId);
    const name = cl?.name ?? "Client";
    const href = `/admin/bookings/${b.id}`;
    const when = `${formatDay(b.day)} · ${sessionShort(b.sessionId)}`;
    const due = dueNow(b, now);
    if (due > 0) {
      owing.push({
        amount: due,
        todo: {
          key: `${b.id}-owed`,
          title: `Collect ${money(due)} from ${name}`,
          note: `Balance from ${when}`,
          href,
          open: "Record payment",
        },
      });
    }
    if (b.status !== "confirmed" || atMs(b.day, b.start) < now) continue;
    if (b.payLink) {
      const link = b.payLink;
      const what =
        link.kind === "balance"
          ? "balance"
          : link.kind === "full"
            ? "session"
            : "deposit";
      todos.push({
        key: `${b.id}-link`,
        title: `${name} hasn't paid the ${what} link yet`,
        note: `${money(link.amount)} · made ${shortDate(link.on)} · ${when}`,
        href,
        action: {
          text: "Copy link",
          run: () => {
            const url = `${window.location.origin}${link.path}`;
            navigator.clipboard
              .writeText(url)
              .then(() => toast("Link copied. Paste it in a text to them."))
              .catch(() => window.prompt("Copy this link:", url));
          },
        },
      });
    } else if (b.depositLinkSent && b.depositPaid === 0) {
      todos.push({
        key: `${b.id}-dep`,
        title: `${name} hasn't paid the deposit`,
        note: `Link sent ${shortDate(b.bookedOn)} · ${when}`,
        href,
      });
    }
    if (
      cl &&
      !cl.intakeSignedOn &&
      !todos.some((t) => t.key === `${cl.id}-form`)
    ) {
      todos.push({
        key: `${cl.id}-form`,
        title:
          cl.form?.state === "outdated" || cl.form?.state === "expired"
            ? `${name} needs to sign the new intake form`
            : `${name} hasn't signed the intake form`,
        note: when,
        href,
      });
    }
    if (flagsOf(cl).length > 0 && !b.flagsReviewed) {
      todos.push({
        key: `${b.id}-flags`,
        title: `Health notes to review for ${name}`,
        note: canSeeHealth ? `${flagsOf(cl).join(", ")} · ${when}` : when,
        href,
        action: canSeeHealth
          ? { text: "Mark reviewed", run: () => markReviewed(b.id) }
          : undefined,
      });
    }
  }

  owing.reverse();
  const shownOwing = owing.slice(0, OWING_SHOWN).map((o) => o.todo);
  const moreOwing = owing.slice(OWING_SHOWN);
  if (moreOwing.length > 0) {
    const sum = moreOwing.reduce((s, o) => s + o.amount, 0);
    shownOwing.push({
      key: "owed-more",
      title: `${moreOwing.length} more balance${moreOwing.length === 1 ? "" : "s"} to collect · ${money(sum)}`,
      note: "From older sessions. See them all under Payments > Still owed.",
      href: "/admin/payments",
      open: "Open Payments",
    });
  }
  todos.unshift(...shownOwing);

  // This month's numbers.
  const month = today.slice(0, 7);
  const monthName = new Date(`${month}-15T12:00:00-07:00`).toLocaleDateString(
    "en-US",
    { month: "long" },
  );
  const collected = paymentsFrom(bookings)
    .filter((p) => p.on.startsWith(month))
    .reduce((sum, p) => sum + p.amount, 0);
  const stillOwed = bookings.reduce((sum, b) => sum + dueNow(b, now), 0);
  const thisWeek = live.filter(
    (b) => b.day >= today && b.day <= addDays(today, 6),
  ).length;
  const newClients = clients.filter((c) => c.since.startsWith(month)).length;

  const next = events.find((e) => !e.draft && new Date(e.end).getTime() > now);

  return (
    <div>
      <PageHead
        title={`${greeting(now)}, ${user.name.split(" ")[0]}`}
        sub={`${formatDay(today, true)} · ${
          todays.length === 0
            ? "No sessions today"
            : `${todays.length} session${todays.length === 1 ? "" : "s"} today`
        }`}
      >
        <Link href='/admin/bookings/new' className={ui.btn}>
          <IconPlus /> Add booking
        </Link>
        <Link href='/admin/hours' className={`${ui.btn} ${ui.ghost}`}>
          <IconCalendar /> Block time
        </Link>
        <Link href='/admin/events/new' className={`${ui.btn} ${ui.ghost}`}>
          <IconTicket /> Add event
        </Link>
      </PageHead>

      <div className={ui.setupSlot}>
        <SetupChecklist />
      </div>

      <div className={ui.stack}>
        <div className={ui.tiles}>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Next 7 days</span>
            <span className={ui.tileValue}>{thisWeek}</span>
            <span className={ui.tileNote}>sessions booked</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Collected in {monthName}</span>
            <span className={ui.tileValue}>{money(collected)}</span>
            <span className={ui.tileNote}>deposits and balances</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Still owed</span>
            <span className={ui.tileValue}>{money(stillOwed)}</span>
            <span className={ui.tileNote}>from sessions that are over</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>New clients</span>
            <span className={ui.tileValue}>{newClients}</span>
            <span className={ui.tileNote}>so far in {monthName}</span>
          </div>
        </div>

        <NewSince />

        <div className={ui.cols}>
          <div className={`${ui.stack} ${ui.flat}`}>
            <div className={ui.o1}>
              <Card
                title='Today'
                action={
                  <Link href='/admin/calendar' className={ui.link}>
                    Open calendar
                  </Link>
                }
              >
                {todays.length === 0 ? (
                  <p className={ui.empty}>
                    Nothing booked today.
                    {ahead[0] &&
                      ` Next session: ${formatDay(ahead[0].day, true)}.`}
                  </p>
                ) : (
                  <div className={ui.rows}>
                    {todays.map((b) => (
                      <BookingRow key={b.id} b={b} />
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div className={ui.o3}>
              <Card
                title='The week ahead'
                action={
                  <Link href='/admin/bookings' className={ui.link}>
                    All bookings
                  </Link>
                }
              >
                {aheadDays.length === 0 ? (
                  <p className={ui.empty}>Nothing booked in the next 7 days.</p>
                ) : (
                  aheadDays.map((day) => {
                    const list = ahead.filter((b) => b.day === day);
                    return (
                      <div key={day} className={ui.dayGroup}>
                        <p className={ui.dayHead}>
                          <b>{formatDay(day, true)}</b>
                          {list.length} session{list.length === 1 ? "" : "s"}
                        </p>
                        <div className={ui.rows}>
                          {list.map((b) => (
                            <BookingRow key={b.id} b={b} />
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </Card>
            </div>
          </div>

          <div className={`${ui.stack} ${ui.flat}`}>
            <div className={ui.o2}>
              <Card title='Needs attention' count={todos.length}>
                {todos.length === 0 ? (
                  <p className={ui.empty}>All caught up.</p>
                ) : (
                  <div>
                    {todos.map((t) => (
                      <div key={t.key} className={ui.todo}>
                        <span className={ui.todoText}>
                          <span className={ui.todoTitle}>
                            <Link href={t.href}>{t.title}</Link>
                          </span>
                          <span className={ui.todoNote}>{t.note}</span>
                        </span>
                        {t.action ? (
                          <button
                            type='button'
                            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                            onClick={t.action.run}
                          >
                            {t.action.text}
                          </button>
                        ) : (
                          <Link
                            href={t.href}
                            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                          >
                            {t.open ?? "Open"}
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {next && (
              <div className={ui.o4}>
                <Card
                  green
                  title='Next event'
                  action={
                    <Link href='/admin/events' className={ui.link}>
                      All events
                    </Link>
                  }
                >
                  {next.photos[0] && (
                    <Link
                      href={`/admin/events/${next.id}`}
                      className={styles.nextPhoto}
                      aria-label={`Edit ${next.title}`}
                    >
                      <Image
                        src={next.photos[0].src}
                        alt=''
                        fill
                        sizes='(max-width: 768px) 100vw, 480px'
                      />
                    </Link>
                  )}
                  <p className={ui.cardTitle} style={{ fontSize: "2.8rem" }}>
                    {next.title}
                  </p>
                  <p className={ui.muted} style={{ margin: "1rem 0 1.8rem" }}>
                    {next.longDate} · {next.time}
                    <br />
                    {next.venue}
                  </p>
                  {next.mode === "tickets" ? (
                    <div className={ui.tile}>
                      <span className={ui.tileLabel}>Signed up</span>
                      <span className={ui.tileValue}>
                        {next.sold} of {next.spots}
                      </span>
                      <span className={ui.tileNote}>
                        {(next.spots ?? 0) - (next.sold ?? 0)} spots left
                      </span>
                    </div>
                  ) : (
                    <p className={ui.muted}>
                      Tickets are sold by the host, so sign-ups aren&apos;t
                      counted here.
                    </p>
                  )}
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
