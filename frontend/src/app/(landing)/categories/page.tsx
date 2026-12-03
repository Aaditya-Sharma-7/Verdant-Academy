import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/common/Breadcrumbs";
import { CategoriesDirectoryClient } from "@/components/landing/categories/CategoriesDirectoryClient";
import { Badge } from "@/components/ui/badge";
import { getAllCategoriesAsync } from "@/lib/services/category.service";

export const metadata: Metadata = {
  title: "Learning Categories",
  description:
    "Explore all 10 specialized learning disciplines on Verdant Academy—from Web Development and Data Science to UI/UX Design and Business.",
  openGraph: {
    title: "Learning Categories | Verdant Academy",
    description:
      "Browse structured tracks across software engineering, product design, analytics, marketing, and leadership.",
    type: "website",
  },
};

export default async function CategoriesIndexPage() {
  const categories = await getAllCategoriesAsync();

  return (
    <div className="min-h-screen bg-[#F9FAF9]">
      <div className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Categories" }]}
          />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Badge className="mb-2">50+ Topics Across 10 Core Tracks</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-[#1F2937] sm:text-4xl">
                Explore Learning Categories
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6B7280] sm:text-base">
                Browse structured tracks across software engineering, product design, analytics, marketing, and leadership.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <CategoriesDirectoryClient initialCategories={categories} />
      </div>
    </div>
  );
}
