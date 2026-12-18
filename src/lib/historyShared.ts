/** Change history: the parts the admin pages share with the server. Safe
 *  to import anywhere. (lib/history.ts records and reads it.) */

export type HistoryArea =
  "booking" | "client" | "event" | "discount" | "settings" | "account";

export const HISTORY_AREAS: { key: HistoryArea; label: string }[] = [
  { key: "booking", label: "Bookings" },
  { key: "client", label: "Clients" },
  { key: "event", label: "Events" },
  { key: "discount", label: "Discount codes" },
  { key: "settings", label: "Settings" },
  { key: "account", label: "Logins" },
];

export type HistoryEntry = {
  id: string;
  /** ISO time. */
  at: string;
  who: string;
  adminId: string | null;
  area: HistoryArea;
  targetId: string | null;
  label: string;
  action: string;
  /** Where to open it, while it's still there. */
  href: string | null;
};

export type HistoryPage = {
  entries: HistoryEntry[];
  /** Everyone who has changed something, for the filter. */
  people: { id: string; name: string }[];
  /** More to show: pass the last entry as `before` ("time|id"). */
  more: boolean;
};

/** Changes kept this long, then deleted on their own. */
export const KEEP_HISTORY_DAYS = 730;
