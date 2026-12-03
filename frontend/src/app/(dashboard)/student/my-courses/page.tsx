import type { Metadata } from "next";
import { MyCoursesView } from "@/components/student/MyCoursesView";

export const metadata: Metadata = {
  title: "My Courses",
  description: "View your purchased courses, purchase dates, and completion status.",
};

export default function MyCoursesPage() {
  return <MyCoursesView />;
}

