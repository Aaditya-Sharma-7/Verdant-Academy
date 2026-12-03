"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
  Award,
  BookCheck,
  ClipboardCheck,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getStudentLearningAnalytics,
  type AnalyticsRange,
  type StudentLearningAnalyticsResponse,
} from "@/lib/services/analytics.service";

const RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "all", label: "All Time" },
];

export function StudentLearningAnalyticsSection() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [data, setData] = useState<StudentLearningAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (selectedRange: AnalyticsRange) => {
    try {
      const res = await getStudentLearningAnalytics(selectedRange);
      setData(res);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load learning analytics."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getStudentLearningAnalytics(range)
      .then((res) => {
        if (!active) return;
        setData(res);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load learning analytics."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const handleRangeChange = (next: AnalyticsRange) => {
    setIsLoading(true);
    setRange(next);
  };

  if (isLoading && !data) {
    return (
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <p className="text-sm text-[#6B7280]">Loading learning analytics...</p>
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
            void loadAnalytics(range);
          }}
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </section>
    );
  }

  if (!data) return null;

  const { stats, courseProgress, activityTrends, recentActivity } = data;
  const chartCourses = courseProgress.slice(0, 6).map((c) => ({
    name: c.title.length > 18 ? `${c.title.slice(0, 18)}…` : c.title,
    Progress: c.progressPercent,
    QuizAvg: c.avgQuizPercent,
    AssignmentAvg: c.avgAssignmentPercent,
  }));

  return (
    <section className="space-y-5 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            Learning Analytics & Performance
          </h2>
          <p className="text-xs text-[#6B7280]">
            Track your lesson completion, assignment scores, and quiz performance across
            enrolled courses.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RANGES.map((r) => (
            <Button
              key={r.key}
              size="sm"
              variant={range === r.key ? "default" : "outline"}
              onClick={() => handleRangeChange(r.key)}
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

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Overall Progress</span>
            <TrendingUp className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.overallProgressPercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {stats.completedCoursesCount}/{stats.enrolledCoursesCount} courses completed
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Completed Lessons</span>
            <BookCheck className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.totalCompletedLessons}
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">Across all enrolled courses</p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Assignment Performance</span>
            <ClipboardCheck className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.averageAssignmentPercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {stats.assignmentsSubmitted}/{stats.totalPublishedAssignments} submitted
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Quiz Performance</span>
            <Award className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.averageQuizPercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {stats.quizzesPassed}/{stats.quizzesAttempted} attempts passed
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#1F2937]">
            Course Progress & Assessment Scores
          </h3>
          {chartCourses.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#6B7280]">
              Enroll in a course to see progress and score charts.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartCourses}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Progress" fill="#6B8F71" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="QuizAvg" name="Quiz Avg %" fill="#4B6B50" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="AssignmentAvg"
                    name="Assignment Avg %"
                    fill="#94B49A"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#1F2937]">
            Learning Activity Trend
          </h3>
          {activityTrends.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#6B7280]">
              No learning activity recorded in this time range yet.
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
                    dataKey="quizAttempts"
                    name="Quizzes"
                    stroke="#4B6B50"
                    fill="#DCE7DD"
                  />
                  <Area
                    type="monotone"
                    dataKey="assignmentSubmissions"
                    name="Assignments"
                    stroke="#D97706"
                    fill="#FEF3C7"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Course Breakdown & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h3 className="text-sm font-semibold text-[#1F2937]">
            Course Completion Status
          </h3>
          {courseProgress.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-xs text-[#6B7280]">
              No active enrollments yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {courseProgress.map((cp) => (
                <div
                  key={cp.courseId}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/student/classroom/${cp.courseId}`}
                        className="truncate text-sm font-semibold text-[#1F2937] hover:text-[#4B6B50]"
                      >
                        {cp.title}
                      </Link>
                      <Badge
                        className={
                          cp.isCompleted
                            ? "bg-[#EEF3EE] text-[#4B6B50]"
                            : "bg-white text-[#6B7280]"
                        }
                      >
                        {cp.isCompleted ? "Completed" : "In Progress"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-[#6B7280]">
                      Lessons: {cp.completedLessons}/{cp.totalLessons} • Assignment Avg:{" "}
                      {cp.avgAssignmentPercent}% • Quiz Avg: {cp.avgQuizPercent}%
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#4B6B50]">
                    {cp.progressPercent}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1F2937]">
            Recent Learning Activity
          </h3>
          {recentActivity.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-xs text-[#6B7280]">
              No recent submissions or quiz attempts.
            </p>
          ) : (
            <div className="space-y-2">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs"
                >
                  <p className="font-medium text-[#1F2937]">{act.label}</p>
                  <p className="mt-0.5 text-[#6B7280]">
                    {new Date(act.timestamp).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
