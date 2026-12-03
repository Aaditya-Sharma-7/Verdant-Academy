import type { Metadata } from "next";
import { StudentSettingsView } from "@/components/student/StudentSettingsView";

export const metadata: Metadata = {
  title: "Student Settings",
  description: "Configure your demo account, notifications, and privacy preferences.",
};

export default function StudentSettingsPage() {
  return <StudentSettingsView />;
}

