import type { Metadata } from "next";
import ForgotPassword from "@/components/admin/Login/ForgotPassword";

export const metadata: Metadata = {
  title: "Forgot password | Adeva4Wellness",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ForgotPassword />;
}
