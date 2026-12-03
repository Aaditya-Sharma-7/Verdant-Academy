import type { Metadata } from "next";
import { StudentNotificationsView } from "@/components/student/StudentNotificationsView";

export const metadata: Metadata = {
  title: "Instructor Notifications",
  description:
    "View student classroom questions, course approval updates, and platform announcements.",
};

export default function InstructorNotificationsPage() {
  return (
    <StudentNotificationsView subtitle="Stay updated on student classroom questions, course approvals, and platform announcements." />
  );
}
