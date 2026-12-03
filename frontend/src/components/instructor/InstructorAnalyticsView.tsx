"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  DollarSign,
  RefreshCw,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { InstructorOverviewCharts } from "@/components/instructor/InstructorCharts";
import { InstructorCourseAnalyticsSection } from "@/components/analytics/InstructorCourseAnalyticsSection";
import { Button } from "@/components/ui/button";
import {
  dashboardService,
  type InstructorAnalyticsData,
} from "@/lib/services/dashboard.service";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/currency";

type RangeKey = "7d" | "30d" | "6m" | "12m";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "6m", label: "Last 6 Months" },
  { key: "12m", label: "Last 12 Months" },
];

export function InstructorAnalyticsView() {
  const [range, setRange] = useState<RangeKey>("30d");
  const [analyticsData, setAnalyticsData] = useState<InstructorAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (selectedRange: RangeKey) => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await dashboardService.getInstructorAnalytics(selectedRange);
      setAnalyticsData(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load instructor analytics";
      console.error("Failed to load instructor analytics:", err);
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardService
      .getInstructorAnalytics(range)
      .then((data) => {
        if (!active) return;
        setAnalyticsData(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load instructor analytics";
        console.error("Failed to load instructor analytics:", err);
        setError(msg);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const stats = analyticsData?.stats;

  // Format values with proper N/A and zero states
  const periodRevenueFormatted = stats ? formatINR(stats.periodRevenue) : "₹0";
  const totalStudentsFormatted = stats ? stats.totalStudents.toLocaleString() : "0";
  const totalEnrollmentsFormatted = stats ? stats.totalEnrollments.toLocaleString() : "0";
  const completionRateFormatted =
    stats && stats.completionRate !== null && stats.completionRate !== undefined
      ? `${stats.completionRate}%`
      : "N/A";
  const avgRatingFormatted =
    stats && stats.avgRating !== null && stats.avgRating !== undefined
      ? String(stats.avgRating)
      : "N/A";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2937]">
            Instructor Analytics
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Track revenue, student growth, completion rates, and course performance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex flex-wrap gap-1.5 rounded-[10px] border border-[#E5E7EB] bg-white p-1">
            {RANGES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setRange(item.key)}
                className={cn(
                  "rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors",
                  range === item.key
                    ? "bg-[#6B8F71] text-white"
                    : "text-[#374151] hover:bg-[#F9FAF9]"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loadAnalytics(range)}
            disabled={isLoading}
            className="h-9 px-2.5 bg-white text-[#6B7280] hover:text-[#1F2937]"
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
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadAnalytics(range)}
            className="font-semibold underline hover:text-[#991B1B]"
          >
            Retry
          </button>
        </div>
      )}

      {/* 5 Real Metrics (Database-Derived) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Period Revenue"
          value={isLoading && !analyticsData ? "..." : periodRevenueFormatted}
          subtitle="Selected window"
          icon={<DollarSign className="h-5 w-5" />}
          href="/instructor/earnings"
        />
        <StatCard
          title="Total Students"
          value={isLoading && !analyticsData ? "..." : totalStudentsFormatted}
          subtitle="Unique learners"
          icon={<Users className="h-5 w-5" />}
          href="/instructor/students"
        />
        <StatCard
          title="Total Enrollments"
          value={isLoading && !analyticsData ? "..." : totalEnrollmentsFormatted}
          subtitle="Selected window"
          icon={<TrendingUp className="h-5 w-5" />}
          href="/instructor/students"
        />
        <StatCard
          title="Completion Rate"
          value={isLoading && !analyticsData ? "..." : completionRateFormatted}
          subtitle="Avg across courses"
          icon={<CheckCircle2 className="h-5 w-5" />}
          href="/instructor/courses"
        />
        <StatCard
          title="Average Rating"
          value={isLoading && !analyticsData ? "..." : avgRatingFormatted}
          subtitle="Learner satisfaction"
          icon={<Star className="h-5 w-5" />}
          href="/instructor/reviews"
        />
      </div>

      {/* Dynamic Graphs with real database series or proper empty states */}
      <InstructorOverviewCharts
        series={analyticsData?.series ?? []}
        coursePerformance={analyticsData?.coursePerformance ?? []}
        isLoading={isLoading}
      />

      <InstructorCourseAnalyticsSection />
    </div>
  );
}

