const express = require("express");
const classroomController = require("./classroom.controller");
const {
  validateRecordedClassPayload,
  validatePostPayload,
  validateMaterialPayload,
  validateDiscussionPayload,
  validateReplyPayload,
  validateAssignmentPayload,
  validateSubmissionPayload,
  validateEvaluationPayload,
  validateQuizPayload,
  validateAttemptAnswerPayload,
} = require("./classroom.validation");
const validate = require("../../middleware/validate.middleware");
const authenticate = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");
const asyncHandler = require("../../utils/asyncHandler");

const router = express.Router();

// All classroom routes require authentication
router.use(authenticate);

// Student (enrolled), Instructor (owner), Admin: Get complete course classroom
router.get(
  "/:courseId",
  asyncHandler(classroomController.getCourseClassroom)
);

// Recorded Classes CRUD (Instructor owner & Admin)
router.post(
  "/:courseId/recorded-classes",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateRecordedClassPayload(data, false)),
  asyncHandler(classroomController.createRecordedClass)
);

router.put(
  "/:courseId/recorded-classes/:lessonId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateRecordedClassPayload(data, true)),
  asyncHandler(classroomController.updateRecordedClass)
);

router.delete(
  "/:courseId/recorded-classes/:lessonId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.deleteRecordedClass)
);

// Announcements & Notices CRUD + Mark Read
router.post(
  "/:courseId/posts",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validatePostPayload(data, false)),
  asyncHandler(classroomController.createPost)
);

router.put(
  "/:courseId/posts/:postId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validatePostPayload(data, true)),
  asyncHandler(classroomController.updatePost)
);

router.delete(
  "/:courseId/posts/:postId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.deletePost)
);

router.patch(
  "/:courseId/posts/:postId/read",
  asyncHandler(classroomController.markPostAsRead)
);

// Study Materials CRUD (Instructor owner & Admin)
router.post(
  "/:courseId/materials",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateMaterialPayload(data, false)),
  asyncHandler(classroomController.createMaterial)
);

router.put(
  "/:courseId/materials/:materialId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateMaterialPayload(data, true)),
  asyncHandler(classroomController.updateMaterial)
);

router.delete(
  "/:courseId/materials/:materialId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.deleteMaterial)
);

// Course Discussions & Q&A (Enrolled Student, Owning Instructor, Admin)
router.get(
  "/:courseId/discussions",
  asyncHandler(classroomController.listDiscussions)
);

router.post(
  "/:courseId/discussions",
  validate((data) => validateDiscussionPayload(data, false)),
  asyncHandler(classroomController.createDiscussion)
);

router.put(
  "/:courseId/discussions/:discussionId",
  validate((data) => validateDiscussionPayload(data, true)),
  asyncHandler(classroomController.updateDiscussion)
);

router.delete(
  "/:courseId/discussions/:discussionId",
  asyncHandler(classroomController.deleteDiscussion)
);

router.post(
  "/:courseId/discussions/:discussionId/replies",
  validate((data) => validateReplyPayload(data, false)),
  asyncHandler(classroomController.createReply)
);

router.put(
  "/:courseId/discussions/:discussionId/replies/:replyId",
  validate((data) => validateReplyPayload(data, true)),
  asyncHandler(classroomController.updateReply)
);

router.delete(
  "/:courseId/discussions/:discussionId/replies/:replyId",
  asyncHandler(classroomController.deleteReply)
);

// Course Assignments & Submissions
router.get(
  "/:courseId/assignments",
  asyncHandler(classroomController.listAssignments)
);

router.post(
  "/:courseId/assignments",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateAssignmentPayload(data, false)),
  asyncHandler(classroomController.createAssignment)
);

router.put(
  "/:courseId/assignments/:assignmentId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateAssignmentPayload(data, true)),
  asyncHandler(classroomController.updateAssignment)
);

router.delete(
  "/:courseId/assignments/:assignmentId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.deleteAssignment)
);

router.post(
  "/:courseId/assignments/:assignmentId/submit",
  validate((data) => validateSubmissionPayload(data)),
  asyncHandler(classroomController.submitAssignment)
);

router.get(
  "/:courseId/assignments/:assignmentId/submissions",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.listAssignmentSubmissions)
);

router.patch(
  "/:courseId/assignments/:assignmentId/submissions/:submissionId/evaluate",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateEvaluationPayload(data)),
  asyncHandler(classroomController.evaluateSubmission)
);

router.post(
  "/:courseId/assignments/:assignmentId/remind",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.sendDeadlineReminder)
);

// Course Quizzes & Online Assessments
router.get(
  "/:courseId/quizzes",
  asyncHandler(classroomController.listQuizzes)
);

router.post(
  "/:courseId/quizzes",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateQuizPayload(data, false)),
  asyncHandler(classroomController.createQuiz)
);

router.put(
  "/:courseId/quizzes/:quizId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  validate((data) => validateQuizPayload(data, true)),
  asyncHandler(classroomController.updateQuiz)
);

router.delete(
  "/:courseId/quizzes/:quizId",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.deleteQuiz)
);

router.post(
  "/:courseId/quizzes/:quizId/remind",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.sendQuizDeadlineReminder)
);

router.get(
  "/:courseId/quizzes/:quizId/attempts",
  authorize(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  asyncHandler(classroomController.listQuizAttempts)
);

router.post(
  "/:courseId/quizzes/:quizId/attempts/start",
  asyncHandler(classroomController.startQuizAttempt)
);

router.get(
  "/:courseId/quizzes/:quizId/attempts/:attemptId",
  asyncHandler(classroomController.getQuizAttempt)
);

router.put(
  "/:courseId/quizzes/:quizId/attempts/:attemptId/answer",
  validate((data) => validateAttemptAnswerPayload(data)),
  asyncHandler(classroomController.saveQuizAttemptAnswer)
);

router.post(
  "/:courseId/quizzes/:quizId/attempts/:attemptId/submit",
  asyncHandler(classroomController.submitQuizAttempt)
);

module.exports = router;
