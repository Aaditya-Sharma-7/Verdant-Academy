export type AnalyticsRange = "7d" | "30d" | "90d" | "all";

export interface ActivityTrendPoint {
  date: string;
  lessonCompletions: number;
  assignmentSubmissions: number;
  quizAttempts: number;
}

export interface InstructorCourseComparison {
  courseId: string;
  title: string;
  slug: string;
  status: string;
  enrolledStudents: number;
  activeStudents: number;
  completionRate: number;
  completedLessons: number;
  totalLessons: number;
  avgQuizScore: number;
  quizPassRate: number;
  assignmentSubmissionRate: number;
  pendingEvaluations: number;
  avgAssignmentMarks: number;
}

export interface InstructorCourseAnalyticsResponse {
  range: string;
  stats: {
    totalCourses: number;
    totalEnrolledStudents: number;
    activeStudents: number;
    averageCompletionPercent: number;
    completedLessonsTotal: number;
    averageQuizScorePercent: number;
    quizPassRate: number;
    assignmentSubmissionRate: number;
    pendingEvaluations: number;
    averageAssignmentScorePercent: number;
  };
  courseComparisons: InstructorCourseComparison[];
  activityTrends: ActivityTrendPoint[];
  recentActivity: Array<{
    id: string;
    type: string;
    studentName: string;
    courseTitle: string;
    label: string;
    timestamp: string;
  }>;
}

export interface CourseStudentPerformanceRow {
  studentId: string;
  name: string;
  email: string;
  avatar: string;
  enrolledAt: string;
  progressPercent: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  assignmentsSubmittedCount: number;
  assignmentAvgPercent: number | null;
  quizAttemptsCount: number;
  quizAvgPercent: number | null;
  lastActivityAt: string;
}

export interface CourseStudentListResponse {
  course: { id: string; title: string };
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  students: CourseStudentPerformanceRow[];
}

export interface StudentCoursePerformanceDetail {
  student: {
    id: string;
    name: string;
    avatar: string;
    enrolledAt: string;
  };
  course: {
    id: string;
    title: string;
    totalLessons: number;
  };
  progress: {
    percent: number;
    isCompleted: boolean;
    completedLessonsCount: number;
    remainingLessonsCount: number;
    completedLessonsList: Array<{
      id: string;
      title: string;
      topic: string;
      completedAt: string;
    }>;
    remainingLessonsList: Array<{
      id: string;
      title: string;
      topic: string;
    }>;
    lastAccessedAt: string;
  };
  assignments: {
    totalAssignments: number;
    submittedCount: number;
    evaluatedCount: number;
    avgMarksPercent: number;
    items: Array<{
      assignmentId: string;
      title: string;
      maxMarks: number;
      status: string;
      marksAwarded: number | null;
      feedback: string;
      submittedAt: string | null;
      isLate: boolean;
    }>;
  };
  quizzes: {
    totalQuizzes: number;
    attemptedCount: number;
    passedCount: number;
    avgScorePercent: number;
    items: Array<{
      quizId: string;
      title: string;
      totalMarks: number;
      passingMarks: number;
      attemptsCount: number;
      bestScore: number | null;
      bestPercentage: number | null;
      isPassed: boolean;
    }>;
  };
  recentActivity: Array<{
    id: string;
    type: string;
    label: string;
    timestamp: string;
  }>;
}

export interface StudentLearningAnalyticsResponse {
  range: string;
  stats: {
    enrolledCoursesCount: number;
    completedCoursesCount: number;
    overallProgressPercent: number;
    totalCompletedLessons: number;
    assignmentsSubmitted: number;
    totalPublishedAssignments: number;
    averageAssignmentPercent: number;
    quizzesAttempted: number;
    quizzesPassed: number;
    averageQuizPercent: number;
  };
  courseProgress: Array<{
    courseId: string;
    title: string;
    slug: string;
    progressPercent: number;
    isCompleted: boolean;
    completedLessons: number;
    totalLessons: number;
    avgAssignmentPercent: number;
    avgQuizPercent: number;
  }>;
  activityTrends: ActivityTrendPoint[];
  recentActivity: Array<{
    id: string;
    type: string;
    label: string;
    timestamp: string;
  }>;
}

export interface AdminPlatformAnalyticsResponse {
  range: string;
  stats: {
    totalStudents: number;
    totalInstructors: number;
    totalCourses: number;
    publishedCourses: number;
    totalEnrollments: number;
    activeStudents: number;
    averageCompletionRate: number;
    overallQuizAveragePercent: number;
    quizPassRate: number;
    assignmentSubmissionRate: number;
    pendingEvaluations: number;
  };
  topCourses: Array<{
    courseId: string;
    title: string;
    slug: string;
    status: string;
    instructorName: string;
    enrolledStudents: number;
    activeStudents: number;
    completionRate: number;
    avgQuizScore: number;
    quizPassRate: number;
    assignmentSubmissionRate: number;
    pendingEvaluations: number;
  }>;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  courseAnalytics: Array<{
    courseId: string;
    title: string;
    slug: string;
    status: string;
    instructorName: string;
    enrolledStudents: number;
    activeStudents: number;
    completionRate: number;
    avgQuizScore: number;
    quizPassRate: number;
    assignmentSubmissionRate: number;
    pendingEvaluations: number;
  }>;
  activityTrends: ActivityTrendPoint[];
}

async function fetchAnalyticsJson<T>(url: string, fallback: string): Promise<T> {
  const res = await fetch(url, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  let payload: { success?: boolean; message?: string; data?: T } | null = null;
  try {
    payload = (await res.json()) as {
      success?: boolean;
      message?: string;
      data?: T;
    };
  } catch {
    payload = null;
  }
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message || fallback);
  }
  return payload.data as T;
}

export function getInstructorCourseAnalytics(
  range: AnalyticsRange = "30d",
  courseId = ""
): Promise<InstructorCourseAnalyticsResponse> {
  const qs = new URLSearchParams({ range });
  if (courseId) qs.set("courseId", courseId);
  return fetchAnalyticsJson<InstructorCourseAnalyticsResponse>(
    `/api/v1/analytics/instructor?${qs.toString()}`,
    "Failed to load instructor course analytics."
  );
}

export function getInstructorCourseStudents(
  courseId: string,
  params: { page?: number; limit?: number; search?: string } = {}
): Promise<CourseStudentListResponse> {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return fetchAnalyticsJson<CourseStudentListResponse>(
    `/api/v1/analytics/instructor/courses/${encodeURIComponent(courseId)}/students${suffix}`,
    "Failed to load course students."
  );
}

export function getInstructorStudentPerformance(
  courseId: string,
  studentId: string
): Promise<StudentCoursePerformanceDetail> {
  return fetchAnalyticsJson<StudentCoursePerformanceDetail>(
    `/api/v1/analytics/instructor/courses/${encodeURIComponent(courseId)}/students/${encodeURIComponent(studentId)}`,
    "Failed to load student performance details."
  );
}

export function getStudentLearningAnalytics(
  range: AnalyticsRange = "30d"
): Promise<StudentLearningAnalyticsResponse> {
  return fetchAnalyticsJson<StudentLearningAnalyticsResponse>(
    `/api/v1/analytics/student?range=${encodeURIComponent(range)}`,
    "Failed to load student learning analytics."
  );
}

export function getAdminPlatformAnalytics(
  params: { range?: AnalyticsRange; page?: number; limit?: number } = {}
): Promise<AdminPlatformAnalyticsResponse> {
  const qs = new URLSearchParams();
  if (params.range) qs.set("range", params.range);
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return fetchAnalyticsJson<AdminPlatformAnalyticsResponse>(
    `/api/v1/analytics/admin${suffix}`,
    "Failed to load platform analytics."
  );
}
