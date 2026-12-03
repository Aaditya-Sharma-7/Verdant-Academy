"use client";

import { use } from "react";
import Link from "next/link";
import { CourseBuilderForm } from "@/components/instructor/CourseBuilderForm";
import { EmptyState } from "@/components/common/EmptyState";
import { useInstructor } from "@/providers/InstructorProvider";
import { Button } from "@/components/ui/button";

export default function EditInstructorCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const { courses } = useInstructor();
  const target = courses.find((c) => c.id === courseId);

  if (!target) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="Course not found in your studio"
          description="This course may have been deleted or belongs to another instructor."
        />
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link href="/instructor/courses">Back to My Courses</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <CourseBuilderForm existingCourse={target} />;
}

