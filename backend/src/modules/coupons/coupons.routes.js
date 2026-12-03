const express = require("express");
const couponsController = require("./coupons.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Public / Student: Validate coupon code
 * GET /api/v1/coupons/validate?code=...&amount=...
 */
router.get("/validate", couponsController.validateCoupon);

/**
 * Admin Only: CRUD coupon management
 */
router.get(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  couponsController.listCoupons
);

router.post(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  couponsController.createCoupon
);

router.get(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  couponsController.getCouponById
);

router.put(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  couponsController.updateCoupon
);

router.delete(
  "/:id",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  couponsController.deleteCoupon
);

module.exports = router;

