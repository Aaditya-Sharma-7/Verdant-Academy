const reviewsService = require("./reviews.service");
const reviewsValidation = require("./reviews.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Public: Get reviews for a course
 * GET /api/v1/reviews/course/:courseId
 */
const getCourseReviews = asyncHandler(async (req, res) => {
  reviewsValidation.validateCourseId(req.params.courseId);
  const result = await reviewsService.getCourseReviews(req.params.courseId, req.query);
  return ApiResponse.success(res, 200, "Reviews retrieved successfully", result);
});

/**
 * Student: Create review for enrolled course
 * POST /api/v1/reviews/course/:courseId
 */
const createReview = asyncHandler(async (req, res) => {
  reviewsValidation.validateCourseId(req.params.courseId);
  reviewsValidation.validateCreateReview(req.body);
  const review = await reviewsService.createReview(req.user._id, req.params.courseId, req.body);
  return ApiResponse.success(res, 201, "Review created successfully", review);
});

/**
 * Student: Update own review
 * PUT /api/v1/reviews/:reviewId
 */
const updateMyReview = asyncHandler(async (req, res) => {
  reviewsValidation.validateReviewId(req.params.reviewId);
  reviewsValidation.validateUpdateReview(req.body);
  const review = await reviewsService.updateMyReview(req.params.reviewId, req.user._id, req.body);
  return ApiResponse.success(res, 200, "Review updated successfully", review);
});

/**
 * Student or Admin: Delete review
 * DELETE /api/v1/reviews/:reviewId
 */
const deleteReview = asyncHandler(async (req, res) => {
  reviewsValidation.validateReviewId(req.params.reviewId);
  const result = await reviewsService.deleteReview(req.params.reviewId, req.user);
  return ApiResponse.success(res, 200, result.message, null);
});

/**
 * Admin: Moderate review
 * PATCH /api/v1/reviews/:reviewId/moderate
 */
const moderateReview = asyncHandler(async (req, res) => {
  reviewsValidation.validateReviewId(req.params.reviewId);
  reviewsValidation.validateModerateReview(req.body);
  const review = await reviewsService.moderateReview(
    req.params.reviewId,
    req.user,
    req.body.status
  );
  return ApiResponse.success(res, 200, "Review moderated successfully", review);
});

/**
 * Admin: List all reviews
 * GET /api/v1/reviews
 */
const listAllReviews = asyncHandler(async (req, res) => {
  const result = await reviewsService.listAllReviews(req.user, req.query);
  return ApiResponse.success(res, 200, "All reviews retrieved successfully", result);
});

/**
 * Instructor: Get all student reviews on instructor courses
 * GET /api/v1/reviews/instructor/reviews
 */
const getInstructorReviews = asyncHandler(async (req, res) => {
  const result = await reviewsService.getInstructorReviews(req.user._id, req.query);
  return ApiResponse.success(res, 200, "Instructor reviews retrieved successfully", result);
});

/**
 * Instructor: Reply to a student review
 * POST /api/v1/reviews/instructor/reviews/:reviewId/reply
 */
const replyToReview = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    return ApiResponse.error(res, 400, "Reply text cannot be empty");
  }
  const result = await reviewsService.replyToReview(req.user._id, req.params.reviewId, text);
  return ApiResponse.success(res, 200, "Reply submitted successfully", result);
});

module.exports = {
  getCourseReviews,
  createReview,
  updateMyReview,
  deleteReview,
  moderateReview,
  listAllReviews,
  getInstructorReviews,
  replyToReview,
};

