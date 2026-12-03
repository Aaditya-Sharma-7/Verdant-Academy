"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  PlayCircle,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { StudentDashboardCharts } from "@/components/student/StudentDashboardCharts";
import { StudentLearningAnalyticsSection } from "@/components/analytics/StudentLearningAnalyticsSection";
import { CourseCard } from "@/components/landing/courses/CourseCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/providers/AuthProvider";
import { useStudent } from "@/providers/StudentProvider";
import { getEnrolledCourseObjects } from "@/lib/services/student.service";
import { COURSES } from "@/data/courses";
import { WEEKLY_LEARNING_ACTIVITY } from "@/data/students";
import {
  dashboardService,
  type StudentDashboardData,
} from "@/lib/services/dashboard.service";
import { formatShortDate, isDateExpired } from "@/lib/utils";

export function StudentDashboardView() {
  const { user } = useAuth();
  const { enrollments: fallbackEnrollments, profile } = useStudent();

  const [dashboardData, setDashboardData] = useState<StudentDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await dashboardService.getStudentDashboard();
      setDashboardData(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not reach student dashboard API";
      console.warn("Falling back to local student snapshot:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .getStudentDashboard()
      .then((data) => {
        if (!active) return;
        setDashboardData(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Could not reach student dashboard API";
        console.warn("Falling back to local student snapshot:", msg);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Fallback calculations from local store
  const fallbackItems = getEnrolledCourseObjects(fallbackEnrollments);
  const fallbackCompleted = fallbackItems.filter((item) => item.percent === 100).length;
  const fallbackHours = fallbackItems.reduce(
    (sum, item) => sum + item.progress.hoursLearned,
    0
  );
  const fallbackAvgProgress =
    fallbackItems.length > 0
      ? Math.round(
          fallbackItems.reduce((sum, item) => sum + item.percent, 0) /
            fallbackItems.length
        )
      : 0;

  // Live metrics prioritized
  const liveStats = dashboardData?.stats;
  const enrolledCount = liveStats?.enrolledCount ?? fallbackItems.length;
  const completedCount = liveStats?.completedCount ?? fallbackCompleted;
  const certificatesCount = liveStats?.certificatesCount ?? fallbackCompleted;

  const liveCourses = dashboardData?.courses;
  const avgProgress = liveCourses?.length
    ? Math.round(liveCourses.reduce((sum, c) => sum + (c.percent || 0), 0) / liveCourses.length)
    : fallbackAvgProgress;

  // Continue learning list
  const continueCourses = liveCourses?.length
    ? liveCourses
        .filter((c) => (c.percent || 0) < 100)
        .slice(0, 3)
        .map((c) => ({
          id: c.course?._id || c.enrollmentId,
          title: c.course?.title || "Enrolled Course",
          thumbnail: c.course?.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg",
          instructorName: c.course?.instructor?.name || "Instructor",
          percent: c.percent || 0,
          courseId: c.course?._id || c.enrollmentId,
          enrolledAt: c.enrolledAt,
          expiresAt: c.expiresAt || c.course?.expiresAt,
        }))
    : fallbackItems
        .filter((item) => item.percent < 100)
        .slice(0, 3)
        .map((item) => ({
          id: item.course.id,
          title: item.course.title,
          thumbnail: item.course.thumbnail,
          instructorName: item.course.instructorName,
          percent: item.percent,
          courseId: item.course.id,
          enrolledAt: item.progress.enrolledAt || item.progress.purchasedAt,
          expiresAt: item.progress.expiresAt || item.course.expiresAt,
        }));

  // Recommended courses
  const enrolledIds = new Set(
    liveCourses?.length
      ? liveCourses.map((c) => c.course?._id)
      : fallbackEnrollments.map((e) => e.courseId)
  );
  const recommendedCourses = COURSES.filter((c) => !enrolledIds.has(c.id)).slice(0, 3);

  const completionChartData = liveCourses?.length
    ? liveCourses.slice(0, 5).map((item) => ({
        name:
          (item.course?.title || "Course").length > 20
            ? `${(item.course?.title || "Course").slice(0, 18)}…`
            : item.course?.title || "Course",
        progress: item.percent || 0,
      }))
    : fallbackItems.slice(0, 5).map((item) => ({
        name:
          item.course.title.length > 20
            ? `${item.course.title.slice(0, 18)}…`
            : item.course.title,
        progress: item.percent,
      }));

  const recentActivities = [
    {
      id: "act-1",
      type: "Completed Lesson",
      title: "Designing Reusable Design System Primitives",
      meta: "Modern Next.js App Router · 2 hours ago",
      icon: <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />,
    },
    {
      id: "act-2",
      type: "New Enrollment",
      title: "Applied AI Engineering: Reliable LLM Workflows",
      meta: "Verified Learning Record",
      icon: <BookOpen className="h-4 w-4 text-[#6B8F71]" />,
    },
    {
      id: "act-3",
      type: "Certificate Earned",
      title: "Verified Course Completion Certificate",
      meta: "Available for Download",
      icon: <Award className="h-4 w-4 text-[#6B8F71]" />,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-[16px] border border-[#D5E1D7] bg-[#EEF3EE] p-6 sm:flex-row sm:items-center sm:p-7">
        <div className="space-y-1.5">
          <Badge className="bg-white">Student Learning Space</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            Welcome back, {user?.name ?? profile.fullName}!
          </h1>
          <p className="text-sm text-[#374151]">
            Overall learning progress:{" "}
            <strong className="font-semibold text-[#1F2937]">
              {avgProgress}% average completion
            </strong>{" "}
            across {enrolledCount} enrolled courses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild>
            <Link href="/student/my-learning">
              My Learning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="bg-white">
            <Link href="/courses">Browse Catalog</Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadDashboard}
            disabled={isLoading}
            className="h-9 px-2.5 bg-white/70 text-[#6B7280] hover:text-[#1F2937]"
            title="Refresh metrics"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </section>

      {error && (
        <div className="flex items-center justify-between rounded-[8px] border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Connected using offline demo mode ({error}).</span>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="font-semibold underline hover:text-[#991B1B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Stat Cards (Database-Derived) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Enrolled Courses"
          value={enrolledCount}
          subtitle="Active lifetime access"
          icon={<BookOpen className="h-5 w-5" />}
          href="/student/my-learning"
        />
        <StatCard
          title="Completed Courses"
          value={completedCount}
          subtitle="100% syllabus finished"
          trend={completedCount > 0 ? "Verified" : undefined}
          icon={<GraduationCap className="h-5 w-5" />}
          href="/student/my-learning"
        />
        <StatCard
          title="Hours Learned"
          value={`${fallbackHours.toFixed(1)}h`}
          subtitle="Learning logged"
          trend="+18% vs last wk"
          icon={<Clock className="h-5 w-5" />}
          href="/student/my-learning"
        />
        <StatCard
          title="Certificates Earned"
          value={certificatesCount}
          subtitle="Ready to view & print"
          icon={<Award className="h-5 w-5" />}
          href="/student/certificates"
        />
      </section>

      {/* Recharts Learning Analytics */}
      <StudentDashboardCharts
        weeklyData={WEEKLY_LEARNING_ACTIVITY}
        completionData={completionChartData}
      />

      {/* Continue Learning + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 xl:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#1F2937]">Continue Learning</h2>
              <p className="text-xs text-[#6B7280]">Pick up right where you paused</p>
            </div>
            <Link
              href="/student/my-learning"
              className="text-xs font-semibold text-[#6B8F71] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="space-y-3.5">
            {continueCourses.length > 0 ? (
              continueCourses.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col gap-4 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 sm:flex-row sm:items-center"
                >
                  <Image
                    src={c.thumbnail}
                    alt={c.title}
                    width={128}
                    height={76}
                    className="h-20 w-full shrink-0 rounded-[8px] border border-[#E5E7EB] object-cover sm:w-32"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <h3 className="truncate text-sm font-semibold text-[#1F2937]">
                        {c.title}
                      </h3>
                      <p className="text-xs text-[#6B7280]">{c.instructorName}</p>
                      {(c.enrolledAt || c.expiresAt) && (
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">
                          {c.enrolledAt ? `Enrolled ${formatShortDate(c.enrolledAt, c.enrolledAt)}` : ""}
                          {c.enrolledAt && c.expiresAt ? " · " : ""}
                          {c.expiresAt ? (
                            <span className={isDateExpired(c.expiresAt) ? "text-[#DC2626] font-medium" : ""}>
                              {isDateExpired(c.expiresAt) ? "Expired " : "Expires "}
                              {formatShortDate(c.expiresAt)}
                            </span>
                          ) : null}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E5E7EB]">
                        <div
                          className="h-full rounded-full bg-[#6B8F71]"
                          style={{ width: `${c.percent}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-[#374151]">
                        {c.percent}%
                      </span>
                    </div>
                  </div>
                  <Button asChild size="sm" className="shrink-0">
                    <Link href={`/student/learning/${c.courseId}`}>
                      <PlayCircle className="h-4 w-4" />
                      Continue
                    </Link>
                  </Button>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-[#6B7280]">
                No active courses in progress. Explore the catalog to start learning!
              </p>
            )}
          </div>
        </section>

        <section className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 xl:col-span-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#6B8F71]" />
            <h2 className="text-lg font-semibold text-[#1F2937]">Recent Activity</h2>
          </div>

          <div className="space-y-3">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-3"
              >
                <div className="mt-0.5 shrink-0 rounded-full border border-[#D5E1D7] bg-[#EEF3EE] p-1.5">
                  {act.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1F2937]">{act.title}</p>
                  <p className="text-[11px] text-[#6B7280]">{act.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recommended for You */}
      <section className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1F2937]">Recommended for You</h2>
            <p className="text-xs text-[#6B7280]">
              Expand your capabilities with these top-rated curriculum paths
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/courses">
              View All Courses
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedCourses.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      </section>

      <StudentLearningAnalyticsSection />
    </div>
  );
}
