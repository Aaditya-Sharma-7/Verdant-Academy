"use client";

import React, { useMemo, useState } from "react";
import { AdminImage } from "@/components/admin/AdminImage";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  PlayCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CourseScheduleModal } from "@/components/admin/CourseScheduleModal";
import { EmptyState } from "@/components/common/EmptyState";
import { useAdmin } from "@/providers/AdminProvider";
import type { AdminCourse } from "@/types";

export function AdminCourseApprovalsView() {
  const { courses, approveCourse, rejectCourse, requestCourseChanges, refreshCourses } = useAdmin();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pendingCourses = useMemo(() => {
    return courses.filter((c) => {
      const s = (c.status as string).toLowerCase().replace(/\s+/g, "_");
      return s === "pending" || s === "pending_approval";
    });
  }, [courses]);

  const [previewCourse, setPreviewCourse] = useState<AdminCourse | null>(null);
  const [courseToApprove, setCourseToApprove] = useState<AdminCourse | null>(null);
  const [courseToReject, setCourseToReject] = useState<AdminCourse | null>(null);
  const [rejectionFeedback, setRejectionFeedback] = useState("");
  const [courseToRequestChanges, setCourseToRequestChanges] = useState<AdminCourse | null>(null);
  const [changeRequestText, setChangeRequestText] = useState("");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">Course Approvals Queue</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Review instructor curriculum submissions, inspect video lessons, verify pricing, and ensure editorial standards.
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
          <Badge className="bg-[#FEFCE8] text-[#CA8A04] text-xs">
            {pendingCourses.length} Pending Approval
          </Badge>
        </div>
      </div>

      {/* Cards List of Pending Courses (SRS 16.8) */}
      {pendingCourses.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {pendingCourses.map((course) => (
            <div
              key={course.id}
              className="flex flex-col justify-between rounded-[12px] border border-[#E5E7EB] bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="space-y-4">
                {/* Course Header & Thumbnail */}
                <div className="flex items-start gap-4">
                  <AdminImage
                    src={course.thumbnail}
                    alt={course.title}
                    width={112}
                    height={72}
                    fallbackType="course"
                    className="h-20 w-28 shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[4px] bg-[#EEF3EE] px-2 py-0.5 text-[10px] font-semibold text-[#3B5941]">
                        {course.categoryName}
                      </span>
                      <span className="rounded-[4px] bg-[#F3F4F6] px-2 py-0.5 text-[10px] text-[#374151]">
                        {course.level}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-bold text-[#1F2937] line-clamp-2">
                      {course.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#6B7280]">
                      Submitted on {course.submittedDate}
                    </p>
                  </div>
                </div>

                {/* Instructor Info */}
                <div className="flex items-center justify-between rounded-[8px] bg-[#F9FAF9] p-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <AdminImage
                      src={course.instructorAvatar}
                      alt={course.instructorName}
                      width={32}
                      height={32}
                      fallbackType="avatar"
                      className="h-8 w-8 rounded-full border border-[#D5E1D7] object-cover"
                    />
                    <div>
                      <p className="font-semibold text-[#1F2937]">{course.instructorName}</p>
                      <p className="text-[11px] text-[#6B7280]">{course.instructorEmail}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-[#6B7280]">Listed Price</span>
                    <p className="text-sm font-bold text-[#1F2937]">₹{course.price} INR</p>
                  </div>
                </div>

                {/* Course Description */}
                <p className="text-xs leading-relaxed text-[#4B5563] line-clamp-3">
                  {course.description}
                </p>

                {/* Curriculum Preview Stat */}
                <div className="flex items-center gap-4 text-xs text-[#6B7280]">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-[#6B8F71]" />
                    {course.sectionsCount} Sections
                  </span>
                  <span className="flex items-center gap-1">
                    <PlayCircle className="h-3.5 w-3.5 text-[#6B8F71]" />
                    {course.lessonsCount} Video Lessons
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#6B8F71]" />
                    {course.duration}
                  </span>
                </div>
              </div>

              {/* Action Buttons (Approve, Reject, Request Changes, Full Preview) */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E7EB] pt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewCourse(course)}
                  className="gap-1.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Full Curriculum
                </Button>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCourseToRequestChanges(course);
                      setChangeRequestText("");
                    }}
                    className="gap-1 text-xs text-[#374151]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Request Changes
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setCourseToReject(course);
                      setRejectionFeedback("");
                    }}
                    className="gap-1 text-xs text-[#DC2626] hover:bg-[#FEF2F2]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setCourseToApprove(course)}
                    className="gap-1 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Course
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-8 shadow-xs">
          <EmptyState
            title="Approvals Queue Is Empty"
            description="All instructor course submissions have been reviewed and processed."
          />
        </div>
      )}

      {/* Curriculum Preview Modal (SRS 16.8) */}
      <Dialog open={Boolean(previewCourse)} onOpenChange={() => setPreviewCourse(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Course & Curriculum Audit Preview</DialogTitle>
            <DialogDescription>
              Review all module breakdown, lesson durations, and preview eligibility.
            </DialogDescription>
          </DialogHeader>
          {previewCourse && (
            <div className="space-y-4 py-2 text-xs">
              <div className="flex items-start gap-3 border-b border-[#E5E7EB] pb-3">
                <AdminImage
                  src={previewCourse.thumbnail}
                  alt={previewCourse.title}
                  width={96}
                  height={64}
                  fallbackType="course"
                  className="h-16 w-24 shrink-0 rounded-[6px] border border-[#E5E7EB] object-cover"
                />
                <div>
                  <h3 className="text-sm font-bold text-[#1F2937]">{previewCourse.title}</h3>
                  <p className="mt-0.5 text-[#6B7280]">
                    By {previewCourse.instructorName} · {previewCourse.categoryName} · ₹{previewCourse.price} INR
                  </p>
                  <p className="mt-1 text-[11px] text-[#4B5563]">{previewCourse.description}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold uppercase tracking-wider text-[#374151]">
                  Curriculum Breakdown ({previewCourse.sections?.length || previewCourse.sectionsCount} Sections)
                </h4>
                <div className="mt-2 space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {previewCourse.sections && previewCourse.sections.length > 0 ? (
                    previewCourse.sections.map((section, idx) => (
                      <div
                        key={section.id || idx}
                        className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-3"
                      >
                        <p className="font-bold text-[#1F2937]">
                          Section {idx + 1}: {section.title}
                        </p>
                        <div className="mt-2 divide-y divide-[#E5E7EB]">
                          {section.lessons.map((lesson) => (
                            <div
                              key={lesson.id}
                              className="flex items-center justify-between py-1.5 text-[11px]"
                            >
                              <span className="flex items-center gap-1.5 text-[#374151]">
                                <PlayCircle className="h-3.5 w-3.5 text-[#6B8F71]" />
                                {lesson.title}
                              </span>
                              <div className="flex items-center gap-2">
                                {lesson.isPreview && (
                                  <span className="rounded bg-[#EEF3EE] px-1.5 py-0.2 text-[9px] font-semibold text-[#3B5941]">
                                    Free Preview
                                  </span>
                                )}
                                <span className="font-mono text-[#6B7280]">{lesson.duration}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 text-center text-[#6B7280]">
                      Standard 4-module video curriculum outlined with {previewCourse.lessonsCount} lessons.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="outline" onClick={() => setPreviewCourse(null)}>
              Close
            </Button>
            {previewCourse && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="text-[#DC2626] hover:bg-[#FEF2F2]"
                  onClick={() => {
                    setCourseToReject(previewCourse);
                    setPreviewCourse(null);
                  }}
                >
                  Reject
                </Button>
                <Button
                  onClick={() => {
                    setCourseToApprove(previewCourse);
                    setPreviewCourse(null);
                  }}
                >
                  Approve Course
                </Button>
              </div>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve & Schedule Course Modal (Admin sets Start Date & Expiry Date) */}
      <CourseScheduleModal
        open={Boolean(courseToApprove)}
        onOpenChange={(open) => !open && setCourseToApprove(null)}
        courseTitle={courseToApprove?.title || "Course"}
        mode="approve"
        initialStartDate={courseToApprove?.startDate}
        initialExpiresAt={courseToApprove?.expiresAt}
        onConfirm={async ({ startDate, expiresAt }) => {
          if (courseToApprove) {
            await approveCourse(courseToApprove.id, { startDate, expiresAt });
            setCourseToApprove(null);
          }
        }}
      />

      {/* Dialog: Request Changes (SRS 16.8) */}
      <Dialog open={Boolean(courseToRequestChanges)} onOpenChange={() => setCourseToRequestChanges(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Changes from Instructor</DialogTitle>
            <DialogDescription>
              Specify the revisions required before this course can be approved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-[#374151]">Revision Instructions</label>
            <textarea
              value={changeRequestText}
              onChange={(e) => setChangeRequestText(e.target.value)}
              placeholder="e.g. Please add downloadable exercise code repositories for Sections 2 & 3."
              rows={4}
              className="w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourseToRequestChanges(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (courseToRequestChanges && changeRequestText.trim()) {
                  requestCourseChanges(courseToRequestChanges.id, changeRequestText.trim());
                  setCourseToRequestChanges(null);
                }
              }}
            >
              Send Revision Notice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Reject Course (SRS 16.8) */}
      <Dialog open={Boolean(courseToReject)} onOpenChange={() => setCourseToReject(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Course Submission</DialogTitle>
            <DialogDescription>
              Provide clear editorial feedback explaining why this submission does not meet Verdant catalog standards.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <label className="text-xs font-semibold text-[#374151]">Rejection Reason</label>
            <textarea
              value={rejectionFeedback}
              onChange={(e) => setRejectionFeedback(e.target.value)}
              placeholder="e.g. Video audio quality has background hiss, or curriculum duplicates existing course."
              rows={4}
              className="w-full rounded-[8px] border border-[#E5E7EB] p-2.5 text-xs text-[#1F2937] focus:outline-none"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCourseToReject(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (courseToReject) {
                  rejectCourse(courseToReject.id, rejectionFeedback);
                  setCourseToReject(null);
                }
              }}
            >
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

