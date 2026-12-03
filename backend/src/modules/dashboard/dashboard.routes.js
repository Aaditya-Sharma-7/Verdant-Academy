const express = require("express");
const dashboardController = require("./dashboard.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const {
  authorize,
  requireRoleOr404,
} = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const ApiError = require("../../utils/apiError");

const router = express.Router();

// Admin dashboard summary: return 404 if not authenticated as admin
router.get(
  "/admin",
  requireRoleOr404(USER_ROLES.ADMIN),
  dashboardController.getAdminDashboard
);

// Instructor analytics summary: return 404 if not authenticated as instructor
router.get(
  "/instructor/analytics",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  dashboardController.getInstructorAnalytics
);

// Instructor dashboard summary: return 404 if not authenticated as instructor
router.get(
  "/instructor",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  dashboardController.getInstructorDashboard
);

router.use(authenticate);

// Student dashboard summary
router.get(
  "/student",
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  dashboardController.getStudentDashboard
);

module.exports = router;

