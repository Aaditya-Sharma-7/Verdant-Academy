const express = require("express");
const analyticsController = require("./analytics.controller");
const authenticate = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");
const asyncHandler = require("../../utils/asyncHandler");

const router = express.Router();

router.use(authenticate);

// Student Learning Analytics
router.get(
  "/student",
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  asyncHandler(analyticsController.getStudentAnalytics)
);

// Instructor Course Analytics & Student Performance
router.get(
  "/instructor",
  authorize(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(analyticsController.getInstructorAnalytics)
);

router.get(
  "/instructor/courses/:courseId/students",
  authorize(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(analyticsController.listCourseStudents)
);

router.get(
  "/instructor/courses/:courseId/students/:studentId",
  authorize(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(analyticsController.getStudentPerformance)
);

// Admin Platform-Wide Analytics
router.get(
  "/admin",
  authorize(USER_ROLES.ADMIN),
  asyncHandler(analyticsController.getAdminAnalytics)
);

module.exports = router;
