import type { Metadata } from "next";
import { StudentReviewsView } from "@/components/student/StudentReviewsView";

export const metadata: Metadata = {
  title: "Student Reviews",
  description: "Add, edit, and manage your course reviews.",
};

export default function StudentReviewsPage() {
  return <StudentReviewsView />;
}

