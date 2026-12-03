import type { Metadata } from "next";
import { AdminSettingsView } from "@/components/admin/AdminSettingsView";

export const metadata: Metadata = {
  title: "Admin Settings | Verdant Learning",
  description: "Platform branding, business metadata, notification digests, and demo state control.",
};

export default function AdminSettingsPage() {
  return <AdminSettingsView />;
}

