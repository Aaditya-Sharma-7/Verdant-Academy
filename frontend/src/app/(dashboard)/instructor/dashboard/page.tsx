import type { Metadata } from "next";
import { InstructorDashboardView } from "@/components/instructor/InstructorDashboardView";

export const metadata: Metadata = {
  title: "Instructor Dashboard",
  description: "Overview of your courses, students, revenue, and ratings.",
};

export default function InstructorDashboardPage() {
  return <InstructorDashboardView />;
}

