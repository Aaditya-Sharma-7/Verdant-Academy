const express = require("express");
const mongoose = require("mongoose");
const instructorApplicationsController = require("./instructorApplications.controller");
const {
  validateSubmitApplication,
  validateReviewApplication,
  validateApproveApplication,
} = require("./instructorApplications.validation");
const validate = require("../../middleware/validate.middleware");
const authenticate = require("../../middleware/authenticate.middleware");
const { optionalAuthenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");
const asyncHandler = require("../../utils/asyncHandler");
const ApiError = require("../../utils/apiError");

const router = express.Router();

function validateObjectIdParam(paramName = "id") {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(ApiError.badRequest(`Invalid ID format: '${id}'.`));
    }
    next();
  };
}

/**
 * 1. Public / Authenticated Application Submission
 * POST /api/v1/instructor-applications
 */
router.post(
  "/",
  optionalAuthenticate,
  validate(validateSubmitApplication, "body"),
  asyncHandler(instructorApplicationsController.submitApplication)
);

/**
 * 2. Admin Management Endpoints
 */
router.get(
  "/admin",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(instructorApplicationsController.listApplications)
);

router.get(
  "/admin/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateObjectIdParam("id"),
  asyncHandler(instructorApplicationsController.getApplicationById)
);

router.patch(
  "/admin/:id/approve",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateObjectIdParam("id"),
  validate(validateApproveApplication, "body"),
  asyncHandler(instructorApplicationsController.approveApplication)
);

router.patch(
  "/admin/:id/reject",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validateObjectIdParam("id"),
  validate(validateReviewApplication, "body"),
  asyncHandler(instructorApplicationsController.rejectApplication)
);

module.exports = router;

