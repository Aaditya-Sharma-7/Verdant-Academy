import { Suspense } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { CourseCatalogView } from "@/components/landing/courses/CourseCatalogView";
import { CourseGridSkeleton } from "@/components/common/LoadingState";
import {
  getAllCategories,
  getCategoryBySlugAsync,
} from "@/lib/services/category.service";
import {
  getAllCoursesAsync,
  getCoursesByCategoryAsync,
} from "@/lib/services/course.service";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return getAllCategories().map((cat) => ({ slug: cat.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const decoded = decodeURIComponent(rawSlug || "").trim();
  const normalized = decoded.toLowerCase().replace(/[\s_]+/g, "-");
  const category =
    (await getCategoryBySlugAsync(normalized)) ||
    (await getCategoryBySlugAsync(decoded)) ||
    (await getCategoryBySlugAsync(rawSlug));
  if (!category) return { title: "Category Not Found" };

  return {
    title: `${category.name} Courses`,
    description: category.description,
    openGraph: {
      title: `${category.name} Courses | Verdant Academy`,
      description: category.description,
      type: "website",
    },
  };
}

export default async function CategoryDetailPage({ params }: PageProps) {
  const { slug: rawSlug } = await params;
  const decoded = decodeURIComponent(rawSlug || "").trim();
  const normalized = decoded.toLowerCase().replace(/[\s_]+/g, "-");
  const category =
    (await getCategoryBySlugAsync(normalized)) ||
    (await getCategoryBySlugAsync(decoded)) ||
    (await getCategoryBySlugAsync(rawSlug));
  if (!category) notFound();

  const categoryCourses = await getCoursesByCategoryAsync(category.slug);
  const allCourses = await getAllCoursesAsync();

  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <section className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Categories", href: "/categories" },
              { label: category.name },
            ]}
          />

          <div className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge>Category Track</Badge>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                  <BookOpen className="h-3.5 w-3.5 text-[#6B8F71]" />
                  {categoryCourses.length}{" "}
                  {categoryCourses.length === 1 ? "course" : "courses"} available
                  in catalog
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
                {category.name}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
                {category.longDescription}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {Array.isArray(category.featuredTopics) &&
                  category.featuredTopics.map((topic) => (
                    <Badge key={topic} variant="outline">
                      {topic}
                    </Badge>
                  ))}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-2">
                <Image
                  src={category.image?.trim() || "/categories/web-development.svg"}
                  alt={category.name || "Category"}
                  width={500}
                  height={260}
                  className="h-44 w-full rounded-[8px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Suspense fallback={<CourseGridSkeleton count={6} />}>
          <CourseCatalogView
            courses={allCourses}
            lockedCategorySlug={category.slug}
          />
        </Suspense>
      </div>
    </div>
  );
}
