import type { Metadata } from "next";
import { StudentCertificatesView } from "@/components/student/StudentCertificatesView";

export const metadata: Metadata = {
  title: "Student Certificates",
  description: "View and print your earned Certificates of Completion.",
};

export default function StudentCertificatesPage() {
  return <StudentCertificatesView />;
}

