"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  DollarSign,
  FileCheck,
  GraduationCap,
  RefreshCw,
  ShoppingBag,
  UserCheck,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminCharts } from "@/components/admin/AdminCharts";
import { AdminPlatformAnalyticsSection } from "@/components/analytics/AdminPlatformAnalyticsSection";
import { useAdmin } from "@/providers/AdminProvider";
import {
  dashboardService,
  type AdminDashboardData,
} from "@/lib/services/dashboard.service";

export function AdminDashboardView() {
  const { stats: fallbackStats, orders: fallbackOrders, courses: fallbackCourses } = useAdmin();

  const [dashboardData, setDashboardData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await dashboardService.getAdminDashboard();
      setDashboardData(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not reach dashboard API";
      console.warn("Falling back to local admin snapshot:", msg);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .getAdminDashboard()
      .then((data) => {
        if (!active) return;
        setDashboardData(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Could not reach dashboard API";
        console.warn("Falling back to local admin snapshot:", msg);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Derived metrics from live backend data, fallback to provider state
  const totalRevenue = dashboardData?.stats.totalRevenue ?? fallbackStats.totalRevenue;
  const totalStudents = dashboardData?.stats.totalStudents ?? fallbackStats.totalStudents;
  const totalInstructors = dashboardData?.stats.totalInstructors ?? fallbackStats.totalInstructors;
  const totalCourses = dashboardData?.stats.totalCourses ?? fallbackStats.totalCourses;
  const totalOrders = dashboardData?.stats.totalOrders ?? fallbackStats.totalOrders;
  const pendingApprovalsCount =
    dashboardData?.stats.pendingCourseApprovals ?? fallbackStats.pendingCourseApprovals;

  // Recent orders list
  const recentOrders = dashboardData?.recentOrders?.length
    ? dashboardData.recentOrders
    : fallbackOrders.slice(0, 5);

  // Pending courses list
  const pendingApprovals = dashboardData?.pendingApprovalsList?.length
    ? dashboardData.pendingApprovalsList.map((c) => ({
        id: c._id,
        title: c.title,
        instructorName: c.instructor?.name || "Instructor",
      }))
    : fallbackCourses
        .filter((c) => c.status === "Pending")
        .slice(0, 3)
        .map((c) => ({ id: c.id, title: c.title, instructorName: c.instructorName }));

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[16px] border border-[#D5E1D7] dark:border-[#2E4436] bg-linear-to-r from-[#EEF3EE] via-white to-[#F9FAF9] dark:from-[#1A281F] dark:via-[#1A1E24] dark:to-[#16191F] p-6 sm:flex-row sm:items-center">
        <div>
          <Badge className="mb-2">Platform Administration</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6] sm:text-3xl">
            Welcome to Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
            System operational summary, user moderation, order oversight, and platform metrics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild size="sm">
            <Link href="/admin/course-approvals">
              <CheckCircle2 className="h-4 w-4" />
              Review Approvals ({pendingApprovalsCount})
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/instructor-applications">
              <FileCheck className="h-4 w-4" />
              Applications ({fallbackStats.pendingApplications})
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadDashboard}
            disabled={isLoading}
            className="h-8 px-2 text-[#6B7280] hover:text-[#1F2937]"
            title="Refresh metrics"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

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

      {/* 6 Statistics Cards (Database-Derived) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Total Revenue"
          value={`₹${totalRevenue.toLocaleString("en-IN")}`}
          subtitle="Cumulative platform GMV"
          trend="+18.4%"
          icon={<DollarSign className="h-5 w-5" />}
          href="/admin/payments"
        />
        <StatCard
          title="Total Students"
          value={totalStudents.toLocaleString()}
          subtitle="Active registered learners"
          trend="+12.6%"
          icon={<GraduationCap className="h-5 w-5" />}
          href="/admin/students"
        />
        <StatCard
          title="Total Instructors"
          value={totalInstructors.toLocaleString()}
          subtitle="Vetted domain experts"
          trend="+8.1%"
          icon={<UserCheck className="h-5 w-5" />}
          href="/admin/instructors"
        />
        <StatCard
          title="Total Courses"
          value={totalCourses.toLocaleString()}
          subtitle="Published masterclasses"
          trend="+4 new"
          icon={<BookOpen className="h-5 w-5" />}
          href="/admin/courses"
        />
        <StatCard
          title="Total Orders"
          value={totalOrders.toLocaleString()}
          subtitle="Completed transactions"
          trend="+14.2%"
          icon={<ShoppingBag className="h-5 w-5" />}
          href="/admin/orders"
        />
        <StatCard
          title="Pending Applications"
          value={fallbackStats.pendingApplications}
          subtitle="Awaiting instructor review"
          trend={fallbackStats.pendingApplications > 0 ? "Action required" : "All cleared"}
          icon={<FileCheck className="h-5 w-5" />}
          href="/admin/instructor-applications"
        />
      </div>

      {/* Analytics Charts */}
      <AdminCharts
        revenueAnalytics={dashboardData?.revenueAnalytics}
        userGrowth={dashboardData?.userGrowth}
        enrollmentsByCategory={dashboardData?.enrollmentsByCategory}
        dailySales={dashboardData?.dailySales}
      />

      {/* Split Section: Recent Orders & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Recent Orders */}
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#1F2937]">Recent Orders</h2>
              <p className="text-xs text-[#6B7280]">Latest student transactions across the platform</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/orders">
                View All Orders
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E7EB] text-xs font-semibold uppercase text-[#6B7280]">
                <tr>
                  <th className="pb-3 pr-4">Order ID</th>
                  <th className="pb-3 pr-4">Student</th>
                  <th className="pb-3 pr-4">Course(s)</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-[#6B7280]">
                      No orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((ord: {
                    id?: string;
                    _id?: string;
                    orderNumber?: string;
                    studentName?: string;
                    studentEmail?: string;
                    student?: { name?: string; email?: string };
                    items?: Array<{ title?: string }>;
                    paymentStatus?: string;
                    totalAmount?: number;
                  }) => {
                    const studentName = ord.studentName || ord.student?.name || "Student";
                    const studentEmail = ord.studentEmail || ord.student?.email || "";
                    const courseTitles = Array.isArray(ord.items)
                      ? ord.items.map((i) => i.title).join(", ")
                      : "Course";
                    const orderId = ord.orderNumber || ord._id;
                    const isPaid =
                      ord.paymentStatus === "Completed" || ord.paymentStatus === "paid";

                    return (
                      <tr key={ord.id || ord._id} className="transition-colors hover:bg-[#F9FAF9]">
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#1F2937]">
                          {orderId}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#1F2937]">{studentName}</p>
                          <p className="text-xs text-[#6B7280]">{studentEmail}</p>
                        </td>
                        <td className="max-w-[220px] truncate py-3 pr-4 text-xs text-[#374151]">
                          {courseTitles}
                        </td>
                        <td className="py-3 pr-4 font-semibold text-[#1F2937]">
                          ₹{ord.totalAmount}
                        </td>
                        <td className="py-3 text-right">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isPaid
                                ? "bg-[#EEF3EE] text-[#16A34A]"
                                : ord.paymentStatus === "Refunded" || ord.paymentStatus === "refunded"
                                ? "bg-[#FEF2F2] text-[#DC2626]"
                                : "bg-[#FEFCE8] text-[#CA8A04]"
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activities & Pending Approvals */}
        <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-[#1F2937]">Recent Activities</h2>
          <p className="text-xs text-[#6B7280]">Real-time platform action timeline</p>

          <div className="mt-5 space-y-4">
            {dashboardData?.recentActivity && dashboardData.recentActivity.length > 0 ? (
              dashboardData.recentActivity.slice(0, 4).map((act) => (
                <div key={act._id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold text-[#1F2937]">{act.action}</p>
                    <p className="text-[#6B7280]">
                      {act.actor?.name ? `By ${act.actor.name}` : act.details || "System event"}
                    </p>
                    <span className="text-[10px] text-[#9CA3AF]">
                      {new Date(act.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-4 text-center text-xs text-[#6B7280]">
                No recent activity logged.
              </p>
            )}
          </div>

          <div className="mt-6 border-t border-[#E5E7EB] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
              Pending Approval Queue
            </h3>
            <div className="mt-3 space-y-2">
              {pendingApprovals.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#E5E7EB] bg-[#F9FAF9] p-2.5 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-semibold text-[#1F2937]">{c.title}</p>
                    <p className="text-[11px] text-[#6B7280]">{c.instructorName}</p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="h-7 shrink-0 text-xs">
                    <Link href="/admin/course-approvals">Review</Link>
                  </Button>
                </div>
              ))}
              {pendingApprovals.length === 0 && (
                <p className="text-xs text-[#6B7280]">No courses pending approval.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <AdminPlatformAnalyticsSection />
    </div>
  );
}
