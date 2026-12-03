import type { Metadata } from "next";
import { InstructorCoursesView } from "@/components/instructor/InstructorCoursesView";

export const metadata: Metadata = {
  title: "Instructor Courses",
  description: "Manage your published, draft, and pending courses.",
};

export default function InstructorCoursesPage() {
  return <InstructorCoursesView />;
}

