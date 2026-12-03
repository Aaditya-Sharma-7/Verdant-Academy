import type { Metadata } from "next";
import { InstructorAnalyticsView } from "@/components/instructor/InstructorAnalyticsView";

export const metadata: Metadata = {
  title: "Instructor Analytics",
  description: "Revenue, student growth, and course performance charts.",
};

export default function InstructorAnalyticsPage() {
  return <InstructorAnalyticsView />;
}

