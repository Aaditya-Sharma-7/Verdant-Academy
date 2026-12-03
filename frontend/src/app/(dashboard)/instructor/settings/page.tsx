import type { Metadata } from "next";
import { InstructorSettingsView } from "@/components/instructor/InstructorSettingsView";

export const metadata: Metadata = {
  title: "Instructor Settings",
  description: "Configure instructor account, notifications, and visibility settings.",
};

export default function InstructorSettingsPage() {
  return <InstructorSettingsView />;
}

