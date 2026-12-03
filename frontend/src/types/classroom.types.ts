export type ClassroomContentStatus = "draft" | "published" | "archived";
export type ClassroomPostKind = "announcement" | "notice";
export type ClassroomVideoProvider = "youtube" | "vimeo" | "cloudinary" | "custom" | "none";

export interface ClassroomAuthor {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  role?: string;
}

export interface ClassroomCourseSummary {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description?: string;
  thumbnail?: string;
  status: string;
  level?: string;
  category?: {
    name?: string;
    slug?: string;
  } | null;
  instructor?: {
    id: string;
    name: string;
    email?: string;
    avatar?: string;
    headline?: string;
  } | null;
  startDate?: string | null;
  expiresAt?: string | null;
}

export interface ClassroomEnrollmentSummary {
  id: string;
  status: string;
  enrolledAt?: string | null;
  expiresAt?: string | null;
  progressPercent?: number;
  completedLessonsCount?: number;
}

export interface ClassroomRecordedClass {
  id: string;
  courseId: string;
  title: string;
  description: string;
  topic: string;
  thumbnail: string;
  videoUrl: string;
  videoProvider: ClassroomVideoProvider;
  videoPublicId: string;
  duration: string;
  durationMinutes: number;
  recordedAt: string;
  status: ClassroomContentStatus;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassroomPostAttachment {
  title: string;
  url: string;
  publicId: string;
  fileType: string;
}

export interface ClassroomPost {
  id: string;
  courseId: string;
  kind: ClassroomPostKind;
  title: string;
  description: string;
  isImportant: boolean;
  attachment: ClassroomPostAttachment | null;
  publishDate: string;
  expiresAt: string | null;
  isExpired: boolean;
  status: ClassroomContentStatus;
  author: ClassroomAuthor | null;
  isUnread: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassroomStudyMaterial {
  id: string;
  courseId: string;
  title: string;
  description: string;
  topic: string;
  fileUrl: string;
  publicId: string;
  fileType: string;
  fileSize: number;
  status: ClassroomContentStatus;
  uploadedBy: ClassroomAuthor | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassroomStats {
  recordedClassesCount: number;
  announcementsCount: number;
  unreadAnnouncementCount: number;
  noticesCount: number;
  activeNoticesCount: number;
  studyMaterialsCount: number;
}

export interface ClassroomData {
  accessRole: "student" | "instructor" | "admin";
  isManager: boolean;
  course: ClassroomCourseSummary;
  enrollment: ClassroomEnrollmentSummary | null;
  stats: ClassroomStats;
  recordedClasses: ClassroomRecordedClass[];
  announcements: ClassroomPost[];
  notices: ClassroomPost[];
  studyMaterials: ClassroomStudyMaterial[];
}

export interface RecordedClassPayload {
  title: string;
  description?: string;
  topic?: string;
  videoUrl: string;
  videoProvider?: ClassroomVideoProvider;
  videoPublicId?: string;
  thumbnail?: string;
  duration?: string;
  durationMinutes?: number;
  recordedAt?: string;
  status?: ClassroomContentStatus;
}

export interface ClassroomPostPayload {
  kind: ClassroomPostKind;
  title: string;
  description: string;
  isImportant?: boolean;
  attachment?: {
    title?: string;
    url: string;
    publicId?: string;
    fileType?: string;
  } | null;
  publishDate?: string;
  expiresAt?: string | null;
  status?: ClassroomContentStatus;
}

export interface StudyMaterialPayload {
  title: string;
  description?: string;
  topic?: string;
  fileUrl: string;
  publicId?: string;
  fileType?: string;
  fileSize?: number;
  status?: ClassroomContentStatus;
}

export interface ClassroomUploadResult {
  publicId: string;
  url: string;
  secureUrl: string;
  format: string;
  bytes: number;
  resourceType: string;
  duration?: number;
}

export type ClassroomDiscussionStatus = "open" | "resolved";

export interface ClassroomDiscussionReply {
  id: string;
  body: string;
  attachment: ClassroomPostAttachment | null;
  isInstructorReply: boolean;
  isHidden: boolean;
  author: ClassroomAuthor | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ClassroomDiscussion {
  id: string;
  courseId: string;
  title: string;
  description: string;
  attachment: ClassroomPostAttachment | null;
  status: ClassroomDiscussionStatus;
  isPinned: boolean;
  isHidden: boolean;
  resolvedBy: ClassroomAuthor | null;
  resolvedAt: string | null;
  author: ClassroomAuthor | null;
  replies: ClassroomDiscussionReply[];
  replyCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface ClassroomDiscussionsData {
  accessRole: "student" | "instructor" | "admin";
  isManager: boolean;
  stats: {
    total: number;
    open: number;
    resolved: number;
    unanswered: number;
  };
  discussions: ClassroomDiscussion[];
}

export interface CreateDiscussionPayload {
  title: string;
  description: string;
  attachment?: {
    title?: string;
    url: string;
    publicId?: string;
    fileType?: string;
  } | null;
}

export interface UpdateDiscussionPayload {
  title?: string;
  description?: string;
  attachment?: {
    title?: string;
    url: string;
    publicId?: string;
    fileType?: string;
  } | null;
  status?: ClassroomDiscussionStatus;
  isPinned?: boolean;
  isHidden?: boolean;
}

export interface CreateDiscussionReplyPayload {
  body: string;
  attachment?: {
    title?: string;
    url: string;
    publicId?: string;
    fileType?: string;
  } | null;
}

export interface UpdateDiscussionReplyPayload {
  body?: string;
  attachment?: {
    title?: string;
    url: string;
    publicId?: string;
    fileType?: string;
  } | null;
  isHidden?: boolean;
}

export type AssignmentAvailabilityState = "upcoming" | "open" | "past_due";
export type AssignmentSubmissionStatus =
  | "not_submitted"
  | "submitted"
  | "late"
  | "evaluated";

export interface SubmissionFile {
  title: string;
  url: string;
  publicId?: string;
  fileType?: string;
  fileSize?: number;
}

export interface SubmissionHistoryItem {
  attemptNumber: number;
  textResponse: string;
  externalLink: string;
  files: SubmissionFile[];
  submittedAt: string;
  isLate: boolean;
  marksAwarded: number | null;
  feedback: string;
  evaluatedAt: string | null;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  courseId: string;
  student: ClassroomAuthor | null;
  status: AssignmentSubmissionStatus;
  textResponse: string;
  externalLink: string;
  files: SubmissionFile[];
  submittedAt: string | null;
  attemptNumber: number;
  isLate: boolean;
  history: SubmissionHistoryItem[];
  marksAwarded: number | null;
  feedback: string;
  evaluatedBy: ClassroomAuthor | null;
  evaluatedAt: string | null;
}

export interface AssignmentSubmissionStats {
  totalEnrolled: number;
  totalSubmissions: number;
  submitted: number;
  late: number;
  evaluated: number;
  pendingEvaluation: number;
  notSubmitted: number;
}

export interface ClassroomAssignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  instructions: string;
  attachments: ClassroomPostAttachment[];
  startDate: string;
  dueDate: string;
  maxMarks: number;
  allowResubmission: boolean;
  allowLateSubmission: boolean;
  status: ClassroomContentStatus;
  availabilityState: AssignmentAvailabilityState;
  createdBy: ClassroomAuthor | null;
  deadlineReminderSentAt: string | null;
  // Student fields
  mySubmission?: AssignmentSubmission | null;
  submissionStatus?: AssignmentSubmissionStatus;
  canSubmit?: boolean;
  // Manager fields
  submissionStats?: AssignmentSubmissionStats;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassroomAssignmentsData {
  accessRole: "student" | "instructor" | "admin";
  isManager: boolean;
  assignments: ClassroomAssignment[];
}

export interface AssignmentSubmissionsData {
  assignment: ClassroomAssignment;
  stats: {
    total: number;
    notSubmitted: number;
    submitted: number;
    late: number;
    evaluated: number;
    pendingEvaluation: number;
  };
  submissions: AssignmentSubmission[];
}

export interface CreateAssignmentPayload {
  title: string;
  description: string;
  instructions?: string;
  attachments?: {
    title?: string;
    url: string;
    publicId?: string;
    fileType?: string;
  }[];
  startDate: string;
  dueDate: string;
  maxMarks: number;
  allowResubmission?: boolean;
  allowLateSubmission?: boolean;
  status?: ClassroomContentStatus;
}

export interface SubmitAssignmentPayload {
  textResponse?: string;
  externalLink?: string;
  files?: SubmissionFile[];
}

export interface EvaluateSubmissionPayload {
  marksAwarded: number;
  feedback?: string;
}

export type QuizQuestionType = "mcq" | "true_false" | "multiple_select";
export type QuizAvailabilityState = "upcoming" | "active" | "ended";
export type QuizAttemptStatus = "in_progress" | "submitted" | "auto_submitted";

export interface QuizOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface QuizQuestion {
  id: string;
  questionText: string;
  type: QuizQuestionType;
  marks: number;
  negativeMarks: number;
  explanation?: string;
  options: QuizOption[];
  // Student attempt fields
  selectedOptionIds?: string[];
  markedForReview?: boolean;
}

export interface QuizAttemptSummary {
  id: string;
  attemptNumber: number;
  status: QuizAttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  timeTakenSeconds: number;
  resultsVisible: boolean;
  correctCount?: number;
  incorrectCount?: number;
  unattemptedCount?: number;
  totalMarks?: number;
  marksObtained?: number;
  percentage?: number;
  isPassed?: boolean;
}

export interface ClassroomQuizSummary {
  id: string;
  courseId: string;
  title: string;
  description: string;
  instructions: string;
  totalMarks: number;
  questionCount: number;
  durationMinutes: number;
  startDate: string;
  endDate: string;
  passingMarks: number;
  maxAttempts: number;
  negativeMarkingEnabled: boolean;
  negativeMarksPerWrong: number;
  randomizeQuestions?: boolean;
  randomizeOptions?: boolean;
  showResultsImmediately: boolean;
  showCorrectAnswers: boolean;
  status: ClassroomContentStatus;
  availabilityState: QuizAvailabilityState;
  deadlineReminderSentAt?: string | null;
  // Student fields
  attemptsUsed?: number;
  activeAttemptId?: string | null;
  canStartNewAttempt?: boolean;
  myAttempts?: QuizAttemptSummary[];
  // Manager fields
  questions?: QuizQuestion[];
  attemptStats?: {
    totalAttempts: number;
    completedAttempts: number;
    passedCount: number;
    averageMarks: number;
  };
  createdAt?: string;
}

export interface QuizAttemptDetail {
  id: string;
  quizId: string;
  quizTitle: string;
  instructions: string;
  durationMinutes: number;
  passingMarks: number;
  negativeMarkingEnabled: boolean;
  negativeMarksPerWrong: number;
  attemptNumber: number;
  status: QuizAttemptStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  remainingSeconds: number;
  timeTakenSeconds: number;
  resultsVisible: boolean;
  questions: QuizQuestion[];
  correctCount?: number;
  incorrectCount?: number;
  unattemptedCount?: number;
  totalMarks?: number;
  marksObtained?: number;
  percentage?: number;
  isPassed?: boolean;
}

export interface ClassroomQuizzesData {
  accessRole: "student" | "instructor" | "admin";
  isManager: boolean;
  quizzes: ClassroomQuizSummary[];
}

export interface QuizAttemptsListData {
  quiz: ClassroomQuizSummary;
  stats: {
    totalAttempts: number;
    completedAttempts: number;
    inProgressAttempts: number;
    passCount: number;
    passRate: number;
    averageMarks: number;
  };
  attempts: Array<{
    id: string;
    attemptNumber: number;
    status: QuizAttemptStatus;
    student: { id: string; name: string; email: string } | null;
    startedAt: string;
    submittedAt: string | null;
    timeTakenSeconds: number;
    correctCount: number;
    incorrectCount: number;
    unattemptedCount: number;
    totalMarks: number;
    marksObtained: number;
    percentage: number;
    isPassed: boolean;
  }>;
}

export interface CreateQuizPayload {
  title: string;
  description?: string;
  instructions?: string;
  durationMinutes: number;
  startDate: string;
  endDate: string;
  passingMarks: number;
  maxAttempts: number;
  negativeMarkingEnabled?: boolean;
  negativeMarksPerWrong?: number;
  randomizeQuestions?: boolean;
  randomizeOptions?: boolean;
  showResultsImmediately?: boolean;
  showCorrectAnswers?: boolean;
  status?: ClassroomContentStatus;
  questions: Array<{
    id?: string;
    questionText: string;
    type: QuizQuestionType;
    marks: number;
    negativeMarks?: number;
    explanation?: string;
    options: Array<{ id?: string; text: string; isCorrect: boolean }>;
  }>;
}
