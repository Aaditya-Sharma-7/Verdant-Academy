import type { Metadata } from "next";
import { AdminSupportView } from "@/components/admin/AdminSupportView";

export const metadata: Metadata = {
  title: "Support Tickets | Admin | Verdant Learning",
  description: "Manage customer helpdesk requests, reply to learners, and track ticket resolutions.",
};

export default function AdminSupportPage() {
  return <AdminSupportView />;
}

