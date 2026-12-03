import type { Metadata } from "next";
import { StudentOrdersView } from "@/components/student/StudentOrdersView";

export const metadata: Metadata = {
  title: "Student Orders",
  description: "View your course order history and receipts.",
};

export default function StudentOrdersPage() {
  return <StudentOrdersView />;
}

