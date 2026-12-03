import { Suspense } from "react";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { CourseCatalogView } from "@/components/landing/courses/CourseCatalogView";
import { CourseGridSkeleton } from "@/components/common/LoadingState";
import { PublicPromoBanner } from "@/components/common/PublicPromoBanner";
import { getAllCoursesAsync } from "@/lib/services/course.service";

export const metadata: Metadata = {
  title: "Explore Our Courses",
  description:
    "Discover expert-led courses across web development, programming, UI/UX design, data science, marketing, and business.",
  openGraph: {
    title: "Explore Our Courses | Verdant Academy",
    description:
      "Discover courses designed to help you learn, grow, and achieve your goals.",
    type: "website",
  },
};

export default async function CoursesPage() {
  const courses = await getAllCoursesAsync();

  return (
    <div className="bg-[#F9FAF9] min-h-screen">
      <div className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Courses" }]}
          />
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
            Explore Our Courses
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
            Discover courses designed to help you learn, grow, and achieve your goals.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <PublicPromoBanner />
        <Suspense fallback={<CourseGridSkeleton count={6} />}>
          <CourseCatalogView courses={courses} />
        </Suspense>
      </div>
    </div>
  );
}
