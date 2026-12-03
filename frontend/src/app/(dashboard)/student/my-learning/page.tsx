import type { Metadata } from "next";
import { MyLearningView } from "@/components/student/MyLearningView";

export const metadata: Metadata = {
  title: "My Learning",
  description: "Continue your in-progress and completed courses.",
};

export default function MyLearningPage() {
  return <MyLearningView />;
}

