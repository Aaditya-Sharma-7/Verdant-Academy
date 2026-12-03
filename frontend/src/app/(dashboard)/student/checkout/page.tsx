import type { Metadata } from "next";
import { StudentCheckoutView } from "@/components/student/StudentCheckoutView";

export const metadata: Metadata = {
  title: "Simulated Checkout",
  description: "Complete your frontend demo course enrollment.",
};

export default function StudentCheckoutPage() {
  return <StudentCheckoutView />;
}

