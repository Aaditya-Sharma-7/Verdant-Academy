"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Lock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageLoadingState } from "@/components/common/LoadingState";
import { LearningInterfaceView } from "@/components/student/LearningInterfaceView";
import { getAllCourses } from "@/lib/services/course.service";
import { getCourseClassroom } from "@/lib/services/classroom.service";
import type { ClassroomData, Course, CourseLevel, CurriculumSection } from "@/types";

interface DynamicLearningLoaderProps {
  courseId: string;
}

function mapClassroomToCourse(data: ClassroomData): Course {
  const { course, recordedClasses } = data;

  const sectionMap = new Map<string, CurriculumSection>();
  for (const item of recordedClasses) {
    const topicTitle = item.topic || "Course Lessons";
    if (!sectionMap.has(topicTitle)) {
      sectionMap.set(topicTitle, {
        id: `sec-${sectionMap.size + 1}`,
        title: topicTitle,
        lessons: [],
      });
    }
    sectionMap.get(topicTitle)!.lessons.push({
      id: item.id,
      title: item.title,
      duration: item.duration || `${item.durationMinutes || 10}m`,
      durationMinutes: item.durationMinutes || 10,
      isFreePreview: false,
      description: item.description || "",
    });
  }

  const curriculum = Array.from(sectionMap.values());
  const totalMinutes = recordedClasses.reduce(
    (sum, item) => sum + (item.durationMinutes || 10),
    0
  );
  const durationHours = Math.max(1, Math.round((totalMinutes / 60) * 10) / 10);

  const rawLevel = String(course.level || "Beginner").toLowerCase();
  let level: CourseLevel = "Beginner";
  if (rawLevel === "intermediate") level = "Intermediate";
  else if (rawLevel === "advanced") level = "Advanced";

  const instructorName = course.instructor?.name || "Verdant Instructor";

  return {
    id: course.id,
    slug: course.slug || course.id,
    title: course.title,
    subtitle: course.subtitle || "",
    description: course.description || "",
    longDescription: course.description ? [course.description] : [],
    thumbnail:
      course.thumbnail && course.thumbnail.trim().length > 0
        ? course.thumbnail.trim()
        : "/courses/modern-nextjs-fullstack-architecture.svg",
    instructorId: course.instructor?.id || "",
    instructorName,
    instructorSlug: instructorName.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-"),
    instructorImage: course.instructor?.avatar || "/instructors/elena-vance.svg",
    instructorTitle: course.instructor?.headline || "Instructor",
    categorySlug: course.category?.slug || "web-development",
    categoryName: course.category?.name || "Course",
    price: 0,
    originalPrice: 0,
    rating: 4.8,
    reviewCount: 0,
    studentsCount: 0,
    durationHours,
    durationLabel: `${durationHours} hours`,
    lessonsCount: recordedClasses.length,
    level,
    language: "English",
    lastUpdated: "Recently",
    isFeatured: false,
    isBestSeller: false,
    isNew: false,
    tags: [],
    learningOutcomes: [],
    requirements: [],
    curriculum,
    status: "Published",
    startDate: course.startDate || undefined,
    expiresAt: course.expiresAt || undefined,
  };
}

export function DynamicLearningLoader({ courseId }: DynamicLearningLoaderProps) {
  const staticCourse = useMemo(() => {
    const normalized = decodeURIComponent(courseId).trim();
    return getAllCourses().find(
      (c) => c.id === normalized || c.slug === normalized
    );
  }, [courseId]);

  const [dynamicCourse, setDynamicCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(!staticCourse);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadDynamicCourse = useCallback(async () => {
    try {
      const classroom = await getCourseClassroom(courseId);
      setDynamicCourse(mapClassroomToCourse(classroom));
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to load this course."
      );
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    if (staticCourse) return;
    let active = true;
    getCourseClassroom(courseId)
      .then((classroom) => {
        if (!active) return;
        setDynamicCourse(mapClassroomToCourse(classroom));
        setErrorMessage(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load this course."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId, staticCourse]);

  if (staticCourse) {
    return <LearningInterfaceView course={staticCourse} />;
  }

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (errorMessage || !dynamicCourse) {
    const isAccessDenied =
      errorMessage?.toLowerCase().includes("enrolled") ||
      errorMessage?.toLowerCase().includes("permission") ||
      errorMessage?.toLowerCase().includes("authentication");

    return (
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF3EE] text-[#4B6B50]">
            {isAccessDenied ? (
              <Lock className="h-7 w-7" />
            ) : (
              <AlertCircle className="h-7 w-7 text-amber-600" />
            )}
          </div>
          <h1 className="text-xl font-semibold text-[#1F2937]">
            {isAccessDenied ? "Enrollment Required" : "Course Unavailable"}
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            {errorMessage || "We could not find or load this course."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/student/my-learning">
                <ArrowLeft className="h-4 w-4" />
                Back to My Learning
              </Link>
            </Button>
            {!isAccessDenied && (
              <Button
                onClick={() => {
                  setIsLoading(true);
                  setErrorMessage(null);
                  void loadDynamicCourse();
                }}
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <LearningInterfaceView course={dynamicCourse} />;
}
