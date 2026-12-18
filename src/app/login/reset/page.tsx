import type { Metadata } from "next";
import { Suspense } from "react";
import ResetPassword from "@/components/admin/Login/ResetPassword";

export const metadata: Metadata = {
  title: "Set a new password | Adeva4Wellness",
  robots: { index: false, follow: false },
};

export default function Page() {
  // The link's key is read in the browser.
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}
