import { Suspense } from "react";
import type { Metadata } from "next";
import { StudentClassroomView } from "@/components/classroom/StudentClassroomView";
import { PageLoadingState } from "@/components/common/LoadingState";

export const metadata: Metadata = {
  title: "Course Classroom",
  description:
    "Access recorded classes, course announcements, notices, and downloadable study materials.",
};

interface PageProps {
  params: Promise<{ courseId: string }>;
}

async function ClassroomPageLoader({ params }: PageProps) {
  const { courseId } = await params;
  return <StudentClassroomView courseId={courseId} />;
}

export default function StudentClassroomPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageLoadingState />}>
      <ClassroomPageLoader params={params} />
    </Suspense>
  );
}
