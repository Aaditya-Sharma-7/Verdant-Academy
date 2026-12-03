import type { Metadata } from "next";
import { InstructorEarningsView } from "@/components/instructor/InstructorEarningsView";

export const metadata: Metadata = {
  title: "Instructor Earnings",
  description: "View balances and simulated course earnings transactions.",
};

export default function InstructorEarningsPage() {
  return <InstructorEarningsView />;
}

