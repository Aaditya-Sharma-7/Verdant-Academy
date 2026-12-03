"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard } from "@/components/dashboard/ChartCard";
import {
  AdminEnrollmentPoint,
  AdminRevenuePoint,
  AdminSalesPoint,
  AdminUserGrowthPoint,
} from "@/types";

interface AdminChartsProps {
  revenueAnalytics?: AdminRevenuePoint[];
  userGrowth?: AdminUserGrowthPoint[];
  enrollmentsByCategory?: AdminEnrollmentPoint[];
  dailySales?: AdminSalesPoint[];
}

const DEFAULT_REVENUE: AdminRevenuePoint[] = [
  { month: "Jun", revenue: 0, payouts: 0 },
  { month: "Jul", revenue: 0, payouts: 0 },
  { month: "Aug", revenue: 0, payouts: 0 },
  { month: "Sep", revenue: 0, payouts: 0 },
  { month: "Oct", revenue: 0, payouts: 0 },
  { month: "Nov", revenue: 40, payouts: 0 },
];

const DEFAULT_USER_GROWTH: AdminUserGrowthPoint[] = [
  { month: "Jun", students: 0, instructors: 0 },
  { month: "Jul", students: 0, instructors: 0 },
  { month: "Aug", students: 0, instructors: 0 },
  { month: "Sep", students: 0, instructors: 0 },
  { month: "Oct", students: 0, instructors: 0 },
  { month: "Nov", students: 1, instructors: 2 },
];

const DEFAULT_ENROLLMENTS: AdminEnrollmentPoint[] = [
  { category: "Web Development", enrollments: 1 },
];

const DEFAULT_DAILY_SALES: AdminSalesPoint[] = [
  { day: "Wed", sales: 0 },
  { day: "Thu", sales: 0 },
  { day: "Fri", sales: 0 },
  { day: "Sat", sales: 0 },
  { day: "Sun", sales: 0 },
  { day: "Mon", sales: 0 },
  { day: "Tue", sales: 40 },
];

export function AdminCharts({
  revenueAnalytics = DEFAULT_REVENUE,
  userGrowth = DEFAULT_USER_GROWTH,
  enrollmentsByCategory = DEFAULT_ENROLLMENTS,
  dailySales = DEFAULT_DAILY_SALES,
}: AdminChartsProps) {
  const revData = revenueAnalytics?.length ? revenueAnalytics : DEFAULT_REVENUE;
  const growthData = userGrowth?.length ? userGrowth : DEFAULT_USER_GROWTH;
  const enrData = enrollmentsByCategory?.length ? enrollmentsByCategory : DEFAULT_ENROLLMENTS;
  const salesData = dailySales?.length ? dailySales : DEFAULT_DAILY_SALES;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Revenue Analytics */}
      <ChartCard
        title="Revenue & Payout Analytics"
        description="Gross platform revenue vs instructor disbursements"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={revData}
              margin={{ top: 10, right: 10, left: -5, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: "#6B7280", fontSize: 12 }}
                axisLine={{ stroke: "#E5E7EB" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#6B7280", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${v >= 1000 ? `${v / 1000}k` : v}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E5E7EB",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                formatter={(val) => [`₹${Number(val).toLocaleString("en-IN")}`, ""]}
              />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ paddingBottom: 10, fontSize: "12px" }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Gross Revenue"
                stroke="#6B8F71"
                strokeWidth={2}
                fill="#EEF3EE"
              />
              <Area
                type="monotone"
                dataKey="payouts"
                name="Disbursements"
                stroke="#374151"
                strokeWidth={2}
                fill="#F3F4F6"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 2. User Growth */}
      <ChartCard
        title="User Growth Trends"
        description="Active learners and approved instructors acquired"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={growthData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: "#6B7280", fontSize: 12 }}
                axisLine={{ stroke: "#E5E7EB" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#6B7280", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E5E7EB",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ paddingBottom: 10, fontSize: "12px" }}
              />
              <Line
                type="monotone"
                dataKey="students"
                name="Learners"
                stroke="#6B8F71"
                strokeWidth={2.5}
                dot={{ r: 4, fill: "#6B8F71" }}
              />
              <Line
                type="monotone"
                dataKey="instructors"
                name="Instructors"
                stroke="#374151"
                strokeWidth={2}
                dot={{ r: 3, fill: "#374151" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 3. Course Enrollments */}
      <ChartCard
        title="Course Enrollments by Domain"
        description="Total student registrations distributed by top subject area"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={enrData}
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="category"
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
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E5E7EB",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="enrollments"
                name="Enrolled Learners"
                fill="#6B8F71"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* 4. Sales Overview */}
      <ChartCard
        title="Weekly Sales Velocity"
        description="Daily transactional revenue across the past 7 days"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={salesData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: "#6B7280", fontSize: 12 }}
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
                formatter={(val) => [`₹${Number(val).toLocaleString("en-IN")}`, "Daily Sales"]}
              />
              <Area
                type="monotone"
                dataKey="sales"
                name="Sales Volume"
                stroke="#6B8F71"
                strokeWidth={2}
                fill="#D5E1D7"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}

