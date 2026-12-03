"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, DollarSign, Users } from "lucide-react";
import { ChartCard } from "@/components/dashboard/ChartCard";

interface TimeSeriesPoint {
  label: string;
  revenue: number;
  enrollments: number;
}

interface CoursePerformancePoint {
  name: string;
  students: number;
}

export function InstructorOverviewCharts({
  series = [],
  coursePerformance = [],
  isLoading = false,
}: {
  series?: TimeSeriesPoint[];
  coursePerformance?: CoursePerformancePoint[];
  isLoading?: boolean;
}) {
  const hasRevenue = Array.isArray(series) && series.some((p) => (p.revenue || 0) > 0);
  const hasEnrollments = Array.isArray(series) && series.some((p) => (p.enrollments || 0) > 0);
  const hasCoursePerformance =
    Array.isArray(coursePerformance) && coursePerformance.some((c) => (c.students || 0) > 0);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* 1. Revenue Overview Chart */}
      <ChartCard
        title="Revenue Overview"
        description="Monthly course revenue trend"
      >
        <div className="h-60 w-full">
          {isLoading ? (
            <div className="h-full w-full animate-pulse rounded-[8px] bg-[#F3F4F6]" />
          ) : !hasRevenue ? (
            <div className="flex h-full flex-col items-center justify-center rounded-[8px] border border-dashed border-[#E5E7EB] bg-[#F9FAF9] p-4 text-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                <DollarSign className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-[#1F2937]">No revenue data yet</p>
              <p className="mt-1 max-w-[220px] text-[11px] text-[#6B7280]">
                Publish your first course to start tracking performance.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series}
                margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#6B7280", fontSize: 11 }}
                  axisLine={{ stroke: "#E5E7EB" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#6B7280", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E5E7EB",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue ($)"
                  stroke="#6B8F71"
                  strokeWidth={2}
                  fill="#EEF3EE"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>

      {/* 2. Student Enrollment Chart */}
      <ChartCard
        title="Student Enrollment"
        description="New student signups per period"
      >
        <div className="h-60 w-full">
          {isLoading ? (
            <div className="h-full w-full animate-pulse rounded-[8px] bg-[#F3F4F6]" />
          ) : !hasEnrollments ? (
            <div className="flex h-full flex-col items-center justify-center rounded-[8px] border border-dashed border-[#E5E7EB] bg-[#F9FAF9] p-4 text-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                <Users className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-[#1F2937]">No student enrollments yet</p>
              <p className="mt-1 max-w-[220px] text-[11px] text-[#6B7280]">
                Publish your first course to start tracking performance.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={series}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#6B7280", fontSize: 11 }}
                  axisLine={{ stroke: "#E5E7EB" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#6B7280", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#F9FAF9" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E5E7EB",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="enrollments"
                  name="Enrollments"
                  fill="#374151"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>

      {/* 3. Course Performance Chart */}
      <ChartCard
        title="Course Performance"
        description="Total enrolled students by course"
      >
        <div className="h-60 w-full">
          {isLoading ? (
            <div className="h-full w-full animate-pulse rounded-[8px] bg-[#F3F4F6]" />
          ) : !hasCoursePerformance ? (
            <div className="flex h-full flex-col items-center justify-center rounded-[8px] border border-dashed border-[#E5E7EB] bg-[#F9FAF9] p-4 text-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full border border-[#D5E1D7] bg-[#EEF3EE] text-[#6B8F71]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-[#1F2937]">No course performance data yet</p>
              <p className="mt-1 max-w-[220px] text-[11px] text-[#6B7280]">
                Publish your first course to start tracking performance.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={coursePerformance}
                layout="vertical"
                margin={{ top: 8, right: 12, left: 6, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: "#6B7280", fontSize: 11 }}
                  axisLine={{ stroke: "#E5E7EB" }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={105}
                  tick={{ fill: "#374151", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "#F9FAF9" }}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E5E7EB",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="students"
                  name="Students"
                  fill="#6B8F71"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </ChartCard>
    </div>
  );
}

