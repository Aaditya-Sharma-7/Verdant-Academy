const classroomService = require("./classroom.service");
const classroomDiscussionsService = require("./classroomDiscussions.service");
const classroomAssignmentsService = require("./classroomAssignments.service");
const classroomQuizzesService = require("./classroomQuizzes.service");
const ApiResponse = require("../../utils/apiResponse");

async function getCourseClassroom(req, res) {
  const result = await classroomService.getCourseClassroom(
    req.params.courseId,
    req.user
  );
  return ApiResponse.success(
    res,
    200,
    "Course classroom retrieved successfully.",
    result
  );
}

async function createRecordedClass(req, res) {
  const item = await classroomService.createRecordedClass(
    req.params.courseId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Recorded class added successfully.", item);
}

async function updateRecordedClass(req, res) {
  const item = await classroomService.updateRecordedClass(
    req.params.courseId,
    req.params.lessonId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Recorded class updated successfully.", item);
}

async function deleteRecordedClass(req, res) {
  const result = await classroomService.deleteRecordedClass(
    req.params.courseId,
    req.params.lessonId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message);
}

async function createPost(req, res) {
  const item = await classroomService.createPost(
    req.params.courseId,
    req.body,
    req.user
  );
  return ApiResponse.success(
    res,
    201,
    `${item.kind === "notice" ? "Notice" : "Announcement"} created successfully.`,
    item
  );
}

async function updatePost(req, res) {
  const item = await classroomService.updatePost(
    req.params.courseId,
    req.params.postId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Classroom post updated successfully.", item);
}

async function deletePost(req, res) {
  const result = await classroomService.deletePost(
    req.params.courseId,
    req.params.postId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message);
}

async function markPostAsRead(req, res) {
  const result = await classroomService.markPostAsRead(
    req.params.courseId,
    req.params.postId,
    req.user
  );
  return ApiResponse.success(res, 200, "Marked as read.", result);
}

async function createMaterial(req, res) {
  const item = await classroomService.createMaterial(
    req.params.courseId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Study material uploaded successfully.", item);
}

async function updateMaterial(req, res) {
  const item = await classroomService.updateMaterial(
    req.params.courseId,
    req.params.materialId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Study material updated successfully.", item);
}

async function deleteMaterial(req, res) {
  const result = await classroomService.deleteMaterial(
    req.params.courseId,
    req.params.materialId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message);
}

async function listDiscussions(req, res) {
  const result = await classroomDiscussionsService.listDiscussions(
    req.params.courseId,
    req.query,
    req.user
  );
  return ApiResponse.success(
    res,
    200,
    "Course discussions retrieved successfully.",
    result
  );
}

async function createDiscussion(req, res) {
  const item = await classroomDiscussionsService.createDiscussion(
    req.params.courseId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Question posted successfully.", item);
}

async function updateDiscussion(req, res) {
  const item = await classroomDiscussionsService.updateDiscussion(
    req.params.courseId,
    req.params.discussionId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Discussion updated successfully.", item);
}

async function deleteDiscussion(req, res) {
  const result = await classroomDiscussionsService.deleteDiscussion(
    req.params.courseId,
    req.params.discussionId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message);
}

async function createReply(req, res) {
  const item = await classroomDiscussionsService.createReply(
    req.params.courseId,
    req.params.discussionId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Reply posted successfully.", item);
}

async function updateReply(req, res) {
  const item = await classroomDiscussionsService.updateReply(
    req.params.courseId,
    req.params.discussionId,
    req.params.replyId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Reply updated successfully.", item);
}

async function deleteReply(req, res) {
  const item = await classroomDiscussionsService.deleteReply(
    req.params.courseId,
    req.params.discussionId,
    req.params.replyId,
    req.user
  );
  return ApiResponse.success(res, 200, "Reply deleted successfully.", item);
}

async function listAssignments(req, res) {
  const result = await classroomAssignmentsService.listAssignments(
    req.params.courseId,
    req.user
  );
  return ApiResponse.success(
    res,
    200,
    "Course assignments retrieved successfully.",
    result
  );
}

async function createAssignment(req, res) {
  const item = await classroomAssignmentsService.createAssignment(
    req.params.courseId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Assignment created successfully.", item);
}

async function updateAssignment(req, res) {
  const item = await classroomAssignmentsService.updateAssignment(
    req.params.courseId,
    req.params.assignmentId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Assignment updated successfully.", item);
}

async function deleteAssignment(req, res) {
  const result = await classroomAssignmentsService.deleteAssignment(
    req.params.courseId,
    req.params.assignmentId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message);
}

async function submitAssignment(req, res) {
  const item = await classroomAssignmentsService.submitAssignment(
    req.params.courseId,
    req.params.assignmentId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Assignment submitted successfully.", item);
}

async function listAssignmentSubmissions(req, res) {
  const result = await classroomAssignmentsService.listAssignmentSubmissions(
    req.params.courseId,
    req.params.assignmentId,
    req.query,
    req.user
  );
  return ApiResponse.success(
    res,
    200,
    "Assignment submissions retrieved successfully.",
    result
  );
}

async function evaluateSubmission(req, res) {
  const item = await classroomAssignmentsService.evaluateSubmission(
    req.params.courseId,
    req.params.assignmentId,
    req.params.submissionId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Submission evaluated successfully.", item);
}

async function sendDeadlineReminder(req, res) {
  const result = await classroomAssignmentsService.sendDeadlineReminder(
    req.params.courseId,
    req.params.assignmentId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message, result);
}

async function listQuizzes(req, res) {
  const result = await classroomQuizzesService.listQuizzes(
    req.params.courseId,
    req.user
  );
  return ApiResponse.success(res, 200, "Course quizzes retrieved successfully.", result);
}

async function createQuiz(req, res) {
  const item = await classroomQuizzesService.createQuiz(
    req.params.courseId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 201, "Quiz created successfully.", item);
}

async function updateQuiz(req, res) {
  const item = await classroomQuizzesService.updateQuiz(
    req.params.courseId,
    req.params.quizId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Quiz updated successfully.", item);
}

async function deleteQuiz(req, res) {
  const result = await classroomQuizzesService.deleteQuiz(
    req.params.courseId,
    req.params.quizId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message);
}

async function startQuizAttempt(req, res) {
  const item = await classroomQuizzesService.startAttempt(
    req.params.courseId,
    req.params.quizId,
    req.user
  );
  return ApiResponse.success(res, 201, "Quiz attempt started.", item);
}

async function getQuizAttempt(req, res) {
  const item = await classroomQuizzesService.getAttempt(
    req.params.courseId,
    req.params.quizId,
    req.params.attemptId,
    req.user
  );
  return ApiResponse.success(res, 200, "Quiz attempt retrieved.", item);
}

async function saveQuizAttemptAnswer(req, res) {
  const item = await classroomQuizzesService.saveAttemptAnswer(
    req.params.courseId,
    req.params.quizId,
    req.params.attemptId,
    req.body,
    req.user
  );
  return ApiResponse.success(res, 200, "Answer saved.", item);
}

async function submitQuizAttempt(req, res) {
  const item = await classroomQuizzesService.submitAttempt(
    req.params.courseId,
    req.params.quizId,
    req.params.attemptId,
    req.user
  );
  return ApiResponse.success(res, 200, "Quiz submitted and evaluated.", item);
}

async function listQuizAttempts(req, res) {
  const result = await classroomQuizzesService.listQuizAttempts(
    req.params.courseId,
    req.params.quizId,
    req.user
  );
  return ApiResponse.success(res, 200, "Quiz attempts retrieved.", result);
}

async function sendQuizDeadlineReminder(req, res) {
  const result = await classroomQuizzesService.sendQuizDeadlineReminder(
    req.params.courseId,
    req.params.quizId,
    req.user
  );
  return ApiResponse.success(res, 200, result.message, result);
}

module.exports = {
  getCourseClassroom,
  createRecordedClass,
  updateRecordedClass,
  deleteRecordedClass,
  createPost,
  updatePost,
  deletePost,
  markPostAsRead,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  listDiscussions,
  createDiscussion,
  updateDiscussion,
  deleteDiscussion,
  createReply,
  updateReply,
  deleteReply,
  listAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  listAssignmentSubmissions,
  evaluateSubmission,
  sendDeadlineReminder,
  listQuizzes,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  startQuizAttempt,
  getQuizAttempt,
  saveQuizAttemptAnswer,
  submitQuizAttempt,
  listQuizAttempts,
  sendQuizDeadlineReminder,
};
