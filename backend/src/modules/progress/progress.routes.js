const express = require("express");
const progressController = require("./progress.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

// Progress endpoints require student or admin authentication
router.use(authenticate, authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN));

router.get("/course/:courseId", progressController.getCourseProgress);
router.post("/lesson/:lessonId", progressController.updateLessonProgress);

module.exports = router;

