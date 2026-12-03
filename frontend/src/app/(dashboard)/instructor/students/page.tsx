import type { Metadata } from "next";
import { InstructorStudentsView } from "@/components/instructor/InstructorStudentsView";

export const metadata: Metadata = {
  title: "Instructor Students",
  description: "View enrolled learners and course completion progress.",
};

export default function InstructorStudentsPage() {
  return <InstructorStudentsView />;
}

