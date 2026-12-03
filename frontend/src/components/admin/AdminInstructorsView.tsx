"use client";

import React, { useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  BookOpen,
  Eye,
  Phone,
  Search,
  Star,
  UserCheck,
  UserX,
  X,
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
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import { formatShortDate } from "@/lib/utils";
import type { AdminInstructor } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminInstructorsView() {
  const { instructors, toggleInstructorStatus } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingInstructor, setViewingInstructor] = useState<AdminInstructor | null>(null);
  const [instructorToToggle, setInstructorToToggle] = useState<AdminInstructor | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return instructors.filter((i) => {
      const matchSearch =
        i.name.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        (i.phone && i.phone.toLowerCase().includes(q)) ||
        i.professionalTitle.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || i.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [instructors, search, statusFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE) || 1;
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Instructor Directory</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Supervise approved course instructors, curriculum volume, ratings, and payout eligibility.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {filtered.length} Instructors Listed
          </Badge>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col flex-wrap gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search instructors by name, title, email..."
            className="h-9 pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span className="font-medium">Status:</span>
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 min-w-[130px] text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(search || statusFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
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

      {/* Instructors Table (SRS 16.5) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="px-4 py-3.5">Instructor</th>
                  <th className="px-4 py-3.5">Courses</th>
                  <th className="px-4 py-3.5">Students</th>
                  <th className="px-4 py-3.5">Total Earnings</th>
                  <th className="px-4 py-3.5">Rating</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((instructor) => (
                  <tr key={instructor.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Instructor Name + Avatar + Title */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <AdminImage
                          src={instructor.avatar}
                          alt={instructor.name}
                          width={40}
                          height={40}
                          fallbackType="avatar"
                          className="h-10 w-10 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                        />
                        <div>
                          <p className="font-semibold text-[#1F2937]">{instructor.name}</p>
                          <p className="max-w-[220px] truncate text-xs text-[#4B6B50]">
                            {instructor.professionalTitle}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">{instructor.email}</p>
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B7280]">
                            <Phone className="h-3 w-3 text-[#6B8F71]" />
                            <span>{instructor.phone || "No phone added"}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Total Courses */}
                    <td className="px-4 py-3.5 font-medium text-[#1F2937]">
                      {instructor.totalCourses}
                    </td>

                    {/* Total Students */}
                    <td className="px-4 py-3.5 text-[#374151]">
                      {instructor.totalStudents.toLocaleString()}
                    </td>

                    {/* Total Earnings */}
                    <td className="px-4 py-3.5 font-semibold text-[#1F2937]">
                      ₹{instructor.totalEarnings.toLocaleString("en-IN")}
                    </td>

                    {/* Rating */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 font-semibold text-[#3B5941]">
                        <Star className="h-3.5 w-3.5 fill-[#6B8F71] text-[#6B8F71]" />
                        <span>{instructor.rating.toFixed(1)}</span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          instructor.status === "Active"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : "bg-[#FEF2F2] text-[#DC2626]"
                        }`}
                      >
                        {instructor.status}
                      </span>
                    </td>

                    {/* Actions: View Profile, Activate / Suspend */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewingInstructor(instructor)}
                          aria-label={`View profile of ${instructor.name}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setInstructorToToggle(instructor)}
                          aria-label={instructor.status === "Active" ? "Suspend instructor" : "Activate instructor"}
                          className={`h-8 w-8 p-0 ${
                            instructor.status === "Active"
                              ? "text-[#6B7280] hover:text-[#DC2626]"
                              : "text-[#16A34A] hover:text-[#16A34A]"
                          }`}
                        >
                          {instructor.status === "Active" ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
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
            title="No Instructors Found"
            description="No instructors matched your search parameters."
            actionLabel="Reset Search"
            onAction={() => {
              setSearch("");
              setStatusFilter("all");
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

      {/* Instructor View Profile Modal */}
      <Dialog open={Boolean(viewingInstructor)} onOpenChange={() => setViewingInstructor(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Instructor Credentials & Profile Record</DialogTitle>
            <DialogDescription>
              Complete instructor profile, contact information, performance metrics, and authored curricula.
            </DialogDescription>
          </DialogHeader>
          {viewingInstructor && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-4 border-b border-[#E5E7EB] pb-4">
                <AdminImage
                  src={viewingInstructor.avatar}
                  alt={viewingInstructor.name}
                  width={64}
                  height={64}
                  fallbackType="avatar"
                  className="h-16 w-16 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                />
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-[#1F2937]">{viewingInstructor.name}</h3>
                  <p className="text-xs font-medium text-[#4B6B50]">
                    {viewingInstructor.professionalTitle}
                  </p>
                  <p className="text-xs text-[#6B7280]">{viewingInstructor.email}</p>
                  <Badge
                    className={`mt-1.5 text-[10px] ${
                      viewingInstructor.status === "Active"
                        ? "bg-[#EEF3EE] text-[#16A34A]"
                        : "bg-[#FEF2F2] text-[#DC2626]"
                    }`}
                  >
                    {viewingInstructor.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="flex items-center gap-1 text-[#6B7280]">
                    <Phone className="h-3.5 w-3.5 text-[#6B8F71]" /> Phone Number
                  </span>
                  <p className="mt-1 font-semibold text-[#1F2937]">
                    {viewingInstructor.phone || "Not provided"}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="text-[#6B7280]">Published Curricula</span>
                  <p className="mt-1 font-semibold text-[#1F2937]">{viewingInstructor.totalCourses} Masterclasses</p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="text-[#6B7280]">Students Mentored</span>
                  <p className="mt-1 font-semibold text-[#1F2937]">{viewingInstructor.totalStudents.toLocaleString()} Learners</p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="text-[#6B7280]">Accrued Earnings</span>
                  <p className="mt-1 font-semibold text-[#1F2937]">₹{viewingInstructor.totalEarnings.toLocaleString("en-IN")}</p>
                </div>
              </div>

              {/* Created Courses Details */}
              <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9]/50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                    <BookOpen className="h-3.5 w-3.5 text-[#4B6B50]" />
                    Authored Courses ({viewingInstructor.courses?.length || viewingInstructor.totalCourses})
                  </span>
                </div>
                {viewingInstructor.courses && viewingInstructor.courses.length > 0 ? (
                  <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1 text-xs">
                    {viewingInstructor.courses.map((course, idx) => (
                      <div
                        key={course.id || idx}
                        className="flex items-center justify-between gap-2 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[#1F2937]">{course.title}</p>
                          {(course.startDate || course.expiresAt) && (
                            <p className="text-[10px] text-[#6B7280]">
                              {course.startDate ? `Starts ${formatShortDate(course.startDate)}` : ""}
                              {course.startDate && course.expiresAt ? " · " : ""}
                              {course.expiresAt ? `Expires ${formatShortDate(course.expiresAt)}` : ""}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline" className="shrink-0 text-[10px] capitalize text-[#6B8F71]">
                          {course.status || "Published"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#6B7280]">
                    {viewingInstructor.totalCourses > 0
                      ? `${viewingInstructor.totalCourses} active masterclasses authored by this instructor.`
                      : "No courses authored yet."}
                  </p>
                )}
              </div>

              <div className="rounded-[8px] bg-[#F9FAF9] p-2 text-center text-[11px] text-[#6B7280]">
                User Database ID: <span className="font-mono text-[#1F2937]">{viewingInstructor.id}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingInstructor(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Instructor Status */}
      <ConfirmationDialog
        open={Boolean(instructorToToggle)}
        onOpenChange={(open) => !open && setInstructorToToggle(null)}
        title={
          instructorToToggle?.status === "Active"
            ? `Suspend ${instructorToToggle.name}?`
            : `Activate ${instructorToToggle?.name}?`
        }
        description={
          instructorToToggle?.status === "Active"
            ? "Suspending this instructor will hide their active courses from catalog recommendations."
            : "Activating this instructor will restore public catalog publishing privileges."
        }
        confirmLabel={instructorToToggle?.status === "Active" ? "Suspend Instructor" : "Activate Instructor"}
        variant={instructorToToggle?.status === "Active" ? "destructive" : "default"}
        onConfirm={() => {
          if (instructorToToggle) {
            toggleInstructorStatus(instructorToToggle.id);
            setInstructorToToggle(null);
          }
        }}
      />
    </div>
  );
}

