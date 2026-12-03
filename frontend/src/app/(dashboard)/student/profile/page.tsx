import type { Metadata } from "next";
import { StudentProfileView } from "@/components/student/StudentProfileView";

export const metadata: Metadata = {
  title: "Student Profile",
  description: "Edit your learner profile and social links.",
};

export default function StudentProfilePage() {
  return <StudentProfileView />;
}

