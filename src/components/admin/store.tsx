"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  BOOKINGS,
  CLIENTS,
  TIME_OFF,
  adminEvents,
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
import { sessionById } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";
import styles from "./store.module.css";

/** The admin's working data. Bookings made on the website and events
 *  added here are real and come from the database; the rest is sample
 *  data. Changes to bookings are kept in memory only for now, so a
 *  refresh puts them back. */

type Saved = { ok: true; id: string } | { ok: false; error: string };

/** What the Add booking page sends (see readAdminBooking on the server). */
export type NewBookingInput = {
  clientId: string | null;
  newClient: { name: string; email: string; phone: string; hadFirst: boolean } | null;
  sessionId: string;
  location: "studio" | "zoom";
  day: string;
  time: number;
  deposit: "paid" | "none";
  payMethod: PayMethod | null;
  note: string;
  notify: boolean;
};
type Created =
  | { ok: true; id: string; emailed: boolean }
  | { ok: false; error: string };
type Store = {
  user: AdminUser;
  /** Health details are for the owner only. */
  canSeeHealth: boolean;
  now: number;
  today: string;
  bookings: AdminBooking[];
  clients: Client[];
  timeOff: TimeOff[];
  events: AdminEvent[];
  /** Tickets bought on the site, as payments. */
  ticketPayments: Payment[];
  /** The real bookings and events have loaded (or failed to). */
  ready: boolean;
  /** Why the real bookings or events couldn't be loaded. */
  loadError: string | null;
  client: (id: string) => Client | undefined;
  setStatus: (id: string, status: BookingStatus) => void;
  payBalance: (id: string, method: PayMethod) => void;
  payDeposit: (id: string) => void;
  markReviewed: (id: string) => void;
  markSigned: (clientId: string) => void;
  addNote: (id: string, text: string) => void;
  reschedule: (id: string, day: string, start: number) => void;
  addBooking: (b: Omit<AdminBooking, "id">) => string;
  /** Saves a booking added by hand and adds it (and a new client) to the
   *  lists. */
  createBooking: (input: NewBookingInput) => Promise<Created>;
  addClient: (c: Omit<Client, "id">) => string;
  addTimeOff: (t: Omit<TimeOff, "id">) => void;
  removeTimeOff: (id: string) => void;
  saveEvent: (input: EventInput, id?: string) => Promise<Saved>;
  publishEvent: (id: string, published: boolean) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  toast: (message: string) => void;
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
  const [bookings, setBookings] = useState<AdminBooking[]>(BOOKINGS);
  const [clients, setClients] = useState<Client[]>(CLIENTS);
  const [timeOff, setTimeOff] = useState<TimeOff[]>(TIME_OFF);
  const [events, setEvents] = useState<AdminEvent[]>(adminEvents);
  const [ticketPayments, setTicketPayments] = useState<Payment[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const seq = useRef(1000);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The real bookings and events, added in front of the sample data.
  useEffect(() => {
    let live = true;
    loadLive().then((got) => {
      if (!live) return;
      if (got.bookings) {
        const { bookings: real, clients: people } = got.bookings;
        setBookings((list) => [...real, ...list.filter((b) => !b.online)]);
        setClients((list) => [...people, ...list.filter((c) => !c.online)]);
      }
      if (got.events) {
        const saved = got.events;
        setEvents((list) => [...saved, ...list.filter((e) => !e.saved)]);
      }
      setTicketPayments(got.tickets);
      setLoadError(got.error);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  // Keep "now" fresh so today's list and reminders stay right.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const today = todayAZ(new Date(now));

  const toast = (m: string) => {
    setMessage(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 3200);
  };

  const patch = (id: string, change: (b: AdminBooking) => AdminBooking) =>
    setBookings((list) => list.map((b) => (b.id === id ? change(b) : b)));

  const nextId = (prefix: string) => {
    seq.current += 1;
    return `${prefix}${seq.current}`;
  };

  const store: Store = {
    user,
    canSeeHealth: user.role === "owner",
    now,
    today,
    bookings,
    clients,
    timeOff,
    events,
    ticketPayments,
    ready,
    loadError,
    client: (id) => clients.find((c) => c.id === id),
    setStatus: (id, status) => {
      patch(id, (b) => ({
        ...b,
        status,
        ...(status === "cancelled" && { cancelledOn: today }),
      }));
      toast(
        status === "completed"
          ? "Marked as done"
          : status === "no-show"
            ? "Marked as a no-show"
            : status === "cancelled"
              ? "Booking cancelled"
              : "Booking restored",
      );
    },
    payBalance: (id, method) => {
      patch(id, (b) => ({ ...b, balance: { method, on: today } }));
      toast(`Balance marked paid · ${method}`);
    },
    payDeposit: (id) => {
      patch(id, (b) => {
        const s = sessionById(b.sessionId)!;
        return {
          ...b,
          depositLinkSent: false,
          depositPaid: b.location === "zoom" ? s.price : s.deposit,
        };
      });
      toast("Deposit marked paid");
    },
    markReviewed: (id) => {
      patch(id, (b) => ({ ...b, flagsReviewed: true }));
      toast("Marked as reviewed");
    },
    markSigned: (clientId) => {
      setClients((list) =>
        list.map((c) =>
          c.id === clientId ? { ...c, intakeSignedOn: today } : c,
        ),
      );
      toast("Form marked as signed");
    },
    addNote: (id, text) => {
      patch(id, (b) => ({ ...b, notes: [...b.notes, { on: today, text }] }));
      toast("Note added");
    },
    reschedule: (id, day, start) => {
      patch(id, (b) => ({ ...b, day, start, status: "confirmed" }));
      toast("Booking moved");
    },
    addBooking: (b) => {
      const id = nextId("n");
      setBookings((list) => [...list, { ...b, id }]);
      return id;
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
          return {
            ok: false,
            error: data?.error ?? "The booking couldn't be saved. Please try again.",
          };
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
        return {
          ok: false,
          error: "The admin couldn't reach the site. Check your connection and try again.",
        };
      }
    },
    addClient: (c) => {
      const id = nextId("k");
      setClients((list) => [...list, { ...c, id }]);
      return id;
    },
    addTimeOff: (t) => {
      setTimeOff((list) =>
        [...list, { ...t, id: nextId("t") }].sort((a, z) =>
          a.from.localeCompare(z.from),
        ),
      );
      toast("Time off added");
    },
    removeTimeOff: (id) => {
      setTimeOff((list) => list.filter((t) => t.id !== id));
      toast("Time off removed");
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
        return {
          ok: false,
          error: data?.error ?? "Couldn't save. Check your connection.",
        };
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
        toast(data?.error ?? "Couldn't change it. Try again.");
        return;
      }
      const saved = data.event;
      setEvents((list) => list.map((e) => (e.id === id ? saved : e)));
      toast(published ? "Published" : "Taken off the site");
    },
    deleteEvent: async (id) => {
      const res = await fetch(`/api/admin/events/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }).catch(() => null);
      if (!res?.ok) {
        const data = (await res?.json().catch(() => null)) as {
          error?: string;
        } | null;
        toast(data?.error ?? "Couldn't delete it. Try again.");
        return;
      }
      setEvents((list) => list.filter((e) => e.id !== id));
      toast("Event deleted");
    },
    toast,
  };

  return (
    <Ctx.Provider value={store}>
      {children}
      <div className={styles.toast} role='status' aria-live='polite'>
        {message && <span className={styles.bubble}>{message}</span>}
      </div>
    </Ctx.Provider>
  );
}

type Live = {
  bookings: { bookings: AdminBooking[]; clients: Client[] } | null;
  events: AdminEvent[] | null;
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
  const [bookings, events, tickets] = await Promise.all([
    read<{ bookings: AdminBooking[]; clients: Client[] }>("/api/admin/bookings"),
    read<{ events: AdminEvent[] }>("/api/admin/events"),
    read<{ payments: Payment[] }>("/api/admin/tickets"),
  ]);
  return {
    bookings,
    events: events?.events ?? null,
    tickets: tickets?.payments ?? [],
    error:
      bookings && events
        ? null
        : "Couldn't load the website's bookings and events. Refresh to try again.",
  };
}
