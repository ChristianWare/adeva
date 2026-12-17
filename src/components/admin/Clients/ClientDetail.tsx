"use client";

import Link from "next/link";
import {
  ageOf,
  byWhen,
  money,
  owed,
  priceOf,
  sessionShort,
  shortDate,
} from "@/lib/admin/data";
import { formatTime } from "@/lib/bookingTimes";
import { IconFile, IconPlus } from "../icons";
import { useAdmin } from "../store";
import { Card, Flags, Locked, PageHead, StatusPill } from "../ui";
import ui from "../ui.module.css";
import styles from "./Clients.module.css";

export default function ClientDetail({ id }: { id: string }) {
  const admin = useAdmin();
  const { bookings, today, canSeeHealth } = admin;
  const c = admin.client(id);

  if (!c) {
    return (
      <div>
        <PageHead
          title={admin.ready ? "Client not found" : "Loading…"}
          back={{ href: "/admin/clients", text: "Clients" }}
        />
        {admin.ready && (
          <p className={ui.empty}>
            This client isn&apos;t here any more. Sample clients added during a
            visit are cleared when the page is refreshed.
          </p>
        )}
      </div>
    );
  }

  const mine = bookings.filter((b) => b.clientId === c.id).sort(byWhen);
  const done = mine.filter((b) => b.status === "completed");
  const next = mine.find((b) => b.status === "confirmed" && b.day >= today);
  const paid = mine.reduce(
    (sum, b) =>
      sum + b.depositPaid + (b.balance ? priceOf(b) - b.depositPaid : 0),
    0,
  );
  const due = mine.reduce(
    (sum, b) => sum + (b.status === "completed" ? owed(b) : 0),
    0,
  );
  const hadFirst =
    c.priorFirstSession || done.some((b) => b.sessionId === "bio-first");

  return (
    <div>
      <PageHead
        title={c.name}
        sub={`Client since ${shortDate(c.since, true)}`}
        back={{ href: "/admin/clients", text: "Clients" }}
      >
        <Link href='/admin/bookings/new' className={ui.btn}>
          <IconPlus /> Add booking
        </Link>
      </PageHead>

      <div className={ui.stack}>
        <div className={ui.tiles}>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Visits</span>
            <span className={ui.tileValue}>{done.length}</span>
            <span className={ui.tileNote}>finished sessions</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Next visit</span>
            <span className={ui.tileValue}>
              {next ? shortDate(next.day) : "None"}
            </span>
            <span className={ui.tileNote}>
              {next ? formatTime(next.start) : "Nothing booked"}
            </span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Paid so far</span>
            <span className={ui.tileValue}>{money(paid)}</span>
            <span className={ui.tileNote}>deposits and balances</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Owes</span>
            <span className={ui.tileValue}>{money(due)}</span>
            <span className={ui.tileNote}>from finished sessions</span>
          </div>
        </div>

        <div className={ui.cols}>
          <div className={ui.stack}>
            <Card title='Visit history'>
              {mine.length === 0 ? (
                <p className={ui.empty}>No bookings yet.</p>
              ) : (
                <div className={ui.table}>
                  <div className={`${ui.tr} ${ui.th} ${styles.history}`}>
                    <span>Date</span>
                    <span>Session</span>
                    <span>Status</span>
                    <span className={ui.num}>Paid</span>
                  </div>
                  {[...mine].reverse().map((b) => (
                    <div key={b.id} className={`${ui.tr} ${styles.history}`}>
                      <Link href={`/admin/bookings/${b.id}`}>
                        {shortDate(b.day)}
                      </Link>
                      <span>{sessionShort(b.sessionId)}</span>
                      <span>
                        <StatusPill status={b.status} />
                      </span>
                      <span className={ui.num} data-label='Paid'>
                        {money(
                          b.depositPaid +
                            (b.balance ? priceOf(b) - b.depositPaid : 0),
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title='Health & goals'>
              {canSeeHealth ? (
                <dl className={ui.dl}>
                  <div>
                    <dt>Health checklist</dt>
                    <dd>
                      {c.conditions.length ? (
                        <Flags items={c.conditions} />
                      ) : c.intakeSignedOn ? (
                        "Nothing checked"
                      ) : (
                        "Waiting on the form"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Also listed</dt>
                    <dd>
                      {c.alsoListed.length ? (
                        <Flags items={c.alsoListed} />
                      ) : (
                        "Nothing"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Goals</dt>
                    <dd>
                      {c.goals.length
                        ? c.goals.map((g) => <div key={g}>{g}</div>)
                        : "None given yet"}
                    </dd>
                  </div>
                  <div>
                    <dt>Emergency contact</dt>
                    <dd>
                      {c.emergency
                        ? [
                            c.emergency.name,
                            c.emergency.relation,
                            c.emergency.phone,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : "Not given yet"}
                    </dd>
                  </div>
                  <div>
                    <dt>Photos &amp; testimonials</dt>
                    <dd>
                      {c.photoRelease
                        ? "Yes, agreed to the release"
                        : "No release"}
                    </dd>
                  </div>
                </dl>
              ) : (
                <Locked />
              )}
            </Card>
          </div>

          <div className={ui.stack}>
            <Card title='Contact'>
              <dl className={ui.dl}>
                <div>
                  <dt>Mobile</dt>
                  <dd>{c.phone}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{c.email}</dd>
                </div>
                {c.dob && (
                  <div>
                    <dt>Date of birth</dt>
                    <dd>
                      {shortDate(c.dob, true)} · {ageOf(c.dob, today)}
                    </dd>
                  </div>
                )}
                {c.occupation && (
                  <div>
                    <dt>Occupation</dt>
                    <dd>{c.occupation}</dd>
                  </div>
                )}
                {c.child && (
                  <div>
                    <dt>Child</dt>
                    <dd>
                      {c.child.name} · born {shortDate(c.child.dob, true)}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Follow-ups</dt>
                  <dd>
                    {hadFirst
                      ? "Can book Biomagnetic follow-ups"
                      : "Opens after a first Biomagnetic session"}
                  </dd>
                </div>
              </dl>
            </Card>

            <Card title='Forms'>
              {canSeeHealth ? (
                <div className={ui.todo}>
                  <span className={ui.todoText}>
                    <span className={ui.todoTitle}>
                      Intake &amp; consent form
                    </span>
                    <span className={ui.todoNote}>
                      {c.intakeSignedOn
                        ? `Signed ${shortDate(c.intakeSignedOn, true)}`
                        : "Not signed yet"}
                    </span>
                  </span>
                  {c.intakeSignedOn ? (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      onClick={() =>
                        admin.toast("The signed PDF opens here once it's live")
                      }
                    >
                      <IconFile /> View form
                    </button>
                  ) : (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.small}`}
                      onClick={() => admin.toast("Form link sent again")}
                    >
                      Send link again
                    </button>
                  )}
                </div>
              ) : (
                <Locked what='Signed forms' />
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
