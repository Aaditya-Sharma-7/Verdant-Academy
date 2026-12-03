const express = require("express");
const coursesController = require("./courses.controller");
const {
  validateCreateCourse,
  validateUpdateCourse,
  validateRejectCourse,
} = require("./courses.validation");
const validate = require("../../middleware/validate.middleware");
const authenticate = require("../../middleware/authenticate.middleware");
const { optionalAuthenticate } = require("../../middleware/authenticate.middleware");
const {
  authorize,
  requireRoleOr404,
} = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");
const asyncHandler = require("../../utils/asyncHandler");

const router = express.Router();

/**
 * 1. Public Courses Catalog
 */
router.get("/", asyncHandler(coursesController.getPublicCourses));

/**
 * 2. Instructor Specific Endpoints (Must be declared before :slugOrId)
 */
router.get(
  "/instructor/my-courses",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(coursesController.getInstructorCourses)
);

router.post(
  "/",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  validate(validateCreateCourse),
  asyncHandler(coursesController.createCourse)
);

router.get(
  "/instructor/:id",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(coursesController.getInstructorCourseById)
);

router.put(
  "/instructor/:id",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  validate(validateUpdateCourse),
  asyncHandler(coursesController.updateCourse)
);

router.patch(
  "/instructor/:id/submit",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(coursesController.submitCourseForApproval)
);

router.delete(
  "/instructor/:id",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  asyncHandler(coursesController.deleteInstructorCourse)
);

/**
 * 3. Admin Specific Endpoints (Must be declared before :slugOrId)
 */
router.get(
  "/admin/all",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(coursesController.getAllCoursesAdmin)
);

router.patch(
  "/admin/:id/approve",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(coursesController.approveCourse)
);

router.patch(
  "/admin/:id/dates",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(coursesController.updateCourseDates)
);

router.patch(
  "/admin/:id/reject",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  validate(validateRejectCourse),
  asyncHandler(coursesController.rejectCourse)
);

router.patch(
  "/admin/:id/publish",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(coursesController.publishCourse)
);

router.patch(
  "/admin/:id/unpublish",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(coursesController.unpublishCourse)
);

router.delete(
  "/admin/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  asyncHandler(coursesController.deleteCourseAdmin)
);

/**
 * 4. Course Details by Slug or ID (Public, with optional auth for drafts)
 */
router.get("/:slugOrId", optionalAuthenticate, asyncHandler(coursesController.getCourseBySlugOrId));

module.exports = router;

