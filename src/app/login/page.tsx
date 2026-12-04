import type { Metadata } from "next";
import Login from "@/components/admin/Login/Login";

export const metadata: Metadata = {
  title: "Sign in | Adeva4Wellness",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return <Login />;
}
