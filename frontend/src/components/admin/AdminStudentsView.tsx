"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  Eye,
  GraduationCap,
  Phone,
  Search,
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
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { Pagination } from "@/components/common/Pagination";
import { useAdmin } from "@/providers/AdminProvider";
import { formatShortDate } from "@/lib/utils";
import type { AdminStudent } from "@/types";

const ITEMS_PER_PAGE = 7;

export function AdminStudentsView() {
  const { students, toggleStudentStatus } = useAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [studentToToggle, setStudentToToggle] = useState<AdminStudent | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.targetPreparation && s.targetPreparation.toLowerCase().includes(q));
      const matchStatus = statusFilter === "all" || s.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [students, search, statusFilter]);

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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Students Directory</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review student registrations, curriculum enrollments, lifetime expenditure, and account status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            {filtered.length} Students Listed
          </Badge>
        </div>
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
            placeholder="Search students by name or email..."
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

      {/* Students Table (SRS 16.4) */}
      <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-xs">
        {paginated.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="min-w-[180px] px-4 py-3.5 whitespace-nowrap">Student</th>
                  <th className="min-w-[210px] px-4 py-3.5 whitespace-nowrap">Contact & Phone</th>
                  <th className="min-w-[160px] px-4 py-3.5 whitespace-nowrap">Preparing For</th>
                  <th className="min-w-[180px] px-4 py-3.5 whitespace-nowrap">Enrolled Courses</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Total Spending</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Registration Date</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {paginated.map((student) => (
                  <tr key={student.id} className="transition-colors hover:bg-[#F9FAF9]/75">
                    {/* Student Name */}
                    <td className="min-w-[180px] px-4 py-3.5 align-middle">
                      <div className="flex items-center gap-3">
                        <AdminImage
                          src={student.avatar}
                          alt={student.name}
                          width={36}
                          height={36}
                          fallbackType="avatar"
                          className="h-9 w-9 shrink-0 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/students/${student.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block truncate font-semibold text-[#1F2937] hover:text-[#4B6B50] hover:underline"
                            title={student.name}
                          >
                            {student.name}
                          </Link>
                          <p className="text-[11px] text-[#6B7280] whitespace-nowrap">ID: {student.id.slice(-6)}</p>
                        </div>
                      </div>
                    </td>

                    {/* Contact & Phone */}
                    <td className="min-w-[210px] px-4 py-3.5 align-middle">
                      <p className="max-w-[230px] truncate text-xs font-medium text-[#1F2937]" title={student.email}>
                        {student.email}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B7280] whitespace-nowrap">
                        <Phone className="h-3 w-3 shrink-0 text-[#6B8F71]" />
                        <span>{student.phone || "No phone added"}</span>
                      </div>
                    </td>

                    {/* Preparing For */}
                    <td className="min-w-[160px] px-4 py-3.5 align-middle">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3EE] px-2.5 py-1 text-xs font-medium text-[#2D5A34] whitespace-nowrap">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#4B6B50]" />
                        {student.targetPreparation || "General Learning"}
                      </span>
                    </td>

                    {/* Enrolled Courses */}
                    <td className="min-w-[180px] px-4 py-3.5 align-middle">
                      <p className="font-medium text-[#1F2937] whitespace-nowrap">{student.enrolledCoursesCount} courses</p>
                      {student.courses && student.courses.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {student.courses.slice(0, 2).map((c) => (
                            <span
                              key={c.id}
                              className="max-w-[165px] truncate rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] text-[#4B5563]"
                              title={`${c.title}${c.expiresAt ? ` (Expires ${formatShortDate(c.expiresAt)})` : ""}`}
                            >
                              {c.title}
                            </span>
                          ))}
                          {student.courses.length > 2 && (
                            <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] text-[#6B7280]">
                              +{student.courses.length - 2} more
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Total Spending */}
                    <td className="px-4 py-3.5 font-semibold text-[#1F2937] whitespace-nowrap align-middle">
                      ₹{student.totalSpent}
                    </td>

                    {/* Registration Date */}
                    <td className="px-4 py-3.5 text-xs text-[#6B7280] whitespace-nowrap align-middle">
                      {student.registrationDate}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          student.status === "Active"
                            ? "bg-[#EEF3EE] text-[#16A34A]"
                            : "bg-[#FEF2F2] text-[#DC2626]"
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right whitespace-nowrap align-middle">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          title="Open student details & edit in new tab"
                          aria-label={`View student ${student.name}`}
                          className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                        >
                          <Link
                            href={`/admin/students/${student.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStudentToToggle(student)}
                          aria-label={student.status === "Active" ? "Suspend student" : "Activate student"}
                          className={`h-8 w-8 p-0 ${
                            student.status === "Active"
                              ? "text-[#6B7280] hover:text-[#DC2626]"
                              : "text-[#16A34A] hover:text-[#16A34A]"
                          }`}
                        >
                          {student.status === "Active" ? (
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
            title="No Students Found"
            description="No student records matched your search filters."
            actionLabel="Clear Filter"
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

      {/* Confirmation Dialog for Status Toggle */}
      <ConfirmationDialog
        open={Boolean(studentToToggle)}
        onOpenChange={(open) => !open && setStudentToToggle(null)}
        title={
          studentToToggle?.status === "Active"
            ? `Suspend ${studentToToggle.name}?`
            : `Reactivate ${studentToToggle?.name}?`
        }
        description={
          studentToToggle?.status === "Active"
            ? "Suspending will block this student from learning dashboard access."
            : "Reactivating will restore course access and certificate eligibility."
        }
        confirmLabel={studentToToggle?.status === "Active" ? "Suspend Account" : "Reactivate Account"}
        variant={studentToToggle?.status === "Active" ? "destructive" : "default"}
        onConfirm={() => {
          if (studentToToggle) {
            toggleStudentStatus(studentToToggle.id);
            setStudentToToggle(null);
          }
        }}
      />
    </div>
  );
}

