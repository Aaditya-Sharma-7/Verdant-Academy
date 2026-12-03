import { COURSES } from "@/data/courses";
import type { Course, EnrolledCourseProgress } from "@/types";

export function getCourseTotalLessons(course: Course): number {
  const curriculumLessons = course.curriculum.reduce(
    (sum, sec) => sum + sec.lessons.length,
    0
  );
  return curriculumLessons > 0 ? curriculumLessons : course.lessonsCount;
}

export function calculateCourseProgressPercent(
  course: Course,
  progress: EnrolledCourseProgress
): number {
  const total = getCourseTotalLessons(course);
  if (total === 0) return 0;
  const completed = Math.min(progress.completedLessonIds.length, total);
  return Math.round((completed / total) * 100);
}

export function getEnrolledCourseObjects(
  enrollments: EnrolledCourseProgress[]
): { course: Course; progress: EnrolledCourseProgress; percent: number }[] {
  if (!Array.isArray(enrollments)) return [];

  return enrollments
    .map((progress) => {
      if (!progress || !progress.courseId) return null;
      const targetId = String(progress.courseId).trim();
      const normalizedTarget = targetId.toLowerCase().replace(/[\s_]+/g, "-");

      let course = COURSES.find(
        (c) =>
          c.id === targetId ||
          c.slug === targetId ||
          c.slug === normalizedTarget ||
          c.title.toLowerCase() === targetId.toLowerCase()
      );

      if (!course && typeof window !== "undefined") {
        try {
          const rawCart = localStorage.getItem("verdant_demo_cart_courses_v1");
          const rawWish = localStorage.getItem("verdant_demo_wishlist_courses_v1");
          const cached = [
            ...(rawCart ? JSON.parse(rawCart) : []),
            ...(rawWish ? JSON.parse(rawWish) : []),
          ];
          course = cached.find(
            (c: { id?: string; slug?: string; title?: string }) =>
              c &&
              (c.id === targetId ||
                c.slug === targetId ||
                c.slug === normalizedTarget ||
                c.title?.toLowerCase() === targetId.toLowerCase())
          );
        } catch {
          // Ignore parse errors
        }
      }

      if (!course) {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(targetId);
        const resolvedTitle =
          progress.courseTitle ||
          (isObjectId
            ? "Enrolled Course"
            : targetId
                .replace(/[\s_]+/g, "-")
                .split("-")
                .filter(Boolean)
                .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                .join(" "));

        course = {
          id: targetId,
          slug: progress.courseSlug || normalizedTarget,
          title: resolvedTitle,
          subtitle: "Hands-on curriculum course",
          description: "Full lifetime access to this enrolled curriculum.",
          longDescription: [
            "Comprehensive course covering end-to-end practical workflows, real-world examples, and project-based lessons.",
          ],
          thumbnail: progress.courseThumbnail || "/courses/modern-nextjs-fullstack-architecture.svg",
          instructorId: "inst-1",
          instructorName: progress.instructorName || "Verdant Instructor",
          instructorSlug: "instructor",
          instructorImage: "/instructors/elena-vance.svg",
          instructorTitle: "Senior Instructor",
          categorySlug: "web-development",
          categoryName: progress.categoryName || "Web Development",
          price: 49,
          originalPrice: 99,
          rating: 4.8,
          reviewCount: 24,
          studentsCount: 280,
          durationHours: 10,
          durationLabel: "10 hours",
          lessonsCount: 14,
          level: "Beginner",
          language: "English",
          lastUpdated: "Recently",
          tags: ["Development", "Skills"],
          learningOutcomes: [
            "Practical real-world implementations",
            "Best practice engineering patterns",
          ],
          requirements: ["Basic computer literacy"],
          curriculum: [],
          status: "Published",
          startDate: progress.courseStartDate,
          expiresAt: progress.expiresAt,
          isFeatured: false,
          isBestSeller: false,
          isNew: false,
        };
      }

      if (progress.courseStartDate && !course.startDate) {
        course = { ...course, startDate: progress.courseStartDate };
      }
      if (progress.expiresAt && !course.expiresAt) {
        course = { ...course, expiresAt: progress.expiresAt };
      }

      return {
        course,
        progress,
        percent: calculateCourseProgressPercent(course, progress),
      };
    })
    .filter(
      (
        item
      ): item is {
        course: Course;
        progress: EnrolledCourseProgress;
        percent: number;
      } => item !== null
    );
}

