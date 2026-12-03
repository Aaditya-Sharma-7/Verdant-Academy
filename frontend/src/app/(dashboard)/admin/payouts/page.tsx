import type { Metadata } from "next";
import { AdminPayoutsView } from "@/components/admin/AdminPayoutsView";

export const metadata: Metadata = {
  title: "Instructor Payouts | Admin | Verdant Learning",
  description: "Approve and manage instructor withdrawals and fund transfers.",
};

export default function AdminPayoutsPage() {
  return <AdminPayoutsView />;
}

