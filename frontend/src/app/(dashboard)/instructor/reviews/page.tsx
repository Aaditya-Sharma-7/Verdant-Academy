import type { Metadata } from "next";
import { InstructorReviewsView } from "@/components/instructor/InstructorReviewsView";

export const metadata: Metadata = {
  title: "Instructor Reviews",
  description: "Filter student reviews and reply in demo mode.",
};

export default function InstructorReviewsPage() {
  return <InstructorReviewsView />;
}

