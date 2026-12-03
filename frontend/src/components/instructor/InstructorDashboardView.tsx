"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  BookOpen,
  DollarSign,
  PlusCircle,
  RefreshCw,
  Star,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { InstructorOverviewCharts } from "@/components/instructor/InstructorCharts";
import { RatingStars } from "@/components/common/RatingStars";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/AuthProvider";
import { formatINR } from "@/lib/currency";
import {
  dashboardService,
  type InstructorDashboardData,
} from "@/lib/services/dashboard.service";

export function InstructorDashboardView() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<InstructorDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await dashboardService.getInstructorDashboard("6m");
      setDashboardData(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not reach instructor dashboard API";
      console.error("Failed to load instructor dashboard:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .getInstructorDashboard("6m")
      .then((data) => {
        if (!active) return;
        setDashboardData(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Could not reach instructor dashboard API";
        console.error("Failed to load instructor dashboard:", err);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Real database-derived statistics
  const liveStats = dashboardData?.stats;
  const totalCourses = liveStats?.totalCourses ?? 0;
  const publishedCount = liveStats?.publishedCount ?? 0;
  const totalStudents = liveStats?.totalStudents ?? 0;
  const totalRevenue = liveStats?.totalEarnings ?? 0;
  const avgRating =
    liveStats && liveStats.avgRating !== null && liveStats.avgRating !== undefined
      ? String(liveStats.avgRating)
      : "N/A";

  const popularCourses = dashboardData?.popularCourses ?? [];
  const recentEnrollments = dashboardData?.recentEnrollments ?? [];
  const recentReviews = dashboardData?.recentReviews ?? [];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-[16px] border border-[#D5E1D7] bg-[#EEF3EE] p-6 sm:flex-row sm:items-center sm:p-7">
        <div className="space-y-1.5">
          <Badge className="bg-white">Instructor Studio</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
            Welcome back, {user?.name || "Instructor"}!
          </h1>
          <p className="text-sm text-[#374151]">
            Manage your curriculum, track student engagement, and monitor course revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild>
            <Link href="/instructor/courses/create">
              <PlusCircle className="h-4 w-4" />
              Create Course
            </Link>
          </Button>
          <Button asChild variant="outline" className="bg-white">
            <Link href="/instructor/courses">My Courses</Link>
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
            <span>{error}</span>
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

      {/* Summary Stats (Database-Derived) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Courses"
          value={isLoading && !dashboardData ? "..." : totalCourses}
          subtitle={`${publishedCount} published`}
          icon={<BookOpen className="h-5 w-5" />}
          href="/instructor/courses"
        />
        <StatCard
          title="Total Students"
          value={isLoading && !dashboardData ? "..." : totalStudents.toLocaleString()}
          subtitle="Across all published courses"
          trend={liveStats?.studentsTrend || undefined}
          icon={<Users className="h-5 w-5" />}
          href="/instructor/students"
        />
        <StatCard
          title="Total Revenue"
          value={isLoading && !dashboardData ? "..." : formatINR(totalRevenue)}
          subtitle="Lifetime course earnings"
          trend={liveStats?.revenueTrend || undefined}
          icon={<DollarSign className="h-5 w-5" />}
          href="/instructor/earnings"
        />
        <StatCard
          title="Average Rating"
          value={isLoading && !dashboardData ? "..." : avgRating}
          subtitle="Based on student feedback"
          icon={<Star className="h-5 w-5" />}
          href="/instructor/reviews"
        />
      </section>

      {/* Charts */}
      <InstructorOverviewCharts
        series={dashboardData?.series ?? []}
        coursePerformance={dashboardData?.coursePerformance ?? []}
        isLoading={isLoading}
      />

      {/* Popular Courses + Recent Enrollments */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 xl:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#1F2937]">Popular Courses</h2>
            <Link
              href="/instructor/courses"
              className="text-xs font-semibold text-[#6B8F71] hover:underline"
            >
              Manage all
            </Link>
          </div>

          <div className="space-y-3">
            {popularCourses.length > 0 ? (
              popularCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col gap-3 rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Image
                      src={course.thumbnail || "/courses/modern-nextjs-fullstack-architecture.svg"}
                      alt={course.title}
                      width={72}
                      height={44}
                      className="h-12 w-18 shrink-0 rounded-[6px] border border-[#E5E7EB] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1F2937]">
                        {course.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                        <span>{(course.studentsCount || 0).toLocaleString()} students</span>
                        <span>·</span>
                        <RatingStars rating={course.rating || 0} size="sm" />
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#1F2937]">
                      {formatINR(course.revenue || 0)}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">Revenue</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-[#6B7280]">No published courses yet.</p>
            )}
          </div>
        </section>

        <section className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6 xl:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#1F2937]">Recent Enrollments</h2>
            <Link
              href="/instructor/students"
              className="text-xs font-semibold text-[#6B8F71] hover:underline"
            >
              All students
            </Link>
          </div>

          <div className="overflow-x-auto">
            {recentEnrollments.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E7EB] text-[#6B7280]">
                  <tr>
                    <th className="pb-2.5 font-semibold">Student</th>
                    <th className="pb-2.5 font-semibold">Course</th>
                    <th className="pb-2.5 font-semibold">Date</th>
                    <th className="pb-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {recentEnrollments.map((stu) => (
                    <tr key={stu._id}>
                      <td className="py-3 font-medium text-[#1F2937]">{stu.student?.name || "Student"}</td>
                      <td className="max-w-[170px] truncate py-3 text-[#6B7280]">
                        {stu.course?.title || "Course"}
                      </td>
                      <td className="py-3 text-[#6B7280]">
                        {new Date(stu.enrolledAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <Badge variant={stu.status === "completed" ? "success" : "default"}>
                          {stu.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="py-6 text-center text-xs text-[#6B7280]">No student enrollments yet.</p>
            )}
          </div>
        </section>
      </div>

      {/* Recent Reviews */}
      <section className="space-y-4 rounded-[12px] border border-[#E5E7EB] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#1F2937]">Recent Student Reviews</h2>
          <Link
            href="/instructor/reviews"
            className="text-xs font-semibold text-[#6B8F71] hover:underline"
          >
            Reply to reviews
          </Link>
        </div>

        {recentReviews.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {recentReviews.slice(0, 3).map((rev) => (
              <article
                key={rev._id}
                className="rounded-[10px] border border-[#E5E7EB] bg-[#F9FAF9] p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#1F2937]">
                    {rev.student?.name || "Verified Student"}
                  </span>
                  <RatingStars rating={rev.rating} showValue={false} size="sm" />
                </div>
                <p className="line-clamp-3 text-xs leading-relaxed text-[#374151]">
                  {rev.comment}
                </p>
                <div className="flex items-center justify-between text-[10px] text-[#9CA3AF]">
                  {rev.course?.title && (
                    <span className="truncate max-w-[150px] font-medium text-[#6B8F71]">
                      {rev.course.title}
                    </span>
                  )}
                  <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-xs text-[#6B7280]">No student reviews yet.</p>
        )}
      </section>
    </div>
  );
}
