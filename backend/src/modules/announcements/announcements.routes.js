const express = require("express");
const announcementsController = require("./announcements.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize, requireRoleOr404 } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Public: Get published announcements
 */
router.get("/", announcementsController.getPublicAnnouncements);

/**
 * Admin: Management Endpoints
 */
router.get(
  "/admin/all",
  requireRoleOr404(USER_ROLES.ADMIN),
  announcementsController.listAllAnnouncements
);

router.post(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  announcementsController.createAnnouncement
);

router.put(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  announcementsController.updateAnnouncement
);

router.patch(
  "/:id/status",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  announcementsController.toggleStatus
);

router.delete(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  announcementsController.deleteAnnouncement
);

module.exports = router;

