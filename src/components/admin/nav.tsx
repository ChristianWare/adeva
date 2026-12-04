import type { ReactNode } from "react";
import {
  IconCalendar,
  IconClock,
  IconCog,
  IconDollar,
  IconHome,
  IconList,
  IconSliders,
  IconTicket,
  IconUsers,
} from "./icons";

export type NavItem = { title: string; href: string; icon: ReactNode };
export type NavGroup = { label: string; items: NavItem[] };

/** The admin's pages, grouped the way the side menu shows them. */
export const NAV: NavGroup[] = [
  {
    label: "Day to day",
    items: [
      { title: "Today", href: "/admin", icon: <IconHome /> },
      { title: "Bookings", href: "/admin/bookings", icon: <IconList /> },
      { title: "Calendar", href: "/admin/calendar", icon: <IconCalendar /> },
      { title: "Clients", href: "/admin/clients", icon: <IconUsers /> },
    ],
  },
  {
    label: "Events & money",
    items: [
      { title: "Events", href: "/admin/events", icon: <IconTicket /> },
      { title: "Payments", href: "/admin/payments", icon: <IconDollar /> },
    ],
  },
  {
    label: "Setup",
    items: [
      {
        title: "Sessions & prices",
        href: "/admin/sessions",
        icon: <IconSliders />,
      },
      { title: "Hours & time off", href: "/admin/hours", icon: <IconClock /> },
      { title: "Settings", href: "/admin/settings", icon: <IconCog /> },
    ],
  },
];

export const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
