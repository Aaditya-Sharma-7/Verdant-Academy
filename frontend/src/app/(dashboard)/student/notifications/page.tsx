import type { Metadata } from "next";
import { StudentNotificationsView } from "@/components/student/StudentNotificationsView";

export const metadata: Metadata = {
  title: "Student Notifications",
  description: "View course updates, announcements, and learning reminders.",
};

export default function StudentNotificationsPage() {
  return <StudentNotificationsView />;
}

