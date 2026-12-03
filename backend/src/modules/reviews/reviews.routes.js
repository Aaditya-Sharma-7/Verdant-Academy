const express = require("express");
const reviewsController = require("./reviews.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const {
  authorize,
  requireRoleOr404,
} = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Public: Get reviews for a course
 */
router.get("/course/:courseId", reviewsController.getCourseReviews);

/**
 * Student: Post review for enrolled course
 */
router.post(
  "/course/:courseId",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  reviewsController.createReview
);

/**
 * Instructor: Get all student reviews on own courses (404 if not authenticated as instructor)
 */
router.get(
  "/instructor/reviews",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  reviewsController.getInstructorReviews
);

/**
 * Instructor: Reply to student review (404 if not authenticated as instructor)
 */
router.post(
  "/instructor/reviews/:reviewId/reply",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  reviewsController.replyToReview
);

/**
 * Student: Update own review
 */
router.put(
  "/:reviewId",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  reviewsController.updateMyReview
);

/**
 * Student (own review) or Admin: Delete review
 */
router.delete(
  "/:reviewId",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  reviewsController.deleteReview
);

/**
 * Admin: Moderate review (publish / hide)
 */
router.patch(
  "/:reviewId/moderate",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  reviewsController.moderateReview
);

/**
 * Admin: List all reviews
 */
router.get(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  reviewsController.listAllReviews
);

module.exports = router;

