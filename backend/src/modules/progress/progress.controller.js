const progressService = require("./progress.service");
const progressValidation = require("./progress.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Get student progress for a course
 * GET /api/v1/progress/course/:courseId
 */
const getCourseProgress = asyncHandler(async (req, res) => {
  progressValidation.validateCourseId(req.params.courseId);
  const result = await progressService.getCourseProgress(req.user._id, req.params.courseId);
  return ApiResponse.success(res, 200, "Course progress retrieved successfully", result);
});

/**
 * Mark lesson progress (complete / incomplete)
 * POST /api/v1/progress/lesson/:lessonId
 */
const updateLessonProgress = asyncHandler(async (req, res) => {
  progressValidation.validateLessonId(req.params.lessonId);
  progressValidation.validateProgressUpdate(req.body);

  const completed = req.body.completed !== undefined ? req.body.completed : true;
  const result = await progressService.updateLessonProgress(
    req.user._id,
    req.params.lessonId,
    { completed }
  );

  return ApiResponse.success(res, 200, "Lesson progress updated successfully", result);
});

module.exports = {
  getCourseProgress,
  updateLessonProgress,
};

