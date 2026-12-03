const express = require("express");
const lessonsController = require("./lessons.controller");
const {
  authenticate,
  optionalAuthenticate,
} = require("../../middleware/authenticate.middleware");
const { authorize, requireRoleOr404 } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Public & Enrolled Student Endpoints (with optional auth to detect enrolled/privileged viewer)
 */
// GET /api/v1/lessons/course/:courseId
router.get("/course/:courseId", optionalAuthenticate, lessonsController.getCourseLessons);

// GET /api/v1/lessons/:lessonId
router.get("/:lessonId", optionalAuthenticate, lessonsController.getLessonById);

/**
 * Instructor & Admin Management Endpoints (Returns 404 if not authenticated as Instructor or Admin)
 */
// POST /api/v1/lessons/course/:courseId
router.post(
  "/course/:courseId",
  requireRoleOr404(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  lessonsController.createLesson
);

// PUT /api/v1/lessons/:lessonId
router.put(
  "/:lessonId",
  requireRoleOr404(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  lessonsController.updateLesson
);

// DELETE /api/v1/lessons/:lessonId
router.delete(
  "/:lessonId",
  requireRoleOr404(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  lessonsController.deleteLesson
);

// PATCH /api/v1/lessons/course/:courseId/reorder
router.patch(
  "/course/:courseId/reorder",
  requireRoleOr404(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR),
  lessonsController.reorderLessons
);

module.exports = router;
