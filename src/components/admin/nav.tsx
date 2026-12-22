import type { ReactNode } from "react";
import {
  IconCalendar,
  IconChart,
  IconClock,
  IconCog,
  IconDollar,
  IconHistory,
  IconHome,
  IconImage,
  IconList,
  IconTag,
  IconTicket,
  IconTrash,
  IconUsers,
} from "./icons";

export type NavItem = {
  title: string;
  href: string;
  icon: ReactNode;
  /** Only in the owner's menu. */
  ownerOnly?: boolean;
};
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
      {
        title: "Discount codes",
        href: "/admin/discount-codes",
        icon: <IconTag />,
        ownerOnly: true,
      },
      { title: "Analytics", href: "/admin/analytics", icon: <IconChart /> },
      { title: "Brand assets", href: "/admin/assets", icon: <IconImage /> },
    ],
  },
  {
    label: "Setup",
    items: [
      { title: "Hours & time off", href: "/admin/hours", icon: <IconClock /> },
      { title: "Settings", href: "/admin/settings", icon: <IconCog /> },
      {
        title: "Change history",
        href: "/admin/history",
        icon: <IconHistory />,
        ownerOnly: true,
      },
      {
        title: "Trash",
        href: "/admin/trash",
        icon: <IconTrash />,
        ownerOnly: true,
      },
    ],
  },
];

/** The menu for a login: the ownerOnly pages are the owner's only. */
export const navFor = (owner: boolean): NavGroup[] =>
  NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => owner || !i.ownerOnly),
  }));

export const isActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
