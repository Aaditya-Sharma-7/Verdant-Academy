const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateReviewId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid review ID format: '${id}'`);
  }
}

function validateCourseId(courseId) {
  if (!courseId || !mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }
}

function validateCreateReview(data) {
  const errors = [];
  const { rating, comment } = data;

  if (rating === undefined || rating === null || typeof rating !== "number") {
    errors.push("Rating is required and must be a number");
  } else if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push("Rating must be an integer between 1 and 5");
  }

  if (!comment || typeof comment !== "string" || comment.trim().length < 5) {
    errors.push("Review comment is required and must be at least 5 characters");
  } else if (comment.trim().length > 1000) {
    errors.push("Review comment cannot exceed 1000 characters");
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Review validation failed", errors);
  }
}

function validateUpdateReview(data) {
  const errors = [];
  const { rating, comment } = data;

  if (rating !== undefined) {
    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      errors.push("Rating must be an integer between 1 and 5");
    }
  }

  if (comment !== undefined) {
    if (typeof comment !== "string" || comment.trim().length < 5) {
      errors.push("Review comment must be at least 5 characters");
    } else if (comment.trim().length > 1000) {
      errors.push("Review comment cannot exceed 1000 characters");
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Review update validation failed", errors);
  }
}

function validateModerateReview(data) {
  const { status } = data;
  const allowed = ["published", "hidden"];
  if (!status || !allowed.includes(status.toLowerCase())) {
    throw ApiError.badRequest(`Status must be either 'published' or 'hidden'`);
  }
}

module.exports = {
  validateReviewId,
  validateCourseId,
  validateCreateReview,
  validateUpdateReview,
  validateModerateReview,
};

