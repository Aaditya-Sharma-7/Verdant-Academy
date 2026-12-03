import { Suspense } from "react";
import type { Metadata } from "next";
import { ClassroomManagerView } from "@/components/classroom/ClassroomManagerView";
import { PageLoadingState } from "@/components/common/LoadingState";

export const metadata: Metadata = {
  title: "Instructor Course Classroom",
  description:
    "Manage recorded classes, course announcements, notices, and study materials.",
};

interface PageProps {
  params: Promise<{ courseId: string }>;
}

async function InstructorClassroomLoader({ params }: PageProps) {
  const { courseId } = await params;
  return <ClassroomManagerView courseId={courseId} role="instructor" />;
}

export default function InstructorCourseClassroomPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageLoadingState />}>
      <InstructorClassroomLoader params={params} />
    </Suspense>
  );
}
