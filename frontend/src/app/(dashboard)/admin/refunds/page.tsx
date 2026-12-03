import type { Metadata } from "next";
import { AdminRefundsView } from "@/components/admin/AdminRefundsView";

export const metadata: Metadata = {
  title: "Refund Requests | Admin | Verdant Learning",
  description: "Process student refund claims, verify policy eligibility, and issue credit decisions.",
};

export default function AdminRefundsPage() {
  return <AdminRefundsView />;
}

