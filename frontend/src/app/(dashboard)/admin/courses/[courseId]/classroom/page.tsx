import { Suspense } from "react";
import type { Metadata } from "next";
import { ClassroomManagerView } from "@/components/classroom/ClassroomManagerView";
import { PageLoadingState } from "@/components/common/LoadingState";

export const metadata: Metadata = {
  title: "Admin Course Classroom",
  description:
    "Moderate and manage recorded classes, announcements, notices, and study materials across courses.",
};

interface PageProps {
  params: Promise<{ courseId: string }>;
}

async function AdminClassroomLoader({ params }: PageProps) {
  const { courseId } = await params;
  return <ClassroomManagerView courseId={courseId} role="admin" />;
}

export default function AdminCourseClassroomPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageLoadingState />}>
      <AdminClassroomLoader params={params} />
    </Suspense>
  );
}
