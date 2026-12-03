import type { Metadata } from "next";
import { AdminAnnouncementsView } from "@/components/admin/AdminAnnouncementsView";

export const metadata: Metadata = {
  title: "Announcements | Admin | Verdant Learning",
  description: "Publish platform notices and broadcast maintenance bulletins to students and instructors.",
};

export default function AdminAnnouncementsPage() {
  return <AdminAnnouncementsView />;
}

