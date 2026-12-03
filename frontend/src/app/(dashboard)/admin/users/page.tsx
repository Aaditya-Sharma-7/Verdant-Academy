import type { Metadata } from "next";
import { AdminUsersView } from "@/components/admin/AdminUsersView";

export const metadata: Metadata = {
  title: "User Management | Admin | Verdant Learning",
  description: "Browse, filter, edit, suspend, and moderate platform users.",
};

export default function AdminUsersPage() {
  return <AdminUsersView />;
}

