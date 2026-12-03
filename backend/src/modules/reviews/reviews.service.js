const mongoose = require("mongoose");
const Review = require("../../models/Review.model");
const Course = require("../../models/Course.model");
const Enrollment = require("../../models/Enrollment.model");
const ApiError = require("../../utils/apiError");
const { USER_ROLES } = require("../../config/constants.config");
const { formatPaginationMeta } = require("../../utils/pagination");

function validateReviewId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid review ID format: '${id}'`);
  }
}

/**
 * Create a new review (Eligible enrolled students only)
 */
async function createReview(studentId, courseId, { rating, comment }) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found");
  }

  // CRITICAL RULE: Reviews must be limited to eligible enrolled students
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw ApiError.badRequest("You must be actively enrolled in this course to leave a review");
  }

  // Prevent duplicate reviews by the same student for the same course
  const existingReview = await Review.findOne({
    student: studentId,
    course: courseId,
  });

  if (existingReview) {
    throw ApiError.conflict("You have already reviewed this course. You may edit your existing review.");
  }

  const review = new Review({
    course: courseId,
    student: studentId,
    rating,
    comment: comment.trim(),
    status: "published",
  });

  await review.save();

  // Recalculate Course aggregate rating
  await Review.recalculateCourseRating(courseId);

  await review.populate("student", "name email avatar");

  return review;
}

/**
 * Public: Get published reviews for a course
 */
async function getCourseReviews(courseId, { page = 1, limit = 10 } = {}) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const query = { course: courseId, status: "published" };

  const [total, reviews] = await Promise.all([
    Review.countDocuments(query),
    Review.find(query)
      .populate("student", "name avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    reviews,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Student: Update own review
 */
async function updateMyReview(reviewId, studentId, { rating, comment }) {
  validateReviewId(reviewId);

  const review = await Review.findById(reviewId);
  if (!review) {
    throw ApiError.notFound("Review not found");
  }

  // Prevent editing another user's review
  if (review.student.toString() !== studentId.toString()) {
    throw ApiError.forbidden("You do not have permission to edit this review");
  }

  if (rating !== undefined) review.rating = rating;
  if (comment !== undefined) review.comment = comment.trim();

  await review.save();

  // Recalculate Course aggregate rating
  await Review.recalculateCourseRating(review.course);

  await review.populate("student", "name avatar");
  return review;
}

/**
 * Student or Admin: Delete review
 */
async function deleteReview(reviewId, currentUser) {
  validateReviewId(reviewId);

  const review = await Review.findById(reviewId);
  if (!review) {
    throw ApiError.notFound("Review not found");
  }

  // Prevent deleting another user's review unless Admin
  if (
    currentUser.role !== USER_ROLES.ADMIN &&
    review.student.toString() !== currentUser._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to delete this review");
  }

  const courseId = review.course;
  await Review.findByIdAndDelete(reviewId);

  // Recalculate Course aggregate rating
  await Review.recalculateCourseRating(courseId);

  return { message: "Review deleted successfully" };
}

/**
 * Admin: Moderate review (publish / hide)
 */
async function moderateReview(reviewId, adminUser, status) {
  validateReviewId(reviewId);

  const review = await Review.findById(reviewId);
  if (!review) {
    throw ApiError.notFound("Review not found");
  }

  review.status = status.toLowerCase();
  await review.save();

  // Recalculate Course aggregate rating
  await Review.recalculateCourseRating(review.course);

  return review;
}

/**
 * Admin: List all reviews across the platform
 */
async function listAllReviews(adminUser, { status = "", search = "", page = 1, limit = 20 } = {}) {
  const query = {};

  if (status && ["published", "hidden"].includes(status.toLowerCase())) {
    query.status = status.toLowerCase();
  }

  if (search && search.trim()) {
    query.comment = { $regex: search.trim(), $options: "i" };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, reviews] = await Promise.all([
    Review.countDocuments(query),
    Review.find(query)
      .populate("student", "name email")
      .populate("course", "title slug")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    reviews,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Instructor: Get all student reviews on instructor's courses
 */
async function getInstructorReviews(instructorId, { search = "", courseId = "", replyFilter = "all", page = 1, limit = 50 } = {}) {
  const courseQuery = { instructor: instructorId };
  if (courseId && mongoose.Types.ObjectId.isValid(courseId)) {
    courseQuery._id = courseId;
  }
  const courses = await Course.find(courseQuery, "_id title slug").lean();
  const courseIds = courses.map((c) => c._id);

  if (courseIds.length === 0) {
    return {
      reviews: [],
      courses: [],
      pagination: formatPaginationMeta(0, page, limit),
    };
  }

  const reviewQuery = { course: { $in: courseIds } };

  if (replyFilter === "unreplied") {
    reviewQuery.$or = [
      { instructorReply: { $exists: false } },
      { "instructorReply.text": null },
      { "instructorReply.text": "" },
    ];
  } else if (replyFilter === "replied") {
    reviewQuery["instructorReply.text"] = { $nin: [null, ""] };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [total, reviewDocs] = await Promise.all([
    Review.countDocuments(reviewQuery),
    Review.find(reviewQuery)
      .populate("student", "name email avatar")
      .populate("course", "title slug")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  let mappedReviews = reviewDocs.map((r) => ({
    id: r._id.toString(),
    courseId: r.course?._id ? r.course._id.toString() : "",
    courseTitle: r.course?.title || "Course",
    studentName: r.student?.name || "Student",
    studentAvatar: r.student?.avatar || "/students/student-1.svg",
    rating: r.rating || 5,
    comment: r.comment || "",
    date: r.createdAt
      ? new Date(r.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "",
    reply: r.instructorReply?.text || null,
    repliedAt: r.instructorReply?.repliedAt
      ? new Date(r.instructorReply.repliedAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : null,
  }));

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    mappedReviews = mappedReviews.filter(
      (rev) =>
        rev.studentName.toLowerCase().includes(q) ||
        rev.courseTitle.toLowerCase().includes(q) ||
        rev.comment.toLowerCase().includes(q)
    );
  }

  return {
    reviews: mappedReviews,
    courses: courses.map((c) => ({ id: c._id.toString(), title: c.title })),
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Instructor: Reply to a review on an owned course
 */
async function replyToReview(instructorId, reviewId, text) {
  validateReviewId(reviewId);

  const review = await Review.findById(reviewId).populate("course", "instructor title");
  if (!review) {
    throw ApiError.notFound("Review not found");
  }

  if (
    !review.course ||
    review.course.instructor.toString() !== instructorId.toString()
  ) {
    throw ApiError.forbidden("You can only reply to reviews on your own courses");
  }

  review.instructorReply = {
    text: text.trim(),
    repliedAt: new Date(),
  };

  await review.save();

  return {
    id: review._id.toString(),
    reply: review.instructorReply.text,
    repliedAt: new Date(review.instructorReply.repliedAt).toLocaleDateString(
      "en-US",
      { month: "short", day: "numeric", year: "numeric" }
    ),
  };
}

module.exports = {
  createReview,
  getCourseReviews,
  updateMyReview,
  deleteReview,
  moderateReview,
  listAllReviews,
  getInstructorReviews,
  replyToReview,
};

