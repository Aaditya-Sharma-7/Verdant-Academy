"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, Calendar, Clock, PlayCircle } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchBar } from "@/components/common/SearchBar";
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
import { useStudent } from "@/providers/StudentProvider";
import { getEnrolledCourseObjects } from "@/lib/services/student.service";
import { formatShortDate, isDateExpired } from "@/lib/utils";

type TabFilter = "all" | "in-progress" | "completed";
type SortOption = "recent" | "progress-desc" | "title";

export function MyLearningView() {
  const { enrollments } = useStudent();
  const [tab, setTab] = useState<TabFilter>("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("recent");

  const enrolled = getEnrolledCourseObjects(enrollments);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrolled.filter(({ course, percent }) => {
      if (tab === "in-progress" && percent === 100) return false;
      if (tab === "completed" && percent < 100) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.instructorName.toLowerCase().includes(q) ||
        course.categoryName.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "progress-desc") return b.percent - a.percent;
      if (sortBy === "title") return a.course.title.localeCompare(b.course.title);
      return 0;
    });
  }, [enrolled, tab, search, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            My Learning
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track lesson progress and jump directly back into your active courses.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/courses">Explore More Courses</Link>
        </Button>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={tab} onValueChange={(v) => setTab(v as TabFilter)}>
            <TabsList>
              <TabsTrigger value="all">
                All Courses ({enrolled.length})
              </TabsTrigger>
              <TabsTrigger value="in-progress">
                In Progress ({enrolled.filter((i) => i.percent < 100).length})
              </TabsTrigger>
              <TabsTrigger value="completed">
                Completed ({enrolled.filter((i) => i.percent === 100).length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-64">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Filter your courses..."
                ariaLabel="Search my learning"
              />
            </div>

            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as SortOption)}
            >
              <SelectTrigger className="w-[175px]" aria-label="Sort my courses">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Recently Accessed</SelectItem>
                <SelectItem value="progress-desc">Highest Progress</SelectItem>
                <SelectItem value="title">Title: A to Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Course Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No courses in this view"
          description="Try switching tabs, clearing your search query, or enrolling in a new course from the catalog."
          actionLabel="Reset Filters"
          onAction={() => {
            setTab("all");
            setSearch("");
            setSortBy("recent");
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(({ course, progress, percent }) => (
            <article
              key={course.id}
              className="flex flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(31,41,55,0.04)]"
            >
              <div className="relative aspect-video border-b border-[#E5E7EB] bg-[#F9FAF9]">
                <Image
                  src={course.thumbnail}
                  alt={course.title}
                  width={500}
                  height={260}
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-3 top-3">
                  <Badge variant={percent === 100 ? "success" : "secondary"}>
                    {percent === 100 ? "Completed" : "In Progress"}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-medium text-[#6B8F71]">
                  {course.categoryName}
                </p>
                <h2 className="mt-1.5 line-clamp-2 text-base font-semibold text-[#1F2937]">
                  {course.title}
                </h2>
                <p className="mt-1 text-xs text-[#6B7280]">
                  {course.instructorName}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6B7280]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-[#6B8F71]" />
                    Enrolled:{" "}
                    {progress.enrolledAt
                      ? formatShortDate(progress.enrolledAt)
                      : progress.purchasedAt}
                  </span>
                  {(progress.expiresAt || course.expiresAt) && (
                    <span
                      className={
                        isDateExpired(progress.expiresAt || course.expiresAt)
                          ? "font-medium text-[#DC2626]"
                          : ""
                      }
                    >
                      {isDateExpired(progress.expiresAt || course.expiresAt)
                        ? "Expired: "
                        : "Expires: "}
                      {formatShortDate(progress.expiresAt || course.expiresAt)}
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#374151]">
                      {percent}% complete
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#6B7280]">
                      <Clock className="h-3.5 w-3.5 text-[#6B8F71]" />
                      {progress.lastAccessed}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div
                      className="h-full rounded-full bg-[#6B8F71] transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-auto flex flex-col gap-2 pt-5 sm:flex-row">
                  <Button asChild className="flex-1">
                    <Link href={`/student/learning/${course.id}`}>
                      <PlayCircle className="h-4 w-4" />
                      {percent === 100 ? "Review Course" : "Continue Learning"}
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="flex-1">
                    <Link href={`/student/classroom/${course.id}`}>Classroom</Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

