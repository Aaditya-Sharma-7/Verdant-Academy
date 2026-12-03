import type { Metadata } from "next";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";

export const metadata: Metadata = {
  title: "Admin Dashboard | Verdant Learning",
  description: "Overview of platform revenue, registered users, course catalog, and active orders.",
};

export default function AdminDashboardPage() {
  return <AdminDashboardView />;
}

