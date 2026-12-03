"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import {
  BookOpen,
  Eye,
  GraduationCap,
  Loader2,
  Phone,
  RefreshCw,
  Users,
} from "lucide-react";
import { SearchBar } from "@/components/common/SearchBar";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  instructorService,
  type InstructorStudentItem,
} from "@/lib/services/instructor.service";
import { formatShortDate, isDateExpired } from "@/lib/utils";

export function InstructorStudentsView() {
  const [students, setStudents] = useState<InstructorStudentItem[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewingStudent, setViewingStudent] = useState<InstructorStudentItem | null>(null);

  const loadStudents = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await instructorService.getInstructorStudents({
        search,
        courseId: courseFilter,
        status: statusFilter,
      });
      setStudents(res.students || []);
      if (res.courses && res.courses.length > 0) {
        setCourses(res.courses);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load enrolled students.";
      console.error("Failed to load enrolled students:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [search, courseFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStudents();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Enrolled Students ({students.length})
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Monitor learner enrollment dates and course completion progress.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={loadStudents}
          disabled={isLoading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-[12px] border border-[#E5E7EB] bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 md:max-w-sm">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by student name or email..."
            ariaLabel="Search students"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Select value={courseFilter} onValueChange={setCourseFilter}>
            <SelectTrigger className="w-[220px]" aria-label="Filter by course">
              <SelectValue placeholder="All Courses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Courses</SelectItem>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]" aria-label="Filter by status">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Completed">Completed</SelectItem>
              <SelectItem value="Cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[12px] border border-[#E5E7EB] bg-white p-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B8F71]" />
          <p className="mt-3 text-sm text-[#6B7280]">Loading enrolled students from database...</p>
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={loadStudents} className="mt-3">
            Retry
          </Button>
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title={search || courseFilter !== "all" || statusFilter !== "all" ? "No matching students found" : "No enrolled students yet"}
          description={
            search || courseFilter !== "all" || statusFilter !== "all"
              ? "Try clearing your search or course filters."
              : "When students enroll in your courses, they will appear here with live progress tracking."
          }
          actionLabel={search || courseFilter !== "all" || statusFilter !== "all" ? "Reset Filters" : undefined}
          onAction={
            search || courseFilter !== "all" || statusFilter !== "all"
              ? () => {
                  setSearch("");
                  setCourseFilter("all");
                  setStatusFilter("all");
                }
              : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[#E5E7EB] bg-white">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              <tr>
                <th className="px-5 py-3.5">Student</th>
                <th className="px-4 py-3.5">Contact & Phone</th>
                <th className="px-4 py-3.5">Preparing For</th>
                <th className="px-4 py-3.5">Enrolled Course</th>
                <th className="px-4 py-3.5">Enrolled &amp; Expiry</th>
                <th className="px-4 py-3.5">Progress</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {students.map((stu) => (
                <tr key={stu.id} className="hover:bg-[#F9FAF9]/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Image
                        src={stu.avatar || "/students/student-1.svg"}
                        alt={stu.name}
                        width={32}
                        height={32}
                        className="h-8 w-8 rounded-full border border-[#E5E7EB] object-cover"
                      />
                      <span className="font-semibold text-[#1F2937]">
                        {stu.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <p className="text-xs font-medium text-[#1F2937]">{stu.email}</p>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6B7280]">
                      <Phone className="h-3 w-3 text-[#6B8F71]" />
                      <span>{stu.phone || "No phone added"}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3EE] px-2.5 py-1 text-xs font-medium text-[#2D5A34]">
                      <GraduationCap className="h-3.5 w-3.5 text-[#4B6B50]" />
                      {stu.targetPreparation || "General Learning"}
                    </span>
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-4 text-xs font-medium text-[#374151]">
                    {stu.courseTitle}
                  </td>
                  <td className="px-4 py-4 text-xs text-[#6B7280]">
                    <p>
                      Enrolled:{" "}
                      <span className="font-medium text-[#1F2937]">
                        {formatShortDate(stu.enrollmentDate, "—")}
                      </span>
                    </p>
                    <p>
                      Expires:{" "}
                      <span
                        className={`font-medium ${
                          isDateExpired(stu.expiresAt) ? "text-[#DC2626]" : "text-[#1F2937]"
                        }`}
                      >
                        {formatShortDate(stu.expiresAt, "—")}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex w-28 items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                        <div
                          className="h-full rounded-full bg-[#6B8F71]"
                          style={{ width: `${Math.min(100, stu.progress)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#1F2937]">
                        {stu.progress}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <Badge
                      variant={stu.status === "Completed" ? "success" : "default"}
                    >
                      {stu.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setViewingStudent(stu)}
                      aria-label={`View details of ${stu.name}`}
                      className="h-8 w-8 p-0 text-[#6B7280] hover:text-[#1F2937]"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Student Details Dialog for Instructor */}
      <Dialog open={Boolean(viewingStudent)} onOpenChange={() => setViewingStudent(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Enrolled Student Record</DialogTitle>
            <DialogDescription>
              Learner profile details, contact information, and curriculum progress.
            </DialogDescription>
          </DialogHeader>
          {viewingStudent && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-4 border-b border-[#E5E7EB] pb-4">
                <Image
                  src={viewingStudent.avatar || "/students/student-1.svg"}
                  alt={viewingStudent.name}
                  width={56}
                  height={56}
                  className="h-14 w-14 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] object-cover"
                />
                <div className="flex-1">
                  <h3 className="text-base font-bold text-[#1F2937]">{viewingStudent.name}</h3>
                  <p className="text-xs text-[#6B7280]">{viewingStudent.email}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Badge
                      className={`text-[10px] ${
                        viewingStudent.status === "Completed"
                          ? "bg-[#EEF3EE] text-[#16A34A]"
                          : "bg-[#F3F4F6] text-[#374151]"
                      }`}
                    >
                      {viewingStudent.status}
                    </Badge>
                    <span className="inline-flex items-center gap-1 rounded bg-[#EEF3EE] px-2 py-0.5 text-[11px] font-medium text-[#2D5A34]">
                      <GraduationCap className="h-3 w-3 text-[#4B6B50]" />
                      Target: {viewingStudent.targetPreparation || "General Learning"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="flex items-center gap-1 text-[#6B7280]">
                    <Phone className="h-3.5 w-3.5 text-[#6B8F71]" /> Contact Phone
                  </span>
                  <p className="mt-1 font-semibold text-[#1F2937]">
                    {viewingStudent.phone || "Not provided"}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="text-[#6B7280]">Enrolled Date</span>
                  <p className="mt-1 font-semibold text-[#1F2937]">
                    {formatShortDate(viewingStudent.enrollmentDate, "—")}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="text-[#6B7280]">Course Start Date</span>
                  <p className="mt-1 font-semibold text-[#1F2937]">
                    {formatShortDate(viewingStudent.courseStartDate, "—")}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#F9FAF9] p-3">
                  <span className="text-[#6B7280]">Course Expiry Date</span>
                  <p
                    className={`mt-1 font-semibold ${
                      isDateExpired(viewingStudent.expiresAt) ? "text-[#DC2626]" : "text-[#1F2937]"
                    }`}
                  >
                    {formatShortDate(viewingStudent.expiresAt, "—")}
                  </p>
                </div>
              </div>

              <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9]/50 p-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                  <BookOpen className="h-3.5 w-3.5 text-[#4B6B50]" />
                  Enrolled Course
                </span>
                <p className="mt-1 text-sm font-medium text-[#1F2937]">
                  {viewingStudent.courseTitle}
                </p>
                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-[#6B7280]">
                    <span>Course Completion</span>
                    <span className="font-semibold text-[#1F2937]">{viewingStudent.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div
                      className="h-full rounded-full bg-[#6B8F71]"
                      style={{ width: `${Math.min(100, viewingStudent.progress)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingStudent(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
