"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/** The site keeps a page you've left in the background, just as it was,
 *  so going back to it is quick. That's wrong for a form: a booking that
 *  was saved, or one you chose to leave, would still be filled in the next
 *  time you open it. Wrapped in this, a form page starts fresh every time
 *  it's opened again.
 *
 *  (While the page is open nothing is reset; the form's own "Leave without
 *  saving?" card still guards half-filled work.) */
export default function FreshForm({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  // Runs as the page is left (put in the background, or closed): the next
  // visit gets a new copy of the form.
  useEffect(() => () => setRound((r) => r + 1), []);
  return <Fragment key={round}>{children}</Fragment>;
}
