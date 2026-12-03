import { Suspense } from "react";
import type { Metadata } from "next";
import { DynamicLearningLoader } from "@/components/student/DynamicLearningLoader";
import { PageLoadingState } from "@/components/common/LoadingState";
import { getAllCourses } from "@/lib/services/course.service";

export const metadata: Metadata = {
  title: "Course Learning",
  description: "Interactive video learning workspace and course curriculum.",
};

interface PageProps {
  params: Promise<{ courseId: string }>;
}

export async function generateStaticParams() {
  return getAllCourses().map((c) => ({ courseId: c.id }));
}

async function LearningPageLoader({ params }: PageProps) {
  const { courseId } = await params;
  return <DynamicLearningLoader courseId={courseId} />;
}

export default function StudentLearningPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageLoadingState />}>
      <LearningPageLoader params={params} />
    </Suspense>
  );
}
