import type { Metadata } from "next";
import { AdminInstructorApplicationsView } from "@/components/admin/AdminInstructorApplicationsView";

export const metadata: Metadata = {
  title: "Instructor Applications | Admin | Verdant Learning",
  description: "Vet teaching applicants, inspect credentials, and approve or reject submissions.",
};

export default function AdminInstructorApplicationsPage() {
  return <AdminInstructorApplicationsView />;
}

