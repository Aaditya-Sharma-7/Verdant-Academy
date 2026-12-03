import type { Metadata } from "next";
import { InstructorProfileView } from "@/components/instructor/InstructorProfileView";

export const metadata: Metadata = {
  title: "Instructor Profile",
  description: "Edit your instructor biography, skills, and social links.",
};

export default function InstructorProfilePage() {
  return <InstructorProfileView />;
}

