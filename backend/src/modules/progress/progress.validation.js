const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateLessonId(lessonId) {
  if (!lessonId) {
    throw ApiError.badRequest("lessonId is required");
  }
  if (!mongoose.Types.ObjectId.isValid(lessonId)) {
    throw ApiError.badRequest(`Invalid lesson ID format: '${lessonId}'`);
  }
}

function validateCourseId(courseId) {
  if (!courseId) {
    throw ApiError.badRequest("courseId is required");
  }
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }
}

function validateProgressUpdate(data) {
  const { completed } = data;
  if (completed !== undefined && typeof completed !== "boolean") {
    throw ApiError.badRequest("completed must be a boolean");
  }
}

module.exports = {
  validateLessonId,
  validateCourseId,
  validateProgressUpdate,
};

