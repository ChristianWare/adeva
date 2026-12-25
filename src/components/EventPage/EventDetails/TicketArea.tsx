"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import Button from "@/components/shared/Button/Button";
import styles from "./EventDetails.module.css";

const never = () => () => {};

/** The ticket card's button. Once the event has ended (its page stays up,
 *  linked from "Past events"), it says so and points to what's coming
 *  next. Checked in the browser, since the page itself is made ahead of
 *  time. */
export default function TicketArea({
  end,
  children,
}: {
  /** When the event ends (ISO). */
  end: string;
  children: ReactNode;
}) {
  const ended = useSyncExternalStore(
    never,
    () => Date.now() > new Date(end).getTime(),
    () => false,
  );
  if (!ended) return <>{children}</>;
  return (
    <>
      <p className={styles.soldOut}>This event has ended</p>
      <Button
        href='/events'
        text='See upcoming events'
        variant='outline'
        className={styles.button}
      />
    </>
  );
}
