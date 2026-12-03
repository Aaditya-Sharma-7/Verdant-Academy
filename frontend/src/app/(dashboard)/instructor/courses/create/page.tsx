import type { Metadata } from "next";
import { CourseBuilderForm } from "@/components/instructor/CourseBuilderForm";

export const metadata: Metadata = {
  title: "Create Course",
  description: "Multi-step instructor course creation studio.",
};

export default function CreateInstructorCoursePage() {
  return <CourseBuilderForm />;
}

