import type { Metadata } from "next";
import { StudentCartView } from "@/components/student/StudentCartView";

export const metadata: Metadata = {
  title: "Student Cart",
  description: "Review your selected courses and apply demo coupons.",
};

export default function StudentCartPage() {
  return <StudentCartView />;
}

