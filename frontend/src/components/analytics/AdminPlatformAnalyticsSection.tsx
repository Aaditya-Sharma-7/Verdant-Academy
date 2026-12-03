"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getAdminPlatformAnalytics,
  type AdminPlatformAnalyticsResponse,
  type AnalyticsRange,
} from "@/lib/services/analytics.service";

const RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "all", label: "All Time" },
];

export function AdminPlatformAnalyticsSection() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminPlatformAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAnalytics = useCallback(
    async (selectedRange: AnalyticsRange, selectedPage: number) => {
      try {
        const res = await getAdminPlatformAnalytics({
          range: selectedRange,
          page: selectedPage,
          limit: 8,
        });
        setData(res);
        setErrorMsg(null);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load platform analytics."
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    getAdminPlatformAnalytics({ range, page, limit: 8 })
      .then((res) => {
        if (!active) return;
        setData(res);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load platform analytics."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, page]);

  if (isLoading && !data) {
    return (
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <p className="text-sm text-[#6B7280]">Loading platform learning analytics...</p>
      </section>
    );
  }

  if (errorMsg && !data) {
    return (
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center">
        <AlertCircle className="mx-auto mb-2 h-7 w-7 text-amber-600" />
        <p className="text-sm text-[#4B5563]">{errorMsg}</p>
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => {
            setIsLoading(true);
            void loadAnalytics(range, page);
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </section>
    );
  }

  if (!data) return null;

  const { stats, topCourses, courseAnalytics, pagination, activityTrends } = data;
  const topChartData = topCourses.map((c) => ({
    name: c.title.length > 16 ? `${c.title.slice(0, 16)}…` : c.title,
    Enrollments: c.enrolledStudents,
    Completion: c.completionRate,
    QuizAvg: c.avgQuizScore,
  }));

  return (
    <section className="space-y-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            Platform Learning & Assessment Analytics
          </h2>
          <p className="text-xs text-[#6B7280]">
            Cross-course completion rates, quiz performance, assignment submissions, and
            top-performing courses.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RANGES.map((r) => (
            <Button
              key={r.key}
              size="sm"
              variant={range === r.key ? "default" : "outline"}
              onClick={() => {
                setIsLoading(true);
                setPage(1);
                setRange(r.key);
              }}
              className={
                range === r.key
                  ? "bg-[#6B8F71] text-white hover:bg-[#4B6B50]"
                  : ""
              }
            >
              {r.label}
            </Button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Published Courses</span>
            <BookOpen className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.publishedCourses}{" "}
            <span className="text-sm font-normal text-[#6B7280]">
              / {stats.totalCourses}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Active learners: {stats.activeStudents}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Avg Course Completion</span>
            <CheckCircle2 className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.averageCompletionRate}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Total Enrollments: {stats.totalEnrollments}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Platform Quiz Performance</span>
            <GraduationCap className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.overallQuizAveragePercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">Pass Rate: {stats.quizPassRate}%</p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Assignment Submissions</span>
            <ClipboardCheck className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.assignmentSubmissionRate}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Pending Evaluations: {stats.pendingEvaluations}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#1F2937]">
            Top-Performing Courses
          </h3>
          {topChartData.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#6B7280]">
              No courses available yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Enrollments" fill="#6B8F71" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Completion" name="Completion %" fill="#4B6B50" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="QuizAvg" name="Quiz Avg %" fill="#94B49A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#1F2937]">
            Platform Learning Activity Trend
          </h3>
          {activityTrends.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#6B7280]">
              No learning activity recorded in this window.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area
                    type="monotone"
                    dataKey="lessonCompletions"
                    name="Lessons"
                    stroke="#6B8F71"
                    fill="#EEF3EE"
                  />
                  <Area
                    type="monotone"
                    dataKey="assignmentSubmissions"
                    name="Assignments"
                    stroke="#D97706"
                    fill="#FEF3C7"
                  />
                  <Area
                    type="monotone"
                    dataKey="quizAttempts"
                    name="Quizzes"
                    stroke="#4B6B50"
                    fill="#DCE7DD"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Paginated Course Analytics Table */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-[#1F2937]">
          Course-Wise Enrollment & Assessment Breakdown
        </h3>
        <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-[#6B7280]">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Course</th>
                <th className="px-3 py-2.5 font-semibold">Instructor</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Enrolled</th>
                <th className="px-3 py-2.5 font-semibold">Completion</th>
                <th className="px-3 py-2.5 font-semibold">Quiz Avg</th>
                <th className="px-3 py-2.5 font-semibold">Submission Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {courseAnalytics.map((c) => (
                <tr key={c.courseId} className="hover:bg-[#F9FAF9]">
                  <td className="px-3 py-2.5 font-medium text-[#1F2937]">{c.title}</td>
                  <td className="px-3 py-2.5 text-[#6B7280]">{c.instructorName}</td>
                  <td className="px-3 py-2.5">
                    <Badge variant="outline" className="capitalize">
                      {c.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">{c.enrolledStudents}</td>
                  <td className="px-3 py-2.5">{c.completionRate}%</td>
                  <td className="px-3 py-2.5">{c.avgQuizScore}%</td>
                  <td className="px-3 py-2.5">{c.assignmentSubmissionRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-[#6B7280]">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
              courses)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => Math.max(1, p - 1));
                }}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setIsLoading(true);
                  setPage((p) => p + 1);
                }}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
