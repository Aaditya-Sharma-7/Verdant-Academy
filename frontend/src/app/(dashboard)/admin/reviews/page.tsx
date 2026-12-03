import type { Metadata } from "next";
import { AdminReviewsView } from "@/components/admin/AdminReviewsView";

export const metadata: Metadata = {
  title: "Reviews Moderation | Admin | Verdant Learning",
  description: "Audit student feedback, moderate inappropriate reviews, and manage course testimonials.",
};

export default function AdminReviewsPage() {
  return <AdminReviewsView />;
}

