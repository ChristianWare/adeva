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
  type PayMethod,
  type TimeOff,
} from "@/lib/admin/data";
import type { AdminUser } from "@/lib/admin/auth";
import { sessionById } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";
import styles from "./store.module.css";

/** The admin preview's working copy of the sample data. Changes are kept
 *  in memory only, so a refresh puts everything back. */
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
  client: (id: string) => Client | undefined;
  setStatus: (id: string, status: BookingStatus) => void;
  payBalance: (id: string, method: PayMethod) => void;
  payDeposit: (id: string) => void;
  markReviewed: (id: string) => void;
  markSigned: (clientId: string) => void;
  addNote: (id: string, text: string) => void;
  reschedule: (id: string, day: string, start: number) => void;
  addBooking: (b: Omit<AdminBooking, "id">) => string;
  addClient: (c: Omit<Client, "id">) => string;
  addTimeOff: (t: Omit<TimeOff, "id">) => void;
  removeTimeOff: (id: string) => void;
  addEvent: (e: AdminEvent) => void;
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
  const [message, setMessage] = useState<string | null>(null);
  const seq = useRef(1000);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    addEvent: (e) => {
      setEvents((list) => [e, ...list]);
      toast("Event saved as a draft");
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
