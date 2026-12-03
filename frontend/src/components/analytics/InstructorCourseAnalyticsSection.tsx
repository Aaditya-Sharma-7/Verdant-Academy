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
  Eye,
  GraduationCap,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getInstructorCourseAnalytics,
  getInstructorCourseStudents,
  getInstructorStudentPerformance,
  type AnalyticsRange,
  type CourseStudentListResponse,
  type InstructorCourseAnalyticsResponse,
  type StudentCoursePerformanceDetail,
} from "@/lib/services/analytics.service";

const RANGES: Array<{ key: AnalyticsRange; label: string }> = [
  { key: "7d", label: "Last 7 Days" },
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 90 Days" },
  { key: "all", label: "All Time" },
];

export function InstructorCourseAnalyticsSection() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const [data, setData] = useState<InstructorCourseAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Course Student List modal
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [studentList, setStudentList] =
    useState<CourseStudentListResponse | null>(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentPage, setStudentPage] = useState(1);
  const [studentSearch, setStudentSearch] = useState("");

  // Individual Student Performance modal
  const [studentDetail, setStudentDetail] =
    useState<StudentCoursePerformanceDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadAnalytics = useCallback(async (selectedRange: AnalyticsRange) => {
    try {
      const res = await getInstructorCourseAnalytics(selectedRange);
      setData(res);
      setErrorMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load course analytics."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getInstructorCourseAnalytics(range)
      .then((res) => {
        if (!active) return;
        setData(res);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Failed to load course analytics."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range]);

  const openCourseStudents = async (
    courseId: string,
    page = 1,
    search = ""
  ) => {
    setSelectedCourseId(courseId);
    setStudentPage(page);
    setLoadingStudents(true);
    try {
      const res = await getInstructorCourseStudents(courseId, {
        page,
        limit: 8,
        search,
      });
      setStudentList(res);
    } catch {
      setStudentList(null);
    } finally {
      setLoadingStudents(false);
    }
  };

  const openStudentPerformance = async (courseId: string, studentId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await getInstructorStudentPerformance(courseId, studentId);
      setStudentDetail(detail);
    } finally {
      setLoadingDetail(false);
    }
  };

  if (isLoading && !data) {
    return (
      <section className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <p className="text-sm text-[#6B7280]">Loading course performance analytics...</p>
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

  const { stats, courseComparisons, activityTrends, recentActivity } = data;
  const chartCourses = courseComparisons.slice(0, 6).map((c) => ({
    name: c.title.length > 16 ? `${c.title.slice(0, 16)}…` : c.title,
    Completion: c.completionRate,
    QuizAvg: c.avgQuizScore,
    SubmissionRate: c.assignmentSubmissionRate,
  }));

  return (
    <section className="space-y-6 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#1F2937]">
            Course Performance & Student Analytics
          </h2>
          <p className="text-xs text-[#6B7280]">
            Lesson progress, quiz pass rates, assignment submissions, and individual
            student performance across your courses.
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
            <span>Active / Enrolled Students</span>
            <Users className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.activeStudents}{" "}
            <span className="text-sm font-normal text-[#6B7280]">
              / {stats.totalEnrolledStudents}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            {stats.completedLessonsTotal} lessons completed
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Course Completion</span>
            <CheckCircle2 className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.averageCompletionPercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">Average across active courses</p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Quiz Avg & Pass Rate</span>
            <GraduationCap className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.averageQuizScorePercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Pass Rate: {stats.quizPassRate}%
          </p>
        </div>

        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Assignments</span>
            <ClipboardCheck className="h-4 w-4 text-[#6B8F71]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#1F2937]">
            {stats.averageAssignmentScorePercent}%
          </p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Submission Rate: {stats.assignmentSubmissionRate}% • Pending:{" "}
            {stats.pendingEvaluations}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#1F2937]">
            Course-Wise Performance Comparison
          </h3>
          {chartCourses.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#6B7280]">
              No courses found to compare.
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
                  <Bar dataKey="Completion" name="Completion %" fill="#6B8F71" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="QuizAvg" name="Quiz Avg %" fill="#4B6B50" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="SubmissionRate"
                    name="Submission %"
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
            Student Engagement Trend
          </h3>
          {activityTrends.length === 0 ? (
            <p className="py-16 text-center text-xs text-[#6B7280]">
              No engagement events recorded in this period.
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

      {/* Course Comparison Table + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h3 className="text-sm font-semibold text-[#1F2937]">
            Course Breakdown & Student Performance
          </h3>
          {courseComparisons.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-xs text-[#6B7280]">
              No courses available.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-[#6B7280]">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold">Course</th>
                    <th className="px-3 py-2.5 font-semibold">Enrolled</th>
                    <th className="px-3 py-2.5 font-semibold">Completion</th>
                    <th className="px-3 py-2.5 font-semibold">Quiz Avg</th>
                    <th className="px-3 py-2.5 font-semibold">Pending Eval</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {courseComparisons.map((c) => (
                    <tr key={c.courseId} className="hover:bg-[#F9FAF9]">
                      <td className="px-3 py-2.5 font-medium text-[#1F2937]">
                        {c.title}
                      </td>
                      <td className="px-3 py-2.5">{c.enrolledStudents}</td>
                      <td className="px-3 py-2.5">{c.completionRate}%</td>
                      <td className="px-3 py-2.5">{c.avgQuizScore}%</td>
                      <td className="px-3 py-2.5">{c.pendingEvaluations}</td>
                      <td className="px-3 py-2.5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void openCourseStudents(c.courseId, 1, "")}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Students
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1F2937]">
            Recent Student Activity
          </h3>
          {recentActivity.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E5E7EB] p-6 text-center text-xs text-[#6B7280]">
              No recent student submissions or quiz attempts.
            </p>
          ) : (
            <div className="space-y-2">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3 text-xs"
                >
                  <p className="font-semibold text-[#1F2937]">
                    {act.studentName} —{" "}
                    <span className="font-normal text-[#4B5563]">{act.label}</span>
                  </p>
                  <p className="mt-0.5 text-[#6B7280]">{act.courseTitle}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Course Students Modal */}
      <Dialog
        open={Boolean(selectedCourseId)}
        onOpenChange={(open) => !open && setSelectedCourseId(null)}
      >
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Enrolled Students: {studentList?.course.title || "Course"}
            </DialogTitle>
            <DialogDescription>
              Inspect individual student lesson progress, assignments, and quiz scores.
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <Input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student by name or email..."
                className="pl-9"
              />
            </div>
            <Button
              variant="outline"
              onClick={() =>
                selectedCourseId &&
                void openCourseStudents(selectedCourseId, 1, studentSearch)
              }
            >
              Search
            </Button>
          </div>

          {loadingStudents ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              Loading students...
            </p>
          ) : !studentList || studentList.students.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#6B7280]">
              No enrolled students found.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E7EB] bg-[#F9FAF9] text-[#6B7280]">
                    <tr>
                      <th className="px-3 py-2.5">Student</th>
                      <th className="px-3 py-2.5">Progress</th>
                      <th className="px-3 py-2.5">Lessons</th>
                      <th className="px-3 py-2.5">Assign Avg</th>
                      <th className="px-3 py-2.5">Quiz Avg</th>
                      <th className="px-3 py-2.5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {studentList.students.map((st) => (
                      <tr key={st.studentId}>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-[#1F2937]">{st.name}</p>
                          <p className="text-[#6B7280]">{st.email}</p>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[#4B6B50]">
                          {st.progressPercent}%
                        </td>
                        <td className="px-3 py-2.5">
                          {st.completedLessonsCount}/{st.totalLessonsCount}
                        </td>
                        <td className="px-3 py-2.5">
                          {st.assignmentAvgPercent !== null
                            ? `${st.assignmentAvgPercent}%`
                            : "—"}
                        </td>
                        <td className="px-3 py-2.5">
                          {st.quizAvgPercent !== null ? `${st.quizAvgPercent}%` : "—"}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={loadingDetail}
                            onClick={() =>
                              selectedCourseId &&
                              void openStudentPerformance(
                                selectedCourseId,
                                st.studentId
                              )
                            }
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            Performance
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {studentList.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs">
                  <span className="text-[#6B7280]">
                    Page {studentList.pagination.page} of{" "}
                    {studentList.pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={studentPage <= 1}
                      onClick={() =>
                        selectedCourseId &&
                        void openCourseStudents(
                          selectedCourseId,
                          studentPage - 1,
                          studentSearch
                        )
                      }
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={studentPage >= studentList.pagination.totalPages}
                      onClick={() =>
                        selectedCourseId &&
                        void openCourseStudents(
                          selectedCourseId,
                          studentPage + 1,
                          studentSearch
                        )
                      }
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Individual Student Performance Detail Modal */}
      <Dialog
        open={Boolean(studentDetail)}
        onOpenChange={(open) => !open && setStudentDetail(null)}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Student Performance: {studentDetail?.student.name || ""}
            </DialogTitle>
            <DialogDescription>
              {studentDetail?.course.title || ""} • Progress:{" "}
              {studentDetail?.progress.percent || 0}%
            </DialogDescription>
          </DialogHeader>

          {studentDetail && (
            <div className="space-y-4 text-xs">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
                  <p className="text-[#6B7280]">Lessons Completed</p>
                  <p className="mt-1 text-lg font-bold text-[#1F2937]">
                    {studentDetail.progress.completedLessonsCount} /{" "}
                    {studentDetail.course.totalLessons}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
                  <p className="text-[#6B7280]">Assignment Average</p>
                  <p className="mt-1 text-lg font-bold text-[#4B6B50]">
                    {studentDetail.assignments.avgMarksPercent}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAF9] p-3">
                  <p className="text-[#6B7280]">Quiz Average</p>
                  <p className="mt-1 text-lg font-bold text-[#4B6B50]">
                    {studentDetail.quizzes.avgScorePercent}%
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-[#1F2937]">Assignments</h4>
                {studentDetail.assignments.items.length === 0 ? (
                  <p className="text-[#6B7280]">No published assignments.</p>
                ) : (
                  studentDetail.assignments.items.map((a) => (
                    <div
                      key={a.assignmentId}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1F2937]">{a.title}</span>
                        <Badge variant="outline" className="capitalize">
                          {a.status.replace("_", " ")}
                          {a.marksAwarded !== null
                            ? ` • ${a.marksAwarded}/${a.maxMarks}`
                            : ""}
                        </Badge>
                      </div>
                      {a.feedback && (
                        <p className="mt-1 text-[#4B5563]">Feedback: {a.feedback}</p>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-[#1F2937]">Quiz Performance</h4>
                {studentDetail.quizzes.items.length === 0 ? (
                  <p className="text-[#6B7280]">No published quizzes.</p>
                ) : (
                  studentDetail.quizzes.items.map((q) => (
                    <div
                      key={q.quizId}
                      className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F9FAF9] p-3"
                    >
                      <div>
                        <p className="font-semibold text-[#1F2937]">{q.title}</p>
                        <p className="text-[#6B7280]">Attempts: {q.attemptsCount}</p>
                      </div>
                      {q.bestPercentage !== null ? (
                        <Badge
                          className={
                            q.isPassed
                              ? "bg-[#EEF3EE] text-[#4B6B50]"
                              : "bg-red-50 text-red-700"
                          }
                        >
                          Best: {q.bestScore}/{q.totalMarks} ({q.bestPercentage}%)
                        </Badge>
                      ) : (
                        <Badge variant="outline">Not Attempted</Badge>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
