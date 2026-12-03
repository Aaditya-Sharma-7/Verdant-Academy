import type { Metadata } from "next";
import { StudentDashboardView } from "@/components/student/StudentDashboardView";

export const metadata: Metadata = {
  title: "Student Dashboard",
  description: "Track your enrolled courses, weekly learning hours, and certificates.",
};

export default function StudentDashboardPage() {
  return <StudentDashboardView />;
}

