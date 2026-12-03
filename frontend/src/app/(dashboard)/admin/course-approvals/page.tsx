import type { Metadata } from "next";
import { AdminCourseApprovalsView } from "@/components/admin/AdminCourseApprovalsView";

export const metadata: Metadata = {
  title: "Course Approvals | Admin | Verdant Learning",
  description: "Review pending courses, audit syllabus and video lessons, and issue approvals or change requests.",
};

export default function AdminCourseApprovalsPage() {
  return <AdminCourseApprovalsView />;
}

