import React from "react";
import Link from "next/link";
import { BookOpen, Users } from "lucide-react";
import { RatingStars } from "@/components/common/RatingStars";
import { InstructorAvatar } from "@/components/landing/courses/InstructorAvatar";
import { Button } from "@/components/ui/button";
import type { Course, Instructor } from "@/types";

interface CourseInstructorSectionProps {
  course: Course;
  instructor?: Instructor;
}

export function CourseInstructorSection({
  course,
  instructor,
}: CourseInstructorSectionProps) {
  const name = instructor?.name || course.instructorName;
  if (!name) return null;

  const title = instructor?.title || course.instructorTitle || "Instructor";
  const image = instructor?.image || course.instructorImage;
  const bio = instructor?.shortBio || course.instructorBio || "";
  const slug = instructor?.slug || course.instructorSlug;

  return (
    <section
      id="course-instructor"
      className="rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-6"
    >
      <h2 className="text-lg font-bold text-[#1F2937]">Your Instructor</h2>
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
        <InstructorAvatar src={image} name={name} size="lg" />
        <div className="space-y-2">
          <div>
            {slug && instructor ? (
              <Link
                href={`/instructors/${slug}`}
                className="text-lg font-semibold text-[#1F2937] hover:text-[#6B8F71]"
              >
                {name}
              </Link>
            ) : (
              <p className="text-lg font-semibold text-[#1F2937]">{name}</p>
            )}
            <p className="text-sm text-[#6B8F71]">{title}</p>
          </div>

          {instructor && (
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280]">
              {instructor.rating > 0 && (
                <RatingStars rating={instructor.rating} size="sm" />
              )}
              {instructor.studentsCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#6B8F71]" />
                  {instructor.studentsCount.toLocaleString()} Students
                </span>
              )}
              {instructor.coursesCount > 0 && (
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5 text-[#6B8F71]" />
                  {instructor.coursesCount}{" "}
                  {instructor.coursesCount === 1 ? "Course" : "Courses"}
                </span>
              )}
            </div>
          )}

          {bio && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#374151]">
              {bio}
            </p>
          )}

          {slug && instructor && (
            <Button asChild variant="outline" size="sm" className="mt-1">
              <Link href={`/instructors/${slug}`}>
                View Full Instructor Profile
              </Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
