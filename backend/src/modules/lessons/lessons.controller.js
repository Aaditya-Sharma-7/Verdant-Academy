const lessonsService = require("./lessons.service");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Create a new lesson for a course
 * POST /api/v1/lessons/course/:courseId
 */
const createLesson = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const lesson = await lessonsService.createLesson(courseId, req.body, req.user);

  return ApiResponse.success(
    res,
    201,
    "Lesson created successfully",
    lesson
  );
});

/**
 * Get all lessons for a course (curriculum view)
 * GET /api/v1/lessons/course/:courseId
 */
const getCourseLessons = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const lessons = await lessonsService.getCourseLessons(courseId, req.user);

  return ApiResponse.success(
    res,
    200,
    "Course lessons retrieved successfully",
    lessons
  );
});

/**
 * Get single lesson detail
 * GET /api/v1/lessons/:lessonId
 */
const getLessonById = asyncHandler(async (req, res) => {
  const { lessonId } = req.params;
  const lesson = await lessonsService.getLessonById(lessonId, req.user);

  return ApiResponse.success(
    res,
    200,
    "Lesson details retrieved successfully",
    lesson
  );
});

/**
 * Update lesson
 * PUT /api/v1/lessons/:lessonId
 */
const updateLesson = asyncHandler(async (req, res) => {
  const { lessonId } = req.params;
  const lesson = await lessonsService.updateLesson(lessonId, req.body, req.user);

  return ApiResponse.success(
    res,
    200,
    "Lesson updated successfully",
    lesson
  );
});

/**
 * Delete lesson
 * DELETE /api/v1/lessons/:lessonId
 */
const deleteLesson = asyncHandler(async (req, res) => {
  const { lessonId } = req.params;
  const result = await lessonsService.deleteLesson(lessonId, req.user);

  return ApiResponse.success(
    res,
    200,
    "Lesson deleted successfully",
    result
  );
});

/**
 * Reorder lessons in a course
 * PATCH /api/v1/lessons/course/:courseId/reorder
 */
const reorderLessons = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const lessons = await lessonsService.reorderLessons(courseId, req.body, req.user);

  return ApiResponse.success(
    res,
    200,
    "Lessons reordered successfully",
    lessons
  );
});

module.exports = {
  createLesson,
  getCourseLessons,
  getLessonById,
  updateLesson,
  deleteLesson,
  reorderLessons,
};
