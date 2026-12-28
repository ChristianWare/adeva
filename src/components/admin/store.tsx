"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  codeEvents,
  type AdminBooking,
  type AdminEvent,
  type BookingStatus,
  type Client,
  type Payment,
  type PayMethod,
  type TimeOff,
} from "@/lib/admin/data";
import type { AdminUser } from "@/lib/admin/auth";
import type { EventInput } from "@/lib/eventInput";
import { todayAZ } from "@/lib/bookingTimes";
import type { StudioHours } from "@/lib/hours";
import type { ImportPlan, ImportRow } from "@/lib/squareImport";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
import Toasts, {
  toastMs,
  type ToastItem,
  type ToastKind,
} from "./Toasts/Toasts";

/** The admin's working data: the bookings, clients, events, hours and
 *  time off, all from the database. Every change is saved there. */

type Saved = { ok: true; id: string } | { ok: false; error: string };

/** What the Add booking page sends (see readAdminBooking on the server). */
export type NewBookingInput = {
  clientId: string | null;
  newClient: { name: string; email: string; phone: string; hadFirst: boolean } | null;
  /** Who the session is for, when it's a child. */
  child?: { name: string; dob: string } | null;
  /** A price for this one booking, in whole dollars, in place of the
   *  session's own. */
  price?: number | null;
  sessionId: string;
  location: "studio" | "zoom";
  day: string;
  time: number;
  deposit: "paid" | "none" | "link" | "card";
  payKind: "deposit" | "full";
  cardToken: string;
  payMethod: PayMethod | null;
  note: string;
  notify: boolean;
  /** No charge: the price is $0. */
  noCharge?: boolean;
  /** A discount code. */
  code?: string;
};
type Created =
  | { ok: true; id: string; emailed: boolean }
  | { ok: false; error: string };
/** For the changes that can email the client. */
export type NotifyOpts = { notify: boolean; message: string; refund?: boolean };
export type PayKind = "deposit" | "full" | "balance";
type Linked =
  { ok: true; url: string; emailed: boolean } | { ok: false; error: string };
export type Done = { ok: true } | { ok: false; error: string };
export type TrashIds = {
  bookings: string[];
  clients: string[];
  events: string[];
};
export type NewClientInput = { name: string; phone: string; email: string };
export type ClientDetailsInput = NewClientInput & {
  /** Had a first Biomagnetic session before: follow-ups are open. */
  priorFirstSession: boolean;
};
type Store = {
  user: AdminUser;
  /** Health details are for the owner only. */
  canSeeHealth: boolean;
  now: number;
  today: string;
  bookings: AdminBooking[];
  /** Bookings in Trash, until they're restored or deleted for good.
   *  Everything but Trash and Payments uses `bookings`, which leaves them
   *  out. */
  deletedBookings: AdminBooking[];
  clients: Client[];
  /** Clients in Trash (their bookings are in `deletedBookings`). */
  deletedClients: Client[];
  timeOff: TimeOff[];
  /** Studio hours (Hours & time off). */
  hours: StudioHours;
  events: AdminEvent[];
  /** Events in Trash. */
  deletedEvents: AdminEvent[];
  /** Tickets bought on the site, and payments kept after something was
   *  deleted for good. */
  ticketPayments: Payment[];
  /** The real bookings and events have loaded (or failed to). */
  ready: boolean;
  /** Why the real bookings or events couldn't be loaded. */
  loadError: string | null;
  /** A client, in Clients or in Trash. */
  client: (id: string) => Client | undefined;
  setStatus: (
    id: string,
    status: BookingStatus,
    opts?: NotifyOpts,
  ) => Promise<Done>;
  /** Marks the balance paid in person. The client's thank-you and
   *  receipt always go (when they have an email). */
  payBalance: (id: string, method: PayMethod) => Promise<Done>;
  markReviewed: (id: string) => Promise<Done>;
  /** Marks a client's form as signed on paper. */
  markSigned: (clientId: string) => Promise<Done>;
  /** Adds a note to a booking. */
  addNote: (id: string, text: string) => Promise<Done>;
  /** Who a booking is for: a child (the client is the parent), or null
   *  for the client themselves. */
  setChild: (
    id: string,
    child: { name: string; dob: string } | null,
  ) => Promise<Done>;
  /** A new price for one booking, in whole dollars, with a private
   *  reason for its history. An open payment link stops working. */
  setPrice: (id: string, price: number, reason: string) => Promise<Done>;
  reschedule: (
    id: string,
    day: string,
    start: number,
    opts?: NotifyOpts,
  ) => Promise<Done>;
  /** Makes a payment link (and emails it, if asked). */
  sendPayLink: (
    id: string,
    kind: PayKind,
    opts: { email: boolean; message: string },
  ) => Promise<Linked>;
  /** Charges a card Dionna typed in. */
  chargeCard: (id: string, kind: PayKind, token: string) => Promise<Done>;
  /** Saves a booking added by hand and adds it (and a new client) to the
   *  lists. */
  createBooking: (input: NewBookingInput) => Promise<Created>;
  /** Saves a new client (no booking yet). */
  createClient: (c: NewClientInput) => Promise<Saved>;
  /** Clients from Square's export: what would happen, or (with `save`)
   *  the import itself, adding the new and changed clients to the list. */
  importClients: (
    rows: ImportRow[],
    opts: { paper: boolean; save: boolean },
  ) => Promise<{ ok: true; plan: ImportPlan } | { ok: false; error: string }>;
  /** Saves Dionna's notes about a client. */
  saveClientNotes: (id: string, notes: string) => Promise<Done>;
  /** Saves a client's name, mobile, email and follow-ups switch. */
  saveClient: (id: string, details: ClientDetailsInput) => Promise<Done>;
  addTimeOff: (t: Omit<TimeOff, "id">) => Promise<Done>;
  removeTimeOff: (id: string) => Promise<Done>;
  saveHours: (h: StudioHours) => Promise<Done>;
  saveEvent: (input: EventInput, id?: string) => Promise<Saved>;
  publishEvent: (id: string, published: boolean) => Promise<void>;
  /** Moves bookings, clients (with their bookings) and events to Trash,
   *  where they can be restored for 30 days. */
  trash: (ids: Partial<TrashIds>) => Promise<Done>;
  /** Takes them out of Trash. */
  restore: (ids: Partial<TrashIds>) => Promise<Done>;
  /** Deletes them for good (payments stay in Payments). */
  deleteForGood: (ids: Partial<TrashIds>) => Promise<Done>;
  /** Deletes everything in Trash for good. */
  emptyTrash: () => Promise<Done>;
  /** Loads everything from the database again. */
  refresh: () => Promise<void>;
  /** A notice, bottom right: "Booking moved", or "Booking added · $175
   *  charged" (the part after " · " shows smaller). Success unless said. */
  toast: (message: string, kind?: ToastKind) => void;
};

const Ctx = createContext<Store | null>(null);

export function useAdmin() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useAdmin must be used inside the admin");
  return s;
}

export function AdminStore({
  user,
  children,
}: {
  user: AdminUser;
  children: ReactNode;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [deletedBookings, setDeleted] = useState<AdminBooking[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [deletedClients, setDeletedClients] = useState<Client[]>([]);
  const [timeOff, setTimeOff] = useState<TimeOff[]>([]);
  const site = useSite();
  const [hours, setHours] = useState<StudioHours>(site.hours);
  const [events, setEvents] = useState<AdminEvent[]>(codeEvents);
  const [deletedEvents, setDeletedEvents] = useState<AdminEvent[]>([]);
  const [ticketPayments, setTicketPayments] = useState<Payment[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seq = useRef(1000);

  /** Puts what was loaded from the database in place. */
  const apply = useCallback((got: Live) => {
    if (got.bookings) {
      setBookings(got.bookings.bookings);
      setDeleted(got.bookings.deleted ?? []);
      setClients(got.bookings.clients);
      setDeletedClients(got.bookings.deletedClients ?? []);
    }
    if (got.events) {
      const saved = got.events.filter((e) => !e.deletedAt);
      setEvents((list) => [...saved, ...list.filter((e) => !e.saved)]);
      setDeletedEvents(got.events.filter((e) => e.deletedAt));
    }
    if (got.hours) {
      setHours(got.hours.hours);
      setTimeOff(got.hours.timeOff);
    }
    setTicketPayments(got.tickets);
    setLoadError(got.error);
    setReady(true);
  }, []);

  // Everything from the database.
  useEffect(() => {
    let live = true;
    loadLive().then((got) => {
      if (live) apply(got);
    });
    return () => {
      live = false;
    };
  }, [apply]);

  // Keep "now" fresh so today's list and reminders stay right.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const today = todayAZ(new Date(now));

  const toast = (m: string, kind: ToastKind = "success") => {
    seq.current += 1;
    const item = { id: seq.current, message: m, kind, ms: toastMs(kind) };
    // At most three on screen: the oldest goes for a new one.
    setToasts((list) => [...list, item].slice(-3));
  };
  /** A change that didn't work: an error notice, and the reason for the
   *  card it came from. */
  const failed = (error: string) => {
    toast(error, "error");
    return { ok: false as const, error };
  };
  const toastGone = useCallback(
    (id: number) => setToasts((list) => list.filter((t) => t.id !== id)),
    [],
  );

  const patch = (id: string, change: (b: AdminBooking) => AdminBooking) =>
    setBookings((list) => list.map((b) => (b.id === id ? change(b) : b)));

  /** Sends a change to the admin's API: the reply, or the reason it
   *  failed (also shown as an error toast). */
  const send = async <T,>(
    url: string,
    method: string,
    body?: unknown,
  ): Promise<{ ok: true; data: T } | { ok: false; error: string }> => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as
        (T & { error?: string }) | null;
      if (!res.ok || !data) {
        return failed(
          data?.error ??
            noReason(res.status, "That couldn't be saved. Please try again."),
        );
      }
      return { ok: true, data };
    } catch {
      return failed(
        "The admin couldn't reach the site. Check your connection and try again.",
      );
    }
  };

  /** Saves a change to a real booking, then shows what was saved. With
   *  `notify`, the toast says whether the client's email went out. */
  const save = async (
    id: string,
    body: Record<string, unknown>,
    done: string,
  ): Promise<Done> => {
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => null)) as {
        booking?: AdminBooking;
        emailed?: boolean;
        refunded?: number;
        refundError?: string | null;
        error?: string;
      } | null;
      if (!res.ok || !data?.booking) {
        return failed(
          data?.error ??
            noReason(
              res.status,
              "That change couldn't be saved. Please try again.",
            ),
        );
      }
      const saved = data.booking;
      patch(id, () => saved);
      if (data.refundError) {
        // Cancelled, but the refund needs a hand.
        toast(`${done} · ${data.refundError}`, "error");
        return { ok: true };
      }
      toast(
        [
          done,
          data.refunded ? `$${data.refunded} refunded` : "",
          body.notify ? (data.emailed ? "email sent" : "email not sent") : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      return { ok: true };
    } catch {
      return failed(
        "The admin couldn't reach the site. Check your connection and try again.",
      );
    }
  };

  /** A change in Trash, then everything reloaded, since one change can
   *  move a client's bookings, their payments and the site's events. */
  const trashAction = async (
    action: "trash" | "restore" | "forever" | "empty",
    ids: Partial<TrashIds>,
    said: (n: number) => string,
  ): Promise<Done> => {
    const got = await send<{
      count?: number;
      restored?: number;
      stuck?: string[];
    }>("/api/admin/trash", "POST", { action, ...ids });
    if (!got.ok) return got;
    apply(await loadLive());
    const n = got.data.restored ?? got.data.count ?? 0;
    const stuck = got.data.stuck ?? [];
    if (stuck.length) {
      toast(
        `${stuck.join(", ")} couldn't come back · the time has been booked since, so ${stuck.length === 1 ? "it's" : "they're"} still in Trash`,
        "error",
      );
      if (n === 0)
        return {
          ok: false,
          error: "That time has been booked since, so it can't come back.",
        };
    } else toast(said(n));
    return { ok: true };
  };

  const store: Store = {
    user,
    canSeeHealth: user.role === "owner",
    now,
    today,
    bookings,
    deletedBookings,
    clients,
    deletedClients,
    timeOff,
    hours,
    events,
    deletedEvents,
    ticketPayments,
    ready,
    loadError,
    client: (id) =>
      clients.find((c) => c.id === id) ??
      deletedClients.find((c) => c.id === id),
    setStatus: async (id, status, opts) => {
      const done =
        status === "completed"
          ? "Marked as done"
          : status === "no-show"
            ? "Marked as a no-show"
            : status === "cancelled"
              ? "Booking cancelled"
              : "Booking restored";
      return save(id, { action: "status", status, ...opts }, done);
    },
    payBalance: async (id, method) => {
      return save(
        id,
        { action: "balance", method, notify: true, message: "" },
        `Balance marked paid · ${method}`,
      );
    },
    markReviewed: async (id) =>
      save(id, { action: "reviewed" }, "Marked as reviewed"),
    markSigned: async (clientId) => {
      const got = await send(
        `/api/admin/clients/${encodeURIComponent(clientId)}/form`,
        "POST",
        { action: "paper" },
      );
      if (!got.ok) return got;
      setClients((list) =>
        list.map((x) =>
          x.id === clientId
            ? {
                ...x,
                intakeSignedOn: today,
                form: x.form && {
                  ...x.form,
                  state: "valid",
                  signedOn: today,
                  paper: true,
                },
              }
            : x,
        ),
      );
      toast("Form marked as signed on paper");
      return { ok: true };
    },
    addNote: async (id, text) =>
      save(id, { action: "note", text }, "Note added"),
    setChild: async (id, child) =>
      save(
        id,
        { action: "child", child },
        child ? "Child saved" : "Set as not for a child",
      ),
    setPrice: async (id, price, reason) =>
      save(id, { action: "price", price, reason }, "Price changed"),
    reschedule: async (id, day, start, opts) =>
      save(
        id,
        { action: "reschedule", day, time: start, ...opts },
        "Booking moved",
      ),
    sendPayLink: async (id, kind, opts) => {
      try {
        const res = await fetch(
          `/api/admin/bookings/${encodeURIComponent(id)}/link`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind, ...opts }),
          },
        );
        const data = (await res.json().catch(() => null)) as {
          url?: string;
          emailed?: boolean;
          booking?: AdminBooking;
          error?: string;
        } | null;
        if (!res.ok || !data?.url || !data.booking) {
          return failed(
            data?.error ?? "The link couldn't be made. Please try again.",
          );
        }
        const saved = data.booking;
        patch(id, () => saved);
        toast(
          opts.email
            ? data.emailed
              ? "Link made and emailed"
              : "Link made · email not sent"
            : "Link made",
        );
        return { ok: true, url: data.url, emailed: Boolean(data.emailed) };
      } catch {
        return failed(
          "The admin couldn't reach the site. Check your connection and try again.",
        );
      }
    },
    chargeCard: async (id, kind, token) => {
      try {
        const res = await fetch(
          `/api/admin/bookings/${encodeURIComponent(id)}/charge`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind, token }),
          },
        );
        const data = (await res.json().catch(() => null)) as {
          booking?: AdminBooking;
          amount?: number;
          emailed?: boolean;
          error?: string;
        } | null;
        if (!res.ok || !data?.booking) {
          return failed(
            data?.error ?? "The card couldn't be charged. Please try again.",
          );
        }
        const saved = data.booking;
        patch(id, () => saved);
        toast(
          `$${data.amount} charged · ${data.emailed ? "receipt emailed" : "receipt not emailed"}`,
        );
        return { ok: true };
      } catch {
        return failed(
          "The admin couldn't reach the site. Check your connection and try again.",
        );
      }
    },
    createBooking: async (input) => {
      try {
        const res = await fetch("/api/admin/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json().catch(() => null)) as
          | { booking: AdminBooking; client: Client; emailed: boolean; error?: string }
          | null;
        if (!res.ok || !data?.booking) {
          return failed(
            data?.error ?? "The booking couldn't be saved. Please try again.",
          );
        }
        setBookings((list) => [data.booking, ...list]);
        // A client already in the list keeps everything it has.
        setClients((list) =>
          list.some((c) => c.id === data.client.id)
            ? list
            : [data.client, ...list],
        );
        return { ok: true, id: data.booking.id, emailed: data.emailed };
      } catch {
        return failed(
          "The admin couldn't reach the site. Check your connection and try again.",
        );
      }
    },
    createClient: async (c) => {
      const got = await send<{ client: Client }>(
        "/api/admin/clients",
        "POST",
        c,
      );
      if (!got.ok) return got;
      const saved = got.data.client;
      setClients((list) =>
        list.some((x) => x.id === saved.id) ? list : [saved, ...list],
      );
      toast(`${saved.name} added`);
      return { ok: true, id: saved.id };
    },
    importClients: async (rows, opts) => {
      const got = await send<{ plan: ImportPlan; clients?: Client[] }>(
        "/api/admin/clients/import",
        "POST",
        { rows, ...opts },
      );
      if (!got.ok) return got;
      const changed = got.data.clients ?? [];
      if (changed.length) {
        const ids = new Set(changed.map((c) => c.id));
        setClients((list) => [
          ...changed,
          ...list.filter((c) => !ids.has(c.id)),
        ]);
      }
      return { ok: true, plan: got.data.plan };
    },
    saveClientNotes: async (id, notes) => {
      const got = await send<{ notes: string }>(
        `/api/admin/clients/${encodeURIComponent(id)}`,
        "PATCH",
        { notes },
      );
      if (!got.ok) return got;
      setClients((list) =>
        list.map((c) =>
          c.id === id ? { ...c, notes: got.data.notes || undefined } : c,
        ),
      );
      toast("Notes saved");
      return { ok: true };
    },
    saveClient: async (id, details) => {
      const got = await send<{ client: Client; changed: number }>(
        `/api/admin/clients/${encodeURIComponent(id)}`,
        "PATCH",
        { details },
      );
      if (!got.ok) return got;
      const c = got.data.client;
      setClients((list) =>
        list.map((x) =>
          x.id === id
            ? {
                ...x,
                name: c.name,
                email: c.email,
                phone: c.phone,
                priorFirstSession: c.priorFirstSession,
              }
            : x,
        ),
      );
      toast(got.data.changed ? `${c.name} saved` : "Nothing to change");
      return { ok: true };
    },
    addTimeOff: async (t) => {
      const got = await send<{ timeOff: TimeOff[] }>(
        "/api/admin/time-off",
        "POST",
        t,
      );
      if (!got.ok) return got;
      setTimeOff(got.data.timeOff);
      toast(
        t.start === undefined
          ? "Time off added · those days can't be booked online"
          : "Time off added · clients can't book then",
      );
      return { ok: true };
    },
    removeTimeOff: async (id) => {
      const got = await send<{ timeOff: TimeOff[] }>(
        `/api/admin/time-off?id=${encodeURIComponent(id)}`,
        "DELETE",
      );
      if (!got.ok) return got;
      setTimeOff(got.data.timeOff);
      toast("Time off removed");
      return { ok: true };
    },
    saveHours: async (h) => {
      const got = await send<{ hours: StudioHours }>(
        "/api/admin/hours",
        "PUT",
        h,
      );
      if (!got.ok) return got;
      setHours(got.data.hours);
      toast("Hours saved · updated across the site");
      return { ok: true };
    },
    saveEvent: async (input, id) => {
      const res = await fetch(
        id ? `/api/admin/events/${encodeURIComponent(id)}` : "/api/admin/events",
        {
          method: id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        },
      ).catch(() => null);
      const data = (await res?.json().catch(() => null)) as {
        event?: AdminEvent;
        error?: string;
      } | null;
      if (!res?.ok || !data?.event) {
        return failed(data?.error ?? "Couldn't save. Check your connection.");
      }
      const saved = data.event;
      setEvents((list) =>
        id
          ? list.map((e) => (e.id === id ? saved : e))
          : [saved, ...list],
      );
      toast(saved.draft ? "Saved as a draft" : "Published");
      return { ok: true, id: saved.id };
    },
    publishEvent: async (id, published) => {
      const res = await fetch(`/api/admin/events/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published }),
      }).catch(() => null);
      const data = (await res?.json().catch(() => null)) as {
        event?: AdminEvent;
        error?: string;
      } | null;
      if (!res?.ok || !data?.event) {
        toast(data?.error ?? "Couldn't change it. Try again.", "error");
        return;
      }
      const saved = data.event;
      setEvents((list) => list.map((e) => (e.id === id ? saved : e)));
      toast(published ? "Published" : "Taken off the site");
    },
    trash: (ids) =>
      trashAction("trash", ids, (n) =>
        n === 1 ? "Moved to Trash" : `${n} moved to Trash`,
      ),
    restore: (ids) =>
      trashAction("restore", ids, (n) =>
        n === 1 ? "Restored" : `${n} restored`,
      ),
    deleteForGood: (ids) =>
      trashAction("forever", ids, (n) =>
        n === 1 ? "Deleted for good" : `${n} deleted for good`,
      ),
    emptyTrash: () => trashAction("empty", {}, () => "Trash emptied"),
    refresh: async () => apply(await loadLive()),
    toast,
  };

  return (
    <Ctx.Provider value={store}>
      {children}
      <Toasts items={toasts} onGone={toastGone} />
    </Ctx.Provider>
  );
}

/** What to say when the site replied without a reason (no JSON), by the
 *  reply's status. */
function noReason(status: number, fallback: string) {
  // The site doesn't have this action: an update that hasn't finished.
  if (status === 404 || status === 405) {
    return "The site isn't ready for that yet. Refresh the page and try again. If it keeps happening, the site needs restarting.";
  }
  // The site itself failed (a crash, not a refusal).
  if (status >= 500) {
    return `Something went wrong on the site (error ${status}). Refresh the page to see what was saved, then try again. The details are in the site's log.`;
  }
  return fallback;
}

type Live = {
  bookings: {
    bookings: AdminBooking[];
    deleted?: AdminBooking[];
    clients: Client[];
    deletedClients?: Client[];
  } | null;
  events: AdminEvent[] | null;
  hours: { hours: StudioHours; timeOff: TimeOff[] } | null;
  tickets: Payment[];
  error: string | null;
};

/** Reads the website's bookings and the saved events. */
async function loadLive(): Promise<Live> {
  const read = async <T,>(url: string): Promise<T | null> => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      return res.ok ? ((await res.json()) as T) : null;
    } catch {
      return null;
    }
  };
  const [bookings, events, tickets, hours] = await Promise.all([
    read<{
      bookings: AdminBooking[];
      deleted?: AdminBooking[];
      clients: Client[];
      deletedClients?: Client[];
    }>("/api/admin/bookings"),
    read<{ events: AdminEvent[] }>("/api/admin/events"),
    read<{ payments: Payment[] }>("/api/admin/tickets"),
    read<{ hours: StudioHours; timeOff: TimeOff[] }>("/api/admin/hours"),
  ]);
  return {
    bookings,
    events: events?.events ?? null,
    hours,
    tickets: tickets?.payments ?? [],
    error:
      bookings && events
        ? null
        : "Couldn't load the website's bookings and events. Refresh to try again.",
  };
}
