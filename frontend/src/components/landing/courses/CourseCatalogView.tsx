"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { CourseCard } from "@/components/landing/courses/CourseCard";
import { FilterSidebar } from "@/components/landing/courses/FilterSidebar";
import { SearchBar } from "@/components/common/SearchBar";
import { Pagination } from "@/components/common/Pagination";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORIES } from "@/data/categories";
import {
  filterAndSortCourses,
  type CourseFilterCriteria,
  type CourseSortOption,
} from "@/lib/services/course.service";
import { COURSES_PER_PAGE } from "@/utils/constants";
import type { Course } from "@/types";

interface CourseCatalogViewProps {
  courses: Course[];
  lockedCategorySlug?: string;
}

const DEFAULT_FILTERS: CourseFilterCriteria = {
  categories: [],
  levels: [],
  price: "all",
  minRating: null,
  durations: [],
  other: [],
};

export function CourseCatalogView({
  courses,
  lockedCategorySlug,
}: CourseCatalogViewProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<CourseFilterCriteria>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState<CourseSortOption>("popular");
  const [currentPage, setCurrentPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const handleFiltersChange = (next: CourseFilterCriteria) => {
    setFilters(next);
    setCurrentPage(1);
  };

  const handleReset = () => {
    setSearchQuery("");
    setFilters(DEFAULT_FILTERS);
    setSortBy("popular");
    setCurrentPage(1);
  };

  const filteredAndSorted = useMemo(
    () =>
      filterAndSortCourses(courses, {
        searchQuery,
        filters,
        sortBy,
        lockedCategorySlug,
      }),
    [courses, lockedCategorySlug, searchQuery, filters, sortBy]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / COURSES_PER_PAGE)
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCourses = filteredAndSorted.slice(
    (safePage - 1) * COURSES_PER_PAGE,
    safePage * COURSES_PER_PAGE
  );

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];

  if (searchQuery.trim()) {
    activeChips.push({
      key: "query",
      label: `Search: "${searchQuery.trim()}"`,
      onRemove: () => {
        setSearchQuery("");
        setCurrentPage(1);
      },
    });
  }

  if (!lockedCategorySlug) {
    filters.categories.forEach((slug) => {
      const catName =
        CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
      activeChips.push({
        key: `cat-${slug}`,
        label: catName,
        onRemove: () =>
          handleFiltersChange({
            ...filters,
            categories: filters.categories.filter((c) => c !== slug),
          }),
      });
    });
  }

  filters.levels.forEach((lvl) => {
    activeChips.push({
      key: `lvl-${lvl}`,
      label: lvl,
      onRemove: () =>
        handleFiltersChange({
          ...filters,
          levels: filters.levels.filter((l) => l !== lvl),
        }),
    });
  });

  if (filters.price !== "all") {
    activeChips.push({
      key: "price",
      label: filters.price === "free" ? "Free" : "Paid",
      onRemove: () => handleFiltersChange({ ...filters, price: "all" }),
    });
  }

  if (filters.minRating !== null) {
    activeChips.push({
      key: "rating",
      label: `${filters.minRating}+ Rating`,
      onRemove: () => handleFiltersChange({ ...filters, minRating: null }),
    });
  }

  filters.durations.forEach((dur) => {
    activeChips.push({
      key: `dur-${dur}`,
      label: `${dur} hrs`,
      onRemove: () =>
        handleFiltersChange({
          ...filters,
          durations: filters.durations.filter((d) => d !== dur),
        }),
    });
  });

  filters.other.forEach((flag) => {
    const label =
      flag === "featured"
        ? "Featured"
        : flag === "bestseller"
          ? "Best Selling"
          : "New Courses";
    activeChips.push({
      key: `other-${flag}`,
      label,
      onRemove: () =>
        handleFiltersChange({
          ...filters,
          other: filters.other.filter((f) => f !== flag),
        }),
    });
  });

  return (
    <div className="space-y-6">
      {/* Top Search & Sort Toolbar */}
      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 sm:max-w-md">
          <SearchBar
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            placeholder="Search by course title, instructor, or keyword..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#6B7280]">Sort by</span>
            <Select
              value={sortBy}
              onValueChange={(v) => {
                setSortBy(v as CourseSortOption);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[185px]" aria-label="Sort courses">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Most Popular</SelectItem>
                <SelectItem value="rating">Highest Rated</SelectItem>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="price-asc">Price: Low to High</SelectItem>
                <SelectItem value="price-desc">Price: High to Low</SelectItem>
                <SelectItem value="name">Name: A to Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Layout: Sidebar + Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="hidden lg:col-span-3 lg:block">
          <FilterSidebar
            filters={filters}
            onChange={handleFiltersChange}
            onReset={handleReset}
            hideCategoryFilter={Boolean(lockedCategorySlug)}
          />
        </div>

        <div id="courses-catalog-main" className="space-y-6 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#6B7280]">
              Showing{" "}
              <span className="font-semibold text-[#1F2937]">
                {filteredAndSorted.length}
              </span>{" "}
              {filteredAndSorted.length === 1 ? "course" : "courses"}
            </p>
            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {activeChips.map((chip) => (
                  <Badge key={chip.key} variant="default" className="gap-1.5">
                    {chip.label}
                    <button
                      type="button"
                      onClick={chip.onRemove}
                      aria-label={`Remove filter ${chip.label}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {paginatedCourses.length === 0 ? (
            <EmptyState
              title="No matching courses found"
              description="Try adjusting your search keywords, clearing level or price filters, or browsing all categories."
              actionLabel="Reset All Filters"
              onAction={handleReset}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {paginatedCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                onPageChange={(p) => {
                  setCurrentPage(p);
                  const el = document.getElementById("courses-catalog-main");
                  if (el) {
                    const y = el.getBoundingClientRect().top + window.scrollY - 80;
                    window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
                  } else {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className="pt-4"
              />
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <DialogPrimitive.Root
        open={mobileFiltersOpen}
        onOpenChange={setMobileFiltersOpen}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#1F2937]/40 backdrop-blur-[2px] lg:hidden" />
          <DialogPrimitive.Content
            aria-label="Mobile course filters"
            className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-full flex-col border-r border-[#E5E7EB] bg-[#F9FAF9] shadow-xl focus:outline-none lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-5 py-4">
              <DialogPrimitive.Title className="text-base font-semibold text-[#1F2937]">
                Filter Courses
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label="Close filters"
                className="rounded-[6px] p-1 text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <FilterSidebar
                filters={filters}
                onChange={handleFiltersChange}
                onReset={handleReset}
                hideCategoryFilter={Boolean(lockedCategorySlug)}
              />
            </div>
            <div className="border-t border-[#E5E7EB] bg-white p-4">
              <Button
                className="w-full"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Show {filteredAndSorted.length} Courses
              </Button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
