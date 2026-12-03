"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BookOpen,
  Copy,
  Edit2,
  Eye,
  Loader2,
  PlusCircle,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useInstructor, normalizeBackendInstructorCourse } from "@/providers/InstructorProvider";
import { instructorService } from "@/lib/services/instructor.service";
import { formatShortDate } from "@/lib/utils";
import { formatINR } from "@/lib/currency";
import type { CourseStatus, InstructorCourseRecord } from "@/types";

type StatusTab = "All" | CourseStatus;

const STATUS_TABS: StatusTab[] = [
  "All",
  "Published",
  "Draft",
  "Pending Approval",
  "Rejected",
  "Expired",
];

export function InstructorCoursesView() {
  const {
    courses: providerCourses,
    duplicateCourse,
    deleteCourse,
    submitCourseForApproval,
  } = useInstructor();
  const [courses, setCourses] = useState<InstructorCourseRecord[]>([]);
  const [tab, setTab] = useState<StatusTab>("All");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] =
    useState<InstructorCourseRecord | null>(null);
  const [previewCourse, setPreviewCourse] =
    useState<InstructorCourseRecord | null>(null);

  const loadCourses = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await instructorService.getInstructorCourses({ limit: 100 });
      const rawItems = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
      const mapped: InstructorCourseRecord[] = rawItems.map(normalizeBackendInstructorCourse);
      setCourses(mapped);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load courses.";
      console.error("Failed to load instructor courses:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    instructorService
      .getInstructorCourses({ limit: 100 })
      .then((res) => {
        if (!active) return;
        const rawItems = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
        setCourses(rawItems.map(normalizeBackendInstructorCourse));
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load courses.";
        console.error("Failed to load instructor courses:", err);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allCourses = useMemo(() => {
    const map = new Map<string, InstructorCourseRecord>();
    for (const c of courses) {
      if (c && c.id) map.set(c.id, c);
    }
    for (const p of providerCourses || []) {
      if (p && p.id && !map.has(p.id)) {
        map.set(p.id, p);
      }
    }
    return Array.from(map.values());
  }, [courses, providerCourses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCourses.filter((course) => {
      if (tab !== "All" && course.status !== tab) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.categoryName.toLowerCase().includes(q) ||
        course.subcategory.toLowerCase().includes(q)
      );
    });
  }, [allCourses, tab, search]);

  const statusBadgeVariant = (status: CourseStatus) => {
    if (status === "Published") return "success" as const;
    if (status === "Rejected" || status === "Expired") return "destructive" as const;
    if (status === "Pending Approval") return "default" as const;
    return "secondary" as const;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            My Courses ({allCourses.length})
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Manage published curricula, drafts, and courses awaiting approval.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadCourses}
            disabled={isLoading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>

          <Button asChild>
            <Link href="/instructor/courses/create">
              <PlusCircle className="h-4 w-4" />
              Create Course
            </Link>
          </Button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <Tabs value={tab} onValueChange={(v) => setTab(v as StatusTab)}>
            <TabsList>
              {STATUS_TABS.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {s} (
                  {s === "All"
                    ? allCourses.length
                    : allCourses.filter((c) => c.status === s).length}
                  )
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="w-full xl:w-72">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search your courses..."
              ariaLabel="Search instructor courses"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white p-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
          <p className="mt-3 text-sm text-[#6B7280]">Loading courses from database...</p>
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={loadCourses} className="mt-3">
            Retry
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={courses.length === 0 ? "No courses yet" : "No courses match this filter"}
          description={
            courses.length === 0
              ? "You haven't created any courses yet. Click Create Course to get started."
              : "Try switching status tabs or clearing your search query."
          }
          actionLabel="Create New Course"
          actionHref="/instructor/courses/create"
        />
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E5E7EB] bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-5 py-3.5">Course</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Validity (Start &amp; Expiry)</th>
                <th className="px-4 py-3.5">Students</th>
                <th className="px-4 py-3.5">Rating</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((course) => (
                <tr key={course.id} className="hover:bg-[#F9FAF9]/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Image
                        src={course.thumbnail}
                        alt={course.title}
                        width={64}
                        height={40}
                        className="h-11 w-16 shrink-0 rounded-[6px] border border-[#E5E7EB] object-cover"
                      />
                      <div className="min-w-0 max-w-[260px]">
                        <p className="truncate font-semibold text-[#1F2937]">
                          {course.title}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          Updated {course.updatedAt}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-xs font-medium text-[#374151]">
                    {course.categoryName}
                  </td>
                  <td className="px-4 py-4 font-semibold text-[#1F2937]">
                    {course.isFree
                      ? "Free"
                      : formatINR(course.price, { freeLabel: "Free" })}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#6B7280]">
                    <p>
                      Start:{" "}
                      <span className="font-medium text-[#1F2937]">
                        {formatShortDate(course.startDate, "Pending Admin")}
                      </span>
                    </p>
                    <p>
                      Expires:{" "}
                      <span
                        className={`font-medium ${
                          course.status === "Expired" ? "text-[#DC2626]" : "text-[#1F2937]"
                        }`}
                      >
                        {formatShortDate(course.expiresAt, "Pending Admin")}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-4 text-[#374151]">
                    {course.studentsCount.toLocaleString()}
                  </td>
                  <td className="px-4 py-4 text-[#374151]">
                    {course.rating > 0 ? `${course.rating.toFixed(1)} ★` : "—"}
                  </td>
                  <td className="px-4 py-4">
                    <Badge variant={statusBadgeVariant(course.status)}>
                      {course.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {course.status === "Published" ? (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="View live course"
                          aria-label={`View live course ${course.title}`}
                        >
                          <Link href={`/courses/${course.slug}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="Preview draft"
                          aria-label={`Preview draft ${course.title}`}
                          onClick={() => setPreviewCourse(course)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      )}

                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs text-[#4B6B50] hover:bg-[#EEF3EE]"
                        title="Manage Classroom"
                        aria-label={`Manage classroom for ${course.title}`}
                      >
                        <Link href={`/instructor/courses/${course.id}/classroom`}>
                          <BookOpen className="mr-1 h-3.5 w-3.5" />
                          Classroom
                        </Link>
                      </Button>

                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        title="Edit course"
                        aria-label={`Edit ${course.title}`}
                      >
                        <Link href={`/instructor/courses/${course.id}/edit`}>
                          <Edit2 className="h-4 w-4" />
                        </Link>
                      </Button>

                      {(course.status === "Draft" || course.status === "Rejected") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0 text-[#2D5A27] hover:bg-[#EEF3EE] hover:text-[#2D5A27]"
                          title="Submit for Approval"
                          aria-label={`Submit ${course.title} for approval`}
                          onClick={async () => {
                            await submitCourseForApproval(course.id);
                            loadCourses();
                          }}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        aria-label={`Duplicate ${course.title}`}
                        title="Duplicate as Draft"
                        onClick={() => duplicateCourse(course.id)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`Delete ${course.title}`}
                        title="Delete course"
                        onClick={() => setConfirmDelete(course)}
                        className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2] hover:border-[#DC2626]/30 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Preview Modal for Draft/Pending Courses */}
      <Dialog
        open={Boolean(previewCourse)}
        onOpenChange={(open) => !open && setPreviewCourse(null)}
      >
        <DialogContent className="sm:max-w-lg">
          {previewCourse && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant={statusBadgeVariant(previewCourse.status)}>
                    {previewCourse.status}
                  </Badge>
                  <span className="text-xs text-[#6B7280]">
                    {previewCourse.categoryName}
                  </span>
                </div>
                <DialogTitle className="pt-1">{previewCourse.title}</DialogTitle>
                <DialogDescription>{previewCourse.subtitle}</DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm text-[#374151]">
                <Image
                  src={previewCourse.thumbnail}
                  alt={previewCourse.title}
                  width={500}
                  height={260}
                  className="h-44 w-full rounded-[8px] border border-[#E5E7EB] object-cover"
                />
                <p>{previewCourse.description}</p>
                <p className="text-xs text-[#6B7280]">
                  {previewCourse.curriculum?.length || 0} section(s) · Level:{" "}
                  {previewCourse.level} ·{" "}
                  {previewCourse.isFree
                    ? "Free"
                    : formatINR(
                        previewCourse.discountPrice || previewCourse.price,
                        { freeLabel: "Free" }
                      )}
                </p>
                {(previewCourse.startDate || previewCourse.expiresAt) && (
                  <div className="grid grid-cols-2 gap-2 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-2.5 text-xs">
                    <div>
                      <span className="text-[#6B7280]">Start Date:</span>{" "}
                      <span className="font-semibold text-[#1F2937]">
                        {formatShortDate(previewCourse.startDate, "Not set")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6B7280]">Expiry Date:</span>{" "}
                      <span className="font-semibold text-[#1F2937]">
                        {formatShortDate(previewCourse.expiresAt, "Not set")}
                      </span>
                    </div>
                  </div>
                )}
                {(previewCourse.status === "Draft" || previewCourse.status === "Rejected") && (
                  <div className="flex justify-end pt-2">
                    <Button
                      onClick={async () => {
                        const id = previewCourse.id;
                        setPreviewCourse(null);
                        await submitCourseForApproval(id);
                        loadCourses();
                      }}
                    >
                      <Send className="mr-2 h-4 w-4" />
                      Submit for Approval
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(confirmDelete)}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title="Delete this course?"
        description={`Remove "${confirmDelete?.title ?? ""}" from your instructor workspace?`}
        confirmLabel="Delete Course"
        variant="destructive"
        onConfirm={() => {
          if (confirmDelete) {
            deleteCourse(confirmDelete.id);
            setCourses((prev) => prev.filter((c) => c.id !== confirmDelete.id));
          }
        }}
      />
    </div>
  );
}
