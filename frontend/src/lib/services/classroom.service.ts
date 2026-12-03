import type {
  AssignmentSubmission,
  AssignmentSubmissionsData,
  ClassroomAssignment,
  ClassroomAssignmentsData,
  ClassroomData,
  ClassroomDiscussion,
  ClassroomDiscussionsData,
  ClassroomPost,
  ClassroomPostPayload,
  ClassroomQuizSummary,
  ClassroomQuizzesData,
  ClassroomRecordedClass,
  ClassroomStudyMaterial,
  ClassroomUploadResult,
  CreateAssignmentPayload,
  CreateDiscussionPayload,
  CreateDiscussionReplyPayload,
  CreateQuizPayload,
  EvaluateSubmissionPayload,
  QuizAttemptDetail,
  QuizAttemptsListData,
  RecordedClassPayload,
  StudyMaterialPayload,
  SubmitAssignmentPayload,
  UpdateDiscussionPayload,
  UpdateDiscussionReplyPayload,
} from "@/types";

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

async function parseApiResponse<T>(res: Response, fallbackMessage: string): Promise<T> {
  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await res.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.success) {
    throw new Error(payload?.message || fallbackMessage);
  }

  return payload.data as T;
}

export async function getCourseClassroom(courseId: string): Promise<ClassroomData> {
  const res = await fetch(`/api/v1/classroom/${encodeURIComponent(courseId)}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  return parseApiResponse<ClassroomData>(res, "Failed to load course classroom.");
}

export async function createRecordedClass(
  courseId: string,
  payload: RecordedClassPayload
): Promise<ClassroomRecordedClass> {
  const res = await fetch(`/api/v1/classroom/${encodeURIComponent(courseId)}/recorded-classes`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<ClassroomRecordedClass>(res, "Failed to add recorded class.");
}

export async function updateRecordedClass(
  courseId: string,
  lessonId: string,
  payload: Partial<RecordedClassPayload>
): Promise<ClassroomRecordedClass> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/recorded-classes/${encodeURIComponent(lessonId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomRecordedClass>(res, "Failed to update recorded class.");
}

export async function deleteRecordedClass(
  courseId: string,
  lessonId: string
): Promise<void> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/recorded-classes/${encodeURIComponent(lessonId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  await parseApiResponse<unknown>(res, "Failed to delete recorded class.");
}

export async function createClassroomPost(
  courseId: string,
  payload: ClassroomPostPayload
): Promise<ClassroomPost> {
  const res = await fetch(`/api/v1/classroom/${encodeURIComponent(courseId)}/posts`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<ClassroomPost>(res, "Failed to create classroom post.");
}

export async function updateClassroomPost(
  courseId: string,
  postId: string,
  payload: Partial<ClassroomPostPayload>
): Promise<ClassroomPost> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/posts/${encodeURIComponent(postId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomPost>(res, "Failed to update classroom post.");
}

export async function deleteClassroomPost(courseId: string, postId: string): Promise<void> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/posts/${encodeURIComponent(postId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  await parseApiResponse<unknown>(res, "Failed to delete classroom post.");
}

export async function markClassroomPostAsRead(
  courseId: string,
  postId: string
): Promise<{ markedRead: boolean }> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/posts/${encodeURIComponent(postId)}/read`,
    {
      method: "PATCH",
      credentials: "include",
    }
  );
  return parseApiResponse<{ markedRead: boolean }>(res, "Failed to mark post as read.");
}

export async function createStudyMaterial(
  courseId: string,
  payload: StudyMaterialPayload
): Promise<ClassroomStudyMaterial> {
  const res = await fetch(`/api/v1/classroom/${encodeURIComponent(courseId)}/materials`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<ClassroomStudyMaterial>(res, "Failed to upload study material.");
}

export async function updateStudyMaterial(
  courseId: string,
  materialId: string,
  payload: Partial<StudyMaterialPayload>
): Promise<ClassroomStudyMaterial> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(materialId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomStudyMaterial>(res, "Failed to update study material.");
}

export async function deleteStudyMaterial(
  courseId: string,
  materialId: string
): Promise<void> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/materials/${encodeURIComponent(materialId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  await parseApiResponse<unknown>(res, "Failed to delete study material.");
}

async function uploadFileToEndpoint(
  endpoint: "/api/v1/uploads/video" | "/api/v1/uploads/image" | "/api/v1/uploads/resource",
  file: File,
  fallbackMessage: string
): Promise<ClassroomUploadResult> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(endpoint, {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  return parseApiResponse<ClassroomUploadResult>(res, fallbackMessage);
}

export function uploadClassroomVideo(file: File): Promise<ClassroomUploadResult> {
  return uploadFileToEndpoint(
    "/api/v1/uploads/video",
    file,
    "Failed to upload video file."
  );
}

export function uploadClassroomImage(file: File): Promise<ClassroomUploadResult> {
  return uploadFileToEndpoint(
    "/api/v1/uploads/image",
    file,
    "Failed to upload image file."
  );
}

export function uploadClassroomResource(file: File): Promise<ClassroomUploadResult> {
  return uploadFileToEndpoint(
    "/api/v1/uploads/resource",
    file,
    "Failed to upload study material file."
  );
}

export async function getCourseDiscussions(
  courseId: string,
  params: { status?: "all" | "open" | "resolved" | "unanswered"; search?: string } = {}
): Promise<ClassroomDiscussionsData> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== "all") qs.set("status", params.status);
  if (params.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";

  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/discussions${suffix}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  return parseApiResponse<ClassroomDiscussionsData>(
    res,
    "Failed to load course discussions."
  );
}

export async function createDiscussion(
  courseId: string,
  payload: CreateDiscussionPayload
): Promise<ClassroomDiscussion> {
  const res = await fetch(`/api/v1/classroom/${encodeURIComponent(courseId)}/discussions`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiResponse<ClassroomDiscussion>(res, "Failed to post question.");
}

export async function updateDiscussion(
  courseId: string,
  discussionId: string,
  payload: UpdateDiscussionPayload
): Promise<ClassroomDiscussion> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/discussions/${encodeURIComponent(discussionId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomDiscussion>(res, "Failed to update discussion.");
}

export async function deleteDiscussion(
  courseId: string,
  discussionId: string
): Promise<void> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/discussions/${encodeURIComponent(discussionId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  await parseApiResponse<unknown>(res, "Failed to delete discussion.");
}

export async function createDiscussionReply(
  courseId: string,
  discussionId: string,
  payload: CreateDiscussionReplyPayload
): Promise<ClassroomDiscussion> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/discussions/${encodeURIComponent(discussionId)}/replies`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomDiscussion>(res, "Failed to post reply.");
}

export async function updateDiscussionReply(
  courseId: string,
  discussionId: string,
  replyId: string,
  payload: UpdateDiscussionReplyPayload
): Promise<ClassroomDiscussion> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/discussions/${encodeURIComponent(discussionId)}/replies/${encodeURIComponent(replyId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomDiscussion>(res, "Failed to update reply.");
}

export async function deleteDiscussionReply(
  courseId: string,
  discussionId: string,
  replyId: string
): Promise<ClassroomDiscussion> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/discussions/${encodeURIComponent(discussionId)}/replies/${encodeURIComponent(replyId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  return parseApiResponse<ClassroomDiscussion>(res, "Failed to delete reply.");
}

export async function getCourseAssignments(
  courseId: string
): Promise<ClassroomAssignmentsData> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  return parseApiResponse<ClassroomAssignmentsData>(
    res,
    "Failed to load course assignments."
  );
}

export async function createAssignment(
  courseId: string,
  payload: CreateAssignmentPayload
): Promise<ClassroomAssignment> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomAssignment>(res, "Failed to create assignment.");
}

export async function updateAssignment(
  courseId: string,
  assignmentId: string,
  payload: Partial<CreateAssignmentPayload>
): Promise<ClassroomAssignment> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(assignmentId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomAssignment>(res, "Failed to update assignment.");
}

export async function deleteAssignment(
  courseId: string,
  assignmentId: string
): Promise<void> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(assignmentId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  await parseApiResponse<unknown>(res, "Failed to delete assignment.");
}

export async function submitAssignment(
  courseId: string,
  assignmentId: string,
  payload: SubmitAssignmentPayload
): Promise<AssignmentSubmission> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(assignmentId)}/submit`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<AssignmentSubmission>(res, "Failed to submit assignment.");
}

export async function getAssignmentSubmissions(
  courseId: string,
  assignmentId: string,
  status: "all" | "pending" | "submitted" | "late" | "evaluated" | "not_submitted" = "all"
): Promise<AssignmentSubmissionsData> {
  const qs = status !== "all" ? `?status=${encodeURIComponent(status)}` : "";
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(assignmentId)}/submissions${qs}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  return parseApiResponse<AssignmentSubmissionsData>(
    res,
    "Failed to load assignment submissions."
  );
}

export async function evaluateSubmission(
  courseId: string,
  assignmentId: string,
  submissionId: string,
  payload: EvaluateSubmissionPayload
): Promise<AssignmentSubmission> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(assignmentId)}/submissions/${encodeURIComponent(submissionId)}/evaluate`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<AssignmentSubmission>(res, "Failed to evaluate submission.");
}

export async function sendAssignmentReminder(
  courseId: string,
  assignmentId: string
): Promise<{ sentCount: number; alreadySent: boolean; message: string }> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/assignments/${encodeURIComponent(assignmentId)}/remind`,
    {
      method: "POST",
      credentials: "include",
    }
  );
  return parseApiResponse<{ sentCount: number; alreadySent: boolean; message: string }>(
    res,
    "Failed to send deadline reminder."
  );
}

export async function getCourseQuizzes(
  courseId: string
): Promise<ClassroomQuizzesData> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  return parseApiResponse<ClassroomQuizzesData>(res, "Failed to load course quizzes.");
}

export async function createQuiz(
  courseId: string,
  payload: CreateQuizPayload
): Promise<ClassroomQuizSummary> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomQuizSummary>(res, "Failed to create quiz.");
}

export async function updateQuiz(
  courseId: string,
  quizId: string,
  payload: Partial<CreateQuizPayload>
): Promise<ClassroomQuizSummary> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<ClassroomQuizSummary>(res, "Failed to update quiz.");
}

export async function deleteQuiz(courseId: string, quizId: string): Promise<void> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}`,
    {
      method: "DELETE",
      credentials: "include",
    }
  );
  await parseApiResponse<unknown>(res, "Failed to delete quiz.");
}

export async function sendQuizReminder(
  courseId: string,
  quizId: string
): Promise<{ sentCount: number; alreadySent: boolean; message: string }> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}/remind`,
    {
      method: "POST",
      credentials: "include",
    }
  );
  return parseApiResponse<{ sentCount: number; alreadySent: boolean; message: string }>(
    res,
    "Failed to send quiz reminder."
  );
}

export async function getQuizAttempts(
  courseId: string,
  quizId: string
): Promise<QuizAttemptsListData> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}/attempts`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  return parseApiResponse<QuizAttemptsListData>(res, "Failed to load quiz attempts.");
}

export async function startQuizAttempt(
  courseId: string,
  quizId: string
): Promise<QuizAttemptDetail> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}/attempts/start`,
    {
      method: "POST",
      credentials: "include",
    }
  );
  return parseApiResponse<QuizAttemptDetail>(res, "Failed to start quiz attempt.");
}

export async function getQuizAttempt(
  courseId: string,
  quizId: string,
  attemptId: string
): Promise<QuizAttemptDetail> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );
  return parseApiResponse<QuizAttemptDetail>(res, "Failed to load quiz attempt.");
}

export async function saveQuizAttemptAnswer(
  courseId: string,
  quizId: string,
  attemptId: string,
  payload: {
    questionId: string;
    selectedOptionIds?: string[];
    markedForReview?: boolean;
  }
): Promise<QuizAttemptDetail> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}/answer`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse<QuizAttemptDetail>(res, "Failed to save answer.");
}

export async function submitQuizAttempt(
  courseId: string,
  quizId: string,
  attemptId: string
): Promise<QuizAttemptDetail> {
  const res = await fetch(
    `/api/v1/classroom/${encodeURIComponent(courseId)}/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}/submit`,
    {
      method: "POST",
      credentials: "include",
    }
  );
  return parseApiResponse<QuizAttemptDetail>(res, "Failed to submit quiz.");
}
