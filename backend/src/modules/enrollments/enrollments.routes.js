const express = require("express");
const enrollmentsController = require("./enrollments.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const {
  authorize,
  requireRoleOr404,
} = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

// Instructor / Admin: All enrolled students across own courses (404 if not authenticated as instructor)
router.get(
  "/instructor/students",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  enrollmentsController.getInstructorEnrolledStudents
);

// All other enrollment routes require standard authentication
router.use(authenticate);

// Student: My learning dashboard
router.get(
  "/my-learning",
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  enrollmentsController.getMyEnrollments
);

// Student: Free course enrollment
router.post(
  "/free/:courseId",
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  enrollmentsController.enrollInFreeCourse
);

// Check enrollment status for course
router.get(
  "/course/:courseId",
  authorize(USER_ROLES.STUDENT, USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  enrollmentsController.getEnrollmentStatus
);

// Instructor / Admin: Course enrolled students
router.get(
  "/course/:courseId/students",
  authorize(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  enrollmentsController.getCourseEnrolledStudents
);


// Admin: Update enrollment status
router.patch(
  "/:enrollmentId/status",
  authorize(USER_ROLES.ADMIN),
  enrollmentsController.updateEnrollmentStatus
);

module.exports = router;

