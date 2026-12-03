const express = require("express");
const mongoose = require("mongoose");
const adminController = require("./admin.controller");
const {
  validateProvisionInstructor,
  validateUpdateUserStatus,
  validateUpdateUserByAdmin,
  validateListUsers,
} = require("./admin.validation");
const validate = require("../../middleware/validate.middleware");
const authenticate = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");
const asyncHandler = require("../../utils/asyncHandler");
const ApiError = require("../../utils/apiError");

const router = express.Router();

/**
 * Middleware: Validate MongoDB ObjectId parameter
 */
function validateObjectIdParam(paramName = "id") {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest(`Invalid ID format: '${id}'.`));
    }
    next();
  };
}

const authController = require("../auth/auth.controller");
const authValidation = require("../auth/auth.validation");

// 1. Public admin login endpoint: POST /api/v1/admin/login
router.post(
  "/login",
  validate(authValidation.validateLogin, "body"),
  asyncHandler(authController.login)
);

// 2. Guard all other Admin routes:
// If unauthenticated or user is not an Admin, return 404 Not Found (obscure admin endpoints)
router.use((req, res, next) => {
  authenticate(req, res, (err) => {
    if (err || !req.user || req.user.role !== USER_ROLES.ADMIN) {
      return next(ApiError.notFound(`Route '${req.originalUrl}' not found.`));
    }
    next();
  });
});

/**
 * User Management Endpoints
 */

// List/search/filter/paginate users
router.get(
  "/users",
  validate(validateListUsers, "query"),
  asyncHandler(adminController.listUsers)
);

// View single user
router.get(
  "/users/:id",
  validateObjectIdParam("id"),
  asyncHandler(adminController.getUserById)
);

// Update user details by Admin
router.patch(
  "/users/:id",
  validateObjectIdParam("id"),
  validate(validateUpdateUserByAdmin, "body"),
  asyncHandler(adminController.updateUser)
);

// Provision new Instructor account
router.post(
  "/instructors",
  validate(validateProvisionInstructor, "body"),
  asyncHandler(adminController.provisionInstructor)
);

// Update account status (active, suspended, deactivated)
router.patch(
  "/users/:id/status",
  validateObjectIdParam("id"),
  validate(validateUpdateUserStatus, "body"),
  asyncHandler(adminController.updateUserStatus)
);

// Revoke active sessions for a user
router.post(
  "/users/:id/revoke-sessions",
  validateObjectIdParam("id"),
  asyncHandler(adminController.revokeUserSessions)
);

/**
 * Instructor Application Management Endpoints
 */
const instructorApplicationsController = require("../instructorApplications/instructorApplications.controller");
const {
  validateReviewApplication,
  validateApproveApplication,
} = require("../instructorApplications/instructorApplications.validation");

router.get(
  "/instructor-applications",
  asyncHandler(instructorApplicationsController.listApplications)
);

router.get(
  "/instructor-applications/:id",
  validateObjectIdParam("id"),
  asyncHandler(instructorApplicationsController.getApplicationById)
);

router.patch(
  "/instructor-applications/:id/approve",
  validateObjectIdParam("id"),
  validate(validateApproveApplication, "body"),
  asyncHandler(instructorApplicationsController.approveApplication)
);

router.patch(
  "/instructor-applications/:id/reject",
  validateObjectIdParam("id"),
  validate(validateReviewApplication, "body"),
  asyncHandler(instructorApplicationsController.rejectApplication)
);

/**
 * Audit Logging Endpoints
 */

// Retrieve paginated activity logs
router.get("/activity-logs", asyncHandler(adminController.getActivityLogs));

module.exports = router;

