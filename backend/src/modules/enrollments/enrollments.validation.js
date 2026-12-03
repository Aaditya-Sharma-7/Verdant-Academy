const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateCourseId(courseId) {
  if (!courseId) {
    throw ApiError.badRequest("courseId is required");
  }
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }
}

function validateEnrollmentStatus(status) {
  const allowed = ["active", "completed", "cancelled"];
  if (!status || !allowed.includes(status.toLowerCase())) {
    throw ApiError.badRequest(
      `Invalid status: '${status}'. Allowed values: ${allowed.join(", ")}`
    );
  }
}

module.exports = {
  validateCourseId,
  validateEnrollmentStatus,
};

