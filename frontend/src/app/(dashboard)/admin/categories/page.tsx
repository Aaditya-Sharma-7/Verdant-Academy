import type { Metadata } from "next";
import { AdminCategoriesView } from "@/components/admin/AdminCategoriesView";

export const metadata: Metadata = {
  title: "Categories Management | Admin | Verdant Learning",
  description: "Organize course subjects, create new tracks, and manage visibility.",
};

export default function AdminCategoriesPage() {
  return <AdminCategoriesView />;
}

