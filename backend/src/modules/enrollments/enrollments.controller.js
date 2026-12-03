const enrollmentsService = require("./enrollments.service");
const enrollmentsValidation = require("./enrollments.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Student: Get my enrolled courses
 * GET /api/v1/enrollments/my-learning
 */
const getMyEnrollments = asyncHandler(async (req, res) => {
  const result = await enrollmentsService.getMyEnrollments(req.user._id, req.query);
  return ApiResponse.success(res, 200, "Enrolled courses retrieved successfully", result);
});

/**
 * Student: Enroll in free course
 * POST /api/v1/enrollments/free/:courseId
 */
const enrollInFreeCourse = asyncHandler(async (req, res) => {
  enrollmentsValidation.validateCourseId(req.params.courseId);
  const result = await enrollmentsService.enrollInFreeCourse(req.user._id, req.params.courseId);
  return ApiResponse.success(res, 201, result.message, result);
});

/**
 * Check enrollment status for a course
 * GET /api/v1/enrollments/course/:courseId
 */
const getEnrollmentStatus = asyncHandler(async (req, res) => {
  enrollmentsValidation.validateCourseId(req.params.courseId);
  const result = await enrollmentsService.getEnrollmentStatus(req.user._id, req.params.courseId);
  return ApiResponse.success(res, 200, "Enrollment status retrieved", result);
});

/**
 * Instructor / Admin: List enrolled students for a course
 * GET /api/v1/enrollments/course/:courseId/students
 */
const getCourseEnrolledStudents = asyncHandler(async (req, res) => {
  enrollmentsValidation.validateCourseId(req.params.courseId);
  const result = await enrollmentsService.getCourseEnrolledStudents(
    req.params.courseId,
    req.user,
    req.query
  );
  return ApiResponse.success(res, 200, "Enrolled students retrieved successfully", result);
});

/**
 * Instructor / Admin: List all enrolled students for this instructor
 * GET /api/v1/enrollments/instructor/students
 */
const getInstructorEnrolledStudents = asyncHandler(async (req, res) => {
  const result = await enrollmentsService.getInstructorEnrolledStudents(
    req.user._id,
    req.query
  );
  return ApiResponse.success(res, 200, "Instructor enrolled students retrieved successfully", result);
});

/**
 * Admin: Update enrollment status
 * PATCH /api/v1/enrollments/:enrollmentId/status
 */
const updateEnrollmentStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  enrollmentsValidation.validateEnrollmentStatus(status);
  const enrollment = await enrollmentsService.updateEnrollmentStatus(
    req.params.enrollmentId,
    req.user,
    status
  );
  return ApiResponse.success(res, 200, "Enrollment status updated successfully", enrollment);
});

module.exports = {
  getMyEnrollments,
  enrollInFreeCourse,
  getEnrollmentStatus,
  getCourseEnrolledStudents,
  getInstructorEnrolledStudents,
  updateEnrollmentStatus,
};

