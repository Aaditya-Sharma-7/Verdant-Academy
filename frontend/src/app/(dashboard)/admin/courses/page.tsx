import type { Metadata } from "next";
import { AdminCoursesView } from "@/components/admin/AdminCoursesView";

export const metadata: Metadata = {
  title: "Course Catalog | Admin | Verdant Learning",
  description: "Browse all masterclasses, manage publishing status, and moderate curriculum tracks.",
};

export default function AdminCoursesPage() {
  return <AdminCoursesView />;
}

