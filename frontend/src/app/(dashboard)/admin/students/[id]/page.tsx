import type { Metadata } from "next";
import { AdminStudentDetailView } from "@/components/admin/AdminStudentDetailView";

export const metadata: Metadata = {
  title: "Student Details & Edit | Admin | Verdant Academy",
  description: "View complete student details, enrollment validity, and edit learner profile.",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminStudentDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <AdminStudentDetailView studentId={id} />;
}
