"use client";

import type { ReactNode } from "react";
import {
  Bone,
  Lines,
  LoadingNote,
} from "@/components/shared/Skeleton/Skeleton";
import { PageHead } from "../ui";
import { useAdmin } from "../store";
import ui from "../ui.module.css";
import events from "../Events/Events.module.css";
import styles from "./AdminSkeleton.module.css";

/** The admin's screens while Dionna's bookings, clients and events load
 *  (once, when the admin opens): grey shapes in each screen's own layout.
 *  Before this, a screen showed as if it were empty ("No upcoming
 *  events") for a moment, then filled in. */

/** Shows a screen once the admin's data has loaded; its shapes until
 *  then. Wraps the screens in app/admin. */
export function AdminReady({
  fallback,
  children,
}: {
  fallback: ReactNode;
  children: ReactNode;
}) {
  const { ready } = useAdmin();
  return <>{ready ? children : fallback}</>;
}

/* ---------- The pieces ---------- */

/** A page's heading. With a title it's the real one, there at once; a
 *  title that depends on what's loading (a client's name) is a shape. */
function Head({
  title,
  back,
  actions = 0,
}: {
  title?: string;
  back?: boolean;
  actions?: number;
}) {
  const buttons =
    actions > 0
      ? Array.from({ length: actions }, (_, i) => (
          <Bone key={i} w={i === 0 ? "13rem" : "11rem"} h='4.2rem' r='99rem' />
        ))
      : null;
  if (title) {
    return (
      <PageHead title={title} sub={<Bone w='min(100%, 30rem)' h='1.5rem' />}>
        {buttons}
      </PageHead>
    );
  }
  return (
    <div>
      {back && <Bone w='8rem' h='1.3rem' className={styles.back} />}
      <div className={ui.head}>
        <div className={styles.headText}>
          <div className={ui.title}>
            <Lines n={1} last='min(100%, 11ch)' />
          </div>
          <Bone w='min(100%, 26rem)' h='1.5rem' className={styles.sub} />
        </div>
        {buttons && <div className={ui.actions}>{buttons}</div>}
      </div>
    </div>
  );
}

/** The row of number tiles (Today, Payments, a client's page). */
function Tiles({ n = 4 }: { n?: number }) {
  return (
    <div className={ui.tiles}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={ui.tile}>
          <Bone w='9rem' h='1.2rem' />
          <Bone w='8rem' h='3.6rem' />
          <Bone w='70%' h='1.3rem' />
        </div>
      ))}
    </div>
  );
}

/** A card: its title (a shape with the title's rule under it), then
 *  whatever goes inside. */
function CardShape({
  title = "14rem",
  children,
}: {
  title?: string | null;
  children: ReactNode;
}) {
  return (
    <div className={ui.card}>
      {title && (
        <div className={ui.cardHead}>
          <div className={ui.cardTitle}>
            <Bone w={title} h='2.4rem' />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

/** A table's rows: a few columns of shapes, with rules between. */
function Rows({ n = 6, cols = 5 }: { n?: number; cols?: number }) {
  const widths = ["9rem", "13rem", "16rem", "8rem", "6rem", "7rem"];
  return (
    <div className={styles.rows}>
      {Array.from({ length: n }, (_, r) => (
        <div
          key={r}
          className={styles.row}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }, (_, c) => (
            <Bone
              key={c}
              w={`min(100%, ${widths[(c + r) % widths.length]})`}
              h='1.4rem'
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Label and value lines, as in a booking's or client's details. */
function Pairs({ n = 4 }: { n?: number }) {
  return (
    <div className={styles.pairs}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={styles.pair}>
          <Bone w='7rem' h='1.3rem' />
          <Bone w={i % 2 ? "60%" : "82%"} h='1.4rem' />
        </div>
      ))}
    </div>
  );
}

/** Form fields: a label over a box, two across. */
function Fields({ n = 4 }: { n?: number }) {
  return (
    <div className={ui.fields}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={ui.field}>
          <Bone w='8rem' h='1.3rem' />
          <Bone w='100%' h='4.8rem' r='1.2rem' />
        </div>
      ))}
    </div>
  );
}

/* ---------- The screens ---------- */

export function TodaySkeleton() {
  return (
    <div>
      <LoadingNote what='Loading today' />
      <Head actions={3} />
      <div className={ui.stack}>
        <Tiles />
        <CardShape title='22rem'>
          <Rows n={3} cols={3} />
        </CardShape>
        <CardShape title='16rem'>
          <Rows n={3} cols={3} />
        </CardShape>
      </div>
    </div>
  );
}

export function BookingsSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading bookings' />
      <Head title='Bookings' actions={1} />
      <div className={styles.toolbar}>
        <div className={ui.chips}>
          {["10rem", "7rem", "11rem", "6rem"].map((w) => (
            <Bone key={w} w={w} h='3.4rem' r='99rem' />
          ))}
        </div>
        <Bone w='min(100%, 30rem)' h='4rem' r='99rem' />
      </div>
      <CardShape title={null}>
        <Rows n={7} cols={6} />
      </CardShape>
    </div>
  );
}

export function ClientsSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading clients' />
      <Head title='Clients' actions={2} />
      <div className={styles.toolbar}>
        <Bone w='min(100%, 30rem)' h='4rem' r='99rem' />
      </div>
      <CardShape title={null}>
        <Rows n={8} cols={5} />
      </CardShape>
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading the calendar' />
      <Head title='Calendar' actions={1} />
      <div className={ui.cols}>
        <CardShape title='18rem'>
          <div className={styles.month}>
            {Array.from({ length: 35 }, (_, i) => (
              <Bone
                key={i}
                w='100%'
                h='auto'
                r='1.2rem'
                className={styles.day}
              />
            ))}
          </div>
        </CardShape>
        <CardShape title='20rem'>
          <Bone w='100%' h='7rem' r='1.2rem' />
          <Bone w='70%' h='1.4rem' className={styles.gap} />
        </CardShape>
      </div>
    </div>
  );
}

export function PaymentsSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading payments' />
      <Head title='Payments' actions={2} />
      <div className={ui.stack}>
        <Bone w='14rem' h='3.4rem' r='99rem' />
        <Tiles />
        <div className={ui.cols}>
          <CardShape title='24rem'>
            <Rows n={6} cols={5} />
          </CardShape>
          <CardShape title='12rem'>
            <Rows n={5} cols={2} />
          </CardShape>
        </div>
      </div>
    </div>
  );
}

export function EventsSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading events' />
      <Head title='Events' actions={1} />
      <div className={events.list}>
        {[0, 1].map((i) => (
          <div key={i} className={events.event}>
            <Bone className={events.photo} h='auto' r='1.4rem' />
            <div className={events.body}>
              <div className={events.tags}>
                <Bone w='9rem' h='2.6rem' r='99rem' />
                <Bone w='13rem' h='2.6rem' r='99rem' />
              </div>
              <div className={ui.cardTitle}>
                <Bone w='min(100%, 24rem)' h='2.4rem' />
              </div>
              <Bone w='min(100%, 30rem)' h='1.4rem' />
              <Bone w='18rem' h='1.4rem' />
              <Bone w='min(100%, 42rem)' h='0.8rem' r='99rem' />
              <div className={ui.btnRow}>
                {["11rem", "6rem", "13rem", "8rem"].map((w) => (
                  <Bone key={w} w={w} h='3.6rem' r='99rem' />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A booking's page: session and notes on the left, payment on the right. */
export function BookingSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading the booking' />
      <Head back />
      <div className={ui.cols}>
        <div className={ui.stack}>
          <CardShape title='11rem'>
            <Pairs n={4} />
            <div className={`${ui.btnRow} ${styles.gap}`}>
              {["13rem", "11rem", "14rem"].map((w) => (
                <Bone key={w} w={w} h='4rem' r='99rem' />
              ))}
            </div>
          </CardShape>
          <CardShape title='18rem'>
            <Pairs n={2} />
          </CardShape>
          <CardShape title='16rem'>
            <Bone w='100%' h='9rem' r='1.2rem' />
          </CardShape>
        </div>
        <div className={ui.stack}>
          <CardShape title='12rem'>
            <Pairs n={3} />
            <Bone w='100%' h='auto' r='1.2rem' className={styles.receipt} />
          </CardShape>
        </div>
      </div>
    </div>
  );
}

/** A client's page: their numbers, then visits and health beside contact,
 *  notes and forms. */
export function ClientSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading the client' />
      <Head back actions={1} />
      <div className={ui.stack}>
        <Tiles />
        <div className={ui.cols}>
          <div className={ui.stack}>
            <CardShape title='16rem'>
              <Rows n={3} cols={4} />
            </CardShape>
            <CardShape title='18rem'>
              <Pairs n={5} />
            </CardShape>
          </div>
          <div className={ui.stack}>
            <CardShape title='11rem'>
              <Pairs n={3} />
            </CardShape>
            <CardShape title='9rem'>
              <Bone w='80%' h='1.4rem' />
            </CardShape>
            <CardShape title='9rem'>
              <Pairs n={2} />
            </CardShape>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The event form: its sections on the left, tickets on the right. */
export function EventFormSkeleton() {
  return (
    <div>
      <LoadingNote what='Loading the event' />
      <Head back />
      <div className={ui.cols}>
        <div className={ui.stack}>
          <CardShape title='13rem'>
            <Bone w='6rem' h='1.3rem' />
            <Bone w='100%' h='4.8rem' r='1.2rem' className={styles.gapSmall} />
            <div className={styles.gap}>
              <Fields n={6} />
            </div>
          </CardShape>
          <CardShape title='20rem'>
            <Bone w='100%' h='26rem' r='1.2rem' />
          </CardShape>
          <CardShape title='9rem'>
            <Bone w='100%' h='14rem' r='1.6rem' />
          </CardShape>
        </div>
        <div className={ui.stack}>
          <CardShape title='10rem'>
            <Bone w='100%' h='9rem' r='1.6rem' />
            <div className={styles.gap}>
              <Fields n={2} />
            </div>
            <Bone w='14rem' h='4.4rem' r='99rem' className={styles.gap} />
          </CardShape>
          <CardShape title='10rem'>
            <Rows n={2} cols={1} />
          </CardShape>
        </div>
      </div>
    </div>
  );
}
