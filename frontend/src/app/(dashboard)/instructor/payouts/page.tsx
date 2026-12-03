import type { Metadata } from "next";
import { InstructorPayoutsView } from "@/components/instructor/InstructorPayoutsView";

export const metadata: Metadata = {
  title: "Instructor Payouts",
  description: "Request simulated payouts and inspect payout history.",
};

export default function InstructorPayoutsPage() {
  return <InstructorPayoutsView />;
}

