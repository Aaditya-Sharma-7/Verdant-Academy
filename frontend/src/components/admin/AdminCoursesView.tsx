"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  Calendar,
  CheckCircle2,
  Eye,
  Film,
  RotateCcw,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { CourseScheduleModal } from "@/components/admin/CourseScheduleModal";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import { formatShortDate } from "@/lib/utils";
import type { AdminCourse } from "@/types";

const ITEMS_PER_PAGE = 6;

export function AdminCoursesView() {
  const {
    courses,
    categories,
    approveCourse,
    updateCourseDates,
    rejectCourse,
    deleteCourse,
    refreshCourses,
  } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [viewingCourse, setViewingCourse] = useState<AdminCourse | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<AdminCourse | null>(null);
  const [scheduleCourse, setScheduleCourse] = useState<{
    course: AdminCourse;
    mode: "approve" | "edit";
  } | null>(null);

  const isPending = (status: string) => {
    const s = String(status || "").toLowerCase().replace(/\s+/g, "_");
    return s === "pending" || s === "pending_approval";
  };

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.instructorName.toLowerCase().includes(search.toLowerCase());
      const matchTab =
        statusTab === "all" ||
        (statusTab === "pending"
          ? isPending(c.status)
          : c.status.toLowerCase() === statusTab.toLowerCase());
      const matchCat = categoryFilter === "all" || c.categoryName === categoryFilter;
      return matchSearch && matchTab && matchCat;
    });
  }, [courses, search, statusTab, categoryFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  const tabs = [
    { id: "all", label: "All Courses", count: courses.length },
    { id: "published", label: "Published", count: courses.filter((c) => c.status === "Published").length },
    { id: "pending", label: "Pending", count: courses.filter((c) => isPending(c.status)).length },
    { id: "draft", label: "Draft", count: courses.filter((c) => c.status === "Draft").length },
    { id: "rejected", label: "Rejected", count: courses.filter((c) => c.status === "Rejected").length },
    { id: "expired", label: "Expired", count: courses.filter((c) => c.status === "Expired").length },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Platform Masterclasses</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review all curriculum tracks, oversee publication status, and curate catalog offerings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              setIsRefreshing(true);
              await refreshCourses();
              setIsRefreshing(false);
            }}
            disabled={isRefreshing}
          >
            <RotateCcw className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/course-approvals">
              <CheckCircle2 className="h-4 w-4" />
              Approvals Queue ({courses.filter((c) => isPending(c.status)).length})
            </Link>
          </Button>
        </div>
      </div>

      {/* Status Tabs (SRS 16.7) */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setStatusTab(tab.id);
              setCurrentPage(1);
            }}
            className={`flex items-center gap-2 rounded-[8px] px-3.5 py-1.5 text-xs font-semibold transition-colors ${statusTab === tab.id
              ? "bg-[#374151] text-white"
              : "bg-white text-[#6B7280] border border-[#E5E7EB] hover:bg-[#F9FAF9] hover:text-[#1F2937]"
              }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] ${statusTab === tab.id ? "bg-white/20 text-white" : "bg-[#F3F4F6] text-[#6B7280]"
                }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col flex-wrap gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by course or instructor..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Category:</span>
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[140px] text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(search || categoryFilter !== "all" || statusTab !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
                setStatusTab("all");
                setCurrentPage(1);
              }}
              className="h-9 text-xs text-[#6B7280]"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {/* Courses Table (SRS 16.7) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Course</th>
                  <th className="px-4 py-3.5">Instructor</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Start &amp; Expiry</th>
                  <th className="px-4 py-3.5">Enrollments</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((course) => (
                  <tr key={course.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Course Thumbnail + Title */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <AdminImage
                          src={course.thumbnail}
                          alt={course.title}
                          width={60}
                          height={40}
                          fallbackType="course"
                          className="h-10 w-16 shrink-0 rounded-[6px] border border-[#E5E7EB] object-cover"
                        />
                        <div className="min-w-0 max-w-[260px]">
                          <p className="truncate font-semibold text-[#1F2937]">{course.title}</p>
                          <p className="text-xs text-[#6B7280]">
                            {course.lessonsCount} lessons · {course.duration}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Instructor */}
                    <td className="px-4 py-3.5 text-xs text-[#374151]">
                      <p className="font-medium text-[#1F2937]">{course.instructorName}</p>
                      <p className="text-[11px] text-[#6B7280]">{course.instructorEmail}</p>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-3.5">
                      <span className="rounded-[6px] bg-[#EEF3EE] px-2 py-0.5 text-xs font-medium text-[#3B5941]">
                        {course.categoryName}
                      </span>
                    </td>

                    {/* Price */}
                    <td className="px-4 py-3.5 font-semibold text-[#1F2937]">
                      ₹{course.price}
                    </td>

                    {/* Start & Expiry Dates */}
                    <td className="px-4 py-3.5 text-xs text-[#374151]">
                      <div className="space-y-0.5">
                        <p className="text-[11px] text-[#6B7280]">
                          Starts:{" "}
                          <span className="font-medium text-[#1F2937]">
                            {formatShortDate(course.startDate, "Not set")}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#6B7280]">
                          Expires:{" "}
                          <span
                            className={`font-medium ${
                              course.status === "Expired"
                                ? "text-[#DC2626]"
                                : "text-[#1F2937]"
                            }`}
                          >
                            {formatShortDate(course.expiresAt, "Not set")}
                          </span>
                        </p>
                      </div>
                    </td>

                    {/* Enrollments & Rating */}
                    <td className="px-4 py-3.5 text-xs text-[#374151]">
                      <p className="font-semibold text-[#1F2937]">{course.studentsEnrolled.toLocaleString()}</p>
                      {course.rating > 0 && (
                        <p className="text-[11px] text-[#6B8F71]">★ {course.rating.toFixed(1)} ({course.reviewCount})</p>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${course.status === "Published"
                          ? "bg-[#EEF3EE] text-[#16A34A]"
                          : course.status === "Pending"
                            ? "bg-[#FEFCE8] text-[#CA8A04]"
                            : course.status === "Draft"
                              ? "bg-[#F3F4F6] text-[#374151]"
                              : "bg-[#FEF2F2] text-[#DC2626]"
                          }`}
                      >
                        {course.status}
                      </span>
                    </td>

                    {/* Actions: View, Edit Schedule, Approve, Reject, Delete */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingCourse(course)}
                          aria-label={`View course ${course.title}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          aria-label={`Manage classroom for ${course.title}`}
                          title="Manage Course Classroom"
                          className="h-8 px-2 text-xs text-[#4B6B50] hover:bg-[#EEF3EE]"
                        >
                          <Link href={`/admin/courses/${course.id}/classroom`}>
                            <Film className="mr-1 h-3.5 w-3.5" />
                            Classroom
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setScheduleCourse({ course, mode: "edit" })}
                          aria-label={`Edit schedule for ${course.title}`}
                          title="Set / Edit Start & Expiry Dates"
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#4B6B50]"
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>

                        {isPending(course.status) && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setScheduleCourse({ course, mode: "approve" })}
                              aria-label={`Approve course ${course.title}`}
                              className="h-8 w-8 p-0 text-[#16A34A] hover:bg-[#EEF3EE]"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => rejectCourse(course.id)}
                              aria-label={`Reject course ${course.title}`}
                              className="h-8 w-8 p-0 text-[#DC2626] hover:bg-[#FEF2F2]"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCourseToDelete(course)}
                          aria-label={`Delete course ${course.title}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#DC2626]"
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
        ) : (
          <EmptyState
            title="No Courses Found"
            description="No masterclasses match your current filter criteria."
            actionLabel="Reset Search"
            onAction={() => {
              setSearch("");
              setCategoryFilter("all");
              setStatusTab("all");
              setCurrentPage(1);
            }}
          />
        )}

        {totalPages > 1 && (
          <div className="border-t border-[#E5E7EB] p-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </div>

      {/* View Course Details Modal */}
      <Dialog open={Boolean(viewingCourse)} onOpenChange={() => setViewingCourse(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Course Overview & Structure</DialogTitle>
            <DialogDescription>
              Detailed syllabus, instructor ownership, and commercial parameters.
            </DialogDescription>
          </DialogHeader>
          {viewingCourse && (
            <div className="space-y-4 py-2 text-xs">
              <div className="flex items-start gap-4 border-b border-[#E5E7EB] pb-4">
                <AdminImage
                  src={viewingCourse.thumbnail}
                  alt={viewingCourse.title}
                  width={90}
                  height={60}
                  fallbackType="course"
                  className="h-16 w-24 shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover"
                />
                <div>
                  <h3 className="text-base font-bold text-[#1F2937]">{viewingCourse.title}</h3>
                  <p className="mt-1 text-[#6B7280]">By {viewingCourse.instructorName} ({viewingCourse.categoryName})</p>
                  <div className="mt-2 flex gap-2">
                    <Badge variant="outline" className="text-[10px]">
                      {viewingCourse.level}
                    </Badge>
                    <Badge className="bg-[#EEF3EE] text-[#3B5941] text-[10px]">
                      ₹{viewingCourse.price} INR
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                <span className="font-semibold text-[#374151]">Course Summary</span>
                <p className="mt-1 leading-relaxed text-[#4B5563]">{viewingCourse.description}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-[8px] border border-[#E5E7EB] p-2">
                  <span className="text-[#6B7280]">Duration</span>
                  <p className="font-semibold text-[#1F2937]">{viewingCourse.duration}</p>
                </div>
                <div className="rounded-[8px] border border-[#E5E7EB] p-2">
                  <span className="text-[#6B7280]">Sections</span>
                  <p className="font-semibold text-[#1F2937]">{viewingCourse.sectionsCount} Sections</p>
                </div>
                <div className="rounded-[8px] border border-[#E5E7EB] p-2">
                  <span className="text-[#6B7280]">Lessons</span>
                  <p className="font-semibold text-[#1F2937]">{viewingCourse.lessonsCount} Total</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-[8px] border border-[#E5E7EB] p-2.5">
                  <span className="text-[#6B7280]">Starting Date</span>
                  <p className="mt-0.5 font-semibold text-[#1F2937]">
                    {formatShortDate(viewingCourse.startDate, "Not scheduled")}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E5E7EB] p-2.5">
                  <span className="text-[#6B7280]">Expiry Date</span>
                  <p
                    className={`mt-0.5 font-semibold ${
                      viewingCourse.status === "Expired" ? "text-[#DC2626]" : "text-[#1F2937]"
                    }`}
                  >
                    {formatShortDate(viewingCourse.expiresAt, "Not scheduled")}
                  </p>
                </div>
              </div>

              {viewingCourse.reviewFeedback && (
                <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-[#DC2626]">
                  <span className="font-semibold">Revision Feedback:</span>
                  <p className="mt-1">{viewingCourse.reviewFeedback}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            {viewingCourse && (
              <Button
                variant="outline"
                onClick={() => {
                  const target = viewingCourse;
                  setViewingCourse(null);
                  setScheduleCourse({ course: target, mode: "edit" });
                }}
              >
                <Calendar className="mr-1.5 h-4 w-4" />
                Edit Dates
              </Button>
            )}
            <Button variant="outline" onClick={() => setViewingCourse(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve or Edit Course Schedule Dates Modal */}
      <CourseScheduleModal
        open={Boolean(scheduleCourse)}
        onOpenChange={(open) => !open && setScheduleCourse(null)}
        courseTitle={scheduleCourse?.course.title || "Course"}
        mode={scheduleCourse?.mode || "edit"}
        initialStartDate={scheduleCourse?.course.startDate}
        initialExpiresAt={scheduleCourse?.course.expiresAt}
        onConfirm={async ({ startDate, expiresAt }) => {
          if (!scheduleCourse) return;
          if (scheduleCourse.mode === "approve") {
            await approveCourse(scheduleCourse.course.id, { startDate, expiresAt });
          } else {
            await updateCourseDates(scheduleCourse.course.id, { startDate, expiresAt });
          }
          setScheduleCourse(null);
        }}
      />

      {/* Confirmation Dialog for Deleting Course */}
      <ConfirmationDialog
        open={Boolean(courseToDelete)}
        onOpenChange={(open) => !open && setCourseToDelete(null)}
        title={`Delete course "${courseToDelete?.title}"?`}
        description="Are you sure you want to permanently remove this masterclass from the platform catalog? Enrolled students will lose access."
        confirmLabel="Delete Course"
        variant="destructive"
        onConfirm={() => {
          if (courseToDelete) {
            deleteCourse(courseToDelete.id);
            setCourseToDelete(null);
          }
        }}
      />
    </div>
  );
}

