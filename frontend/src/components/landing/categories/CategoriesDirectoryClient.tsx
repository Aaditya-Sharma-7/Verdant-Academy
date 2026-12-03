"use client";

import { useMemo, useState } from "react";
import { CategoryCard } from "@/components/landing/categories/CategoryCard";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import { searchCategories } from "@/lib/services/category.service";
import { getCoursesByCategory } from "@/lib/services/course.service";
import type { Category } from "@/types";

interface CategoriesDirectoryClientProps {
  initialCategories?: Category[];
}

export function CategoriesDirectoryClient({
  initialCategories,
}: CategoriesDirectoryClientProps = {}) {
  const [query, setQuery] = useState("");

  const categories = useMemo(
    () => searchCategories(query, initialCategories),
    [query, initialCategories]
  );

  return (
    <div className="space-y-8">
      <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 sm:max-w-md">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder="Search categories or topics (e.g. TypeScript, Figma)..."
          ariaLabel="Search categories"
        />
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No categories match your search"
          description="Try clearing your query or searching for another discipline."
          actionLabel="Show All Categories"
          onAction={() => setQuery("")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category) => {
            const matchingCount = getCoursesByCategory(category.slug).length;
            return (
              <CategoryCard
                key={category.id}
                category={category}
                courseCount={matchingCount}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

