const express = require("express");
const bannersController = require("./banners.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Public: Get active banners
 */
router.get("/", bannersController.getActiveBanners);

/**
 * Admin: Management Endpoints
 */
router.get(
  "/admin/all",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  bannersController.listAllBanners
);

router.post(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  bannersController.createBanner
);

router.put(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  bannersController.updateBanner
);

router.patch(
  "/:id/status",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  bannersController.toggleStatus
);

router.delete(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  bannersController.deleteBanner
);

module.exports = router;

