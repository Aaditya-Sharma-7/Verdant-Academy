"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, GraduationCap, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { useStudent } from "@/providers/StudentProvider";
import { getEnrolledCourseObjects } from "@/lib/services/student.service";
import { formatShortDate, isDateExpired } from "@/lib/utils";

export function MyCoursesView() {
  const { enrollments, refreshEnrollments } = useStudent();

  useEffect(() => {
    refreshEnrollments?.();
  }, [refreshEnrollments]);

  const enrolled = getEnrolledCourseObjects(enrollments);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            My Courses
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            All purchased and enrolled courses included in your lifetime library.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/courses">Add Another Course</Link>
        </Button>
      </div>

      {enrolled.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-6 w-6" />}
          title="No purchased courses yet"
          description="Explore our catalog and enroll in your first course to begin learning."
          actionLabel="Explore Catalog"
          actionHref="/courses"
        />
      ) : (
        <div className="space-y-4">
          {enrolled.map(({ course, progress, percent }) => {
            const statusLabel =
              percent === 100
                ? "Completed"
                : percent > 0
                  ? "In Progress"
                  : "Not Started";

            return (
              <article
                key={course.id}
                className="flex flex-col gap-5 rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(31,41,55,0.04)] md:flex-row md:items-center md:justify-between"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Image
                    src={course.thumbnail}
                    alt={course.title}
                    width={160}
                    height={92}
                    className="h-24 w-full shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover sm:w-40"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{course.categoryName}</Badge>
                      <Badge
                        variant={percent === 100 ? "success" : "secondary"}
                      >
                        {statusLabel}
                      </Badge>
                    </div>
                    <h2 className="text-base font-semibold text-[#1F2937]">
                      <Link
                        href={`/courses/${course.slug}`}
                        className="hover:text-[#6B8F71]"
                      >
                        {course.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Instructor: {course.instructorName} · {course.durationLabel} ·{" "}
                      {course.level}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#6B8F71]" />
                        Enrolled on{" "}
                        <strong className="font-medium text-[#1F2937]">
                          {progress.enrolledAt
                            ? formatShortDate(progress.enrolledAt)
                            : progress.purchasedAt}
                        </strong>
                      </span>
                      {(progress.courseStartDate || course.startDate) && (
                        <span>
                          Starts:{" "}
                          <strong className="font-medium text-[#1F2937]">
                            {formatShortDate(progress.courseStartDate || course.startDate)}
                          </strong>
                        </span>
                      )}
                      {(progress.expiresAt || course.expiresAt) && (
                        <span
                          className={
                            isDateExpired(progress.expiresAt || course.expiresAt)
                              ? "font-medium text-[#DC2626]"
                              : ""
                          }
                        >
                          {isDateExpired(progress.expiresAt || course.expiresAt)
                            ? "Expired on "
                            : "Expires on "}
                          <strong className="font-medium">
                            {formatShortDate(progress.expiresAt || course.expiresAt)}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-4 md:w-64 md:border-t-0 md:pt-0">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#6B7280]">Course Progress</span>
                      <span className="font-semibold text-[#1F2937]">
                        {percent}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div
                        className="h-full rounded-full bg-[#6B8F71]"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button asChild className="flex-1">
                      <Link href={`/student/learning/${course.id}`}>
                        <PlayCircle className="h-4 w-4" />
                        {percent > 0 ? "Continue Learning" : "Start Learning"}
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="flex-1">
                      <Link href={`/student/classroom/${course.id}`}>Classroom</Link>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

