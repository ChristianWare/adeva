/** The custom events the site sends to Plausible. Each one is a goal in
 *  Plausible (Site settings > Goals > Add goal > Custom event), with
 *  exactly this name, and shows on the admin's Analytics page. */
export const GOALS = {
  /** A booking paid online (the deposit, or in full). */
  bookingPaid: "Booking paid",
  /** A message sent from the Contact page. */
  contactSent: "Contact message sent",
} as const;

/** Pages that aren't site traffic: the admin, signing in, and clients'
 *  private links (their intake form, pay link and receipt), whose
 *  addresses hold client and booking IDs. */
export const UNTRACKED = /^\/(admin|login|intake|pay|receipt)(\/|$)/;

type Plausible = ((event: string, options?: object) => void) & {
  q?: unknown[];
};

/** Sends an event (a page view, or a goal) to Plausible. Until its script
 *  has loaded, events wait in its queue, the way Plausible's own snippet
 *  does it; where the script isn't loaded (local work, previews), they go
 *  nowhere. */
export function track(event: string, options?: object) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { plausible?: Plausible };
  w.plausible =
    w.plausible ||
    Object.assign(
      function (...args: unknown[]) {
        const p = w.plausible!;
        (p.q = p.q || []).push(args);
      },
      { q: [] as unknown[] },
    );
  w.plausible(event, options);
}
