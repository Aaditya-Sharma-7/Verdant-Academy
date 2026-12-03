import type { Review } from "@/types";
export { TESTIMONIALS } from "./testimonials";

export const REVIEWS: Review[] = [
  {
    id: "rev-1",
    courseId: "crs-1",
    courseTitle: "Modern Next.js App Router & Fullstack Architecture",
    instructorSlug: "aaditya",
    studentName: "Brajmohan Sharma",
    studentRole: "Software Engineering Student",
    studentImage: "/students/student-1.svg",
    rating: 5,
    date: "November 20, 2026",
    comment:
      "Every module builds naturally on the previous one. Aaditya's explanation of streaming Suspense boundaries and route groups gives complete confidence for production development.",
  },
];

export function getReviewsByCourseId(courseId: string): Review[] {
  return REVIEWS.filter((r) => r.courseId === courseId);
}

export function getReviewsByInstructorSlug(slug: string): Review[] {
  return REVIEWS.filter((r) => r.instructorSlug === slug);
}
