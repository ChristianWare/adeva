import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell/AdminShell";

/** Dionna's admin. A preview for now: sample data, a made-up sign-in and
 *  nothing saved. Kept out of search engines. */
export const metadata: Metadata = {
  title: "Admin | Adeva4Wellness",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
