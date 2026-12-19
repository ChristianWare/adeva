"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ageOf,
  byWhen,
  dueNow,
  isDone,
  money,
  priceOf,
  sessionShort,
  shortDate,
  type AdminBooking,
} from "@/lib/admin/data";
import { formatTime } from "@/lib/bookingTimes";
import DataTable, { type Column } from "../DataTable/DataTable";
import { IconPlus } from "../icons";
import FormStatus from "../FormStatus";
import ClientEdit from "./ClientEdit";
import ClientNotes from "./ClientNotes";
import InTrash from "../Trash/InTrash";
import ItemHistory from "../History/ItemHistory";
import { useAdmin } from "../store";
import { Card, Flags, Locked, PageHead, StatusPill } from "../ui";
import ui from "../ui.module.css";

export default function ClientDetail({ id }: { id: string }) {
  const admin = useAdmin();
  const { bookings, today, now, canSeeHealth } = admin;
  const c = admin.client(id);
  const [editing, setEditing] = useState(false);

  if (!c) {
    return (
      <div>
        <PageHead
          title={admin.ready ? "Client not found" : "Loading…"}
          back={{ href: "/admin/clients", text: "Clients" }}
        />
        {admin.ready && (
          <p className={ui.empty}>
            This client couldn&apos;t be found. The link may be wrong.
          </p>
        )}
      </div>
    );
  }

  // In Trash, the page shows the same, with Restore and Delete for good
  // on top, and their bookings (in Trash with them).
  const trashed = Boolean(c.deletedAt);
  const mine = (trashed ? [...bookings, ...admin.deletedBookings] : bookings)
    .filter((b) => b.clientId === c.id)
    .sort(byWhen);
  const done = mine.filter((b) => isDone(b, now));
  const next = mine.find((b) => b.status === "confirmed" && b.day >= today);
  const paid = mine.reduce(
    (sum, b) =>
      sum + b.depositPaid + (b.balance ? priceOf(b) - b.depositPaid : 0),
    0,
  );
  const due = mine.reduce((sum, b) => sum + dueNow(b, now), 0);
  const paidOn = (b: AdminBooking) =>
    b.depositPaid + (b.balance ? priceOf(b) - b.depositPaid : 0);
  const history: Column<AdminBooking>[] = [
    {
      key: "date",
      label: "Date",
      width: "9rem",
      phoneOrder: 1,
      sort: (b) => `${b.day} ${String(b.start).padStart(4, "0")}`,
      firstDir: "desc",
      cell: (b) => (
        <Link href={`/admin/bookings/${b.id}`}>{shortDate(b.day, true)}</Link>
      ),
    },
    {
      key: "session",
      label: "Session",
      width: "minmax(0, 1.6fr)",
      phone: "main",
      phoneOrder: 3,
      sort: (b) => sessionShort(b.sessionId),
      cell: (b) => sessionShort(b.sessionId),
    },
    {
      key: "status",
      label: "Status",
      width: "minmax(0, 0.8fr)",
      phoneOrder: 2,
      phoneEnd: true,
      sort: (b) => b.status,
      cell: (b) => <StatusPill status={b.status} />,
    },
    {
      key: "paid",
      label: "Paid",
      width: "8rem",
      align: "right",
      phoneLabel: true,
      phoneOrder: 4,
      sort: (b) => paidOn(b),
      firstDir: "desc",
      cell: (b) => money(paidOn(b)),
    },
  ];
  const firstHere = done.some((b) => b.sessionId === "bio-first");
  const hadFirst = c.priorFirstSession || firstHere;

  return (
    <div>
      <PageHead
        title={c.name}
        note={trashed ? "(Currently in trash)" : undefined}
        sub={`Client since ${shortDate(c.since, true)}`}
        back={
          trashed
            ? { href: "/admin/trash", text: "Trash" }
            : { href: "/admin/clients", text: "Clients" }
        }
      >
        {!trashed && (
          <Link href='/admin/bookings/new' className={ui.btn}>
            <IconPlus /> Add booking
          </Link>
        )}
      </PageHead>

      <div className={ui.stack}>
        {trashed && c.deletedAt && (
          <InTrash
            what='client'
            name={c.name}
            deletedAt={c.deletedAt}
            ids={{ clients: [c.id] }}
            restoreNote='The bookings that went to Trash with them come back too.'
            forGoodNote={
              mine.length > 0 ? (
                <p>
                  Their{" "}
                  {mine.length === 1
                    ? "booking goes"
                    : `${mine.length} bookings go`}{" "}
                  with them, and their signed forms.
                </p>
              ) : (
                <p>Their signed forms go with them.</p>
              )
            }
          />
        )}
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
            <span className={ui.tileNote}>from sessions that are over</span>
          </div>
        </div>

        <div className={ui.cols}>
          <div className={ui.stack}>
            <Card title='Visit history'>
              <DataTable
                label='Visit history'
                rows={mine}
                columns={history}
                rowKey={(b) => b.id}
                rowHref={(b) => `/admin/bookings/${b.id}`}
                sort={{ key: "date", dir: "desc" }}
                empty='No bookings yet.'
                noun={["visit", "visits"]}
              />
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
                  {c.medications && (
                    <div>
                      <dt>Medications</dt>
                      <dd>{c.medications}</dd>
                    </div>
                  )}
                  {c.allergies && (
                    <div>
                      <dt>Allergies</dt>
                      <dd>{c.allergies}</dd>
                    </div>
                  )}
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
            <Card
              title='Contact'
              action={
                !trashed && canSeeHealth && !editing ? (
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    onClick={() => setEditing(true)}
                  >
                    Edit
                  </button>
                ) : undefined
              }
            >
              {editing && !trashed ? (
                <ClientEdit
                  client={c}
                  firstHere={firstHere}
                  onDone={() => setEditing(false)}
                />
              ) : (
                <dl className={ui.dl}>
                  <div>
                    <dt>Mobile</dt>
                    <dd>{c.phone || "Not given"}</dd>
                  </div>
                  <div>
                    <dt>Email</dt>
                    <dd>{c.email || "Not given"}</dd>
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
              )}
            </Card>

            {canSeeHealth ? (
              <ClientNotes client={c} readOnly={trashed} />
            ) : (
              <Card title='Notes'>
                <Locked what='Notes' />
              </Card>
            )}

            <Card title='Forms'>
              {canSeeHealth ? (
                <FormStatus client={c} />
              ) : (
                <Locked what='Signed forms' />
              )}
            </Card>

            <ItemHistory area='client' id={c.id} stamp={JSON.stringify(c)} />
          </div>
        </div>
      </div>
    </div>
  );
}
