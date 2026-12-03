const express = require("express");
const ordersController = require("./orders.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const {
  authorize,
  requireRoleOr404,
} = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Student / Checkout Routes
 */
router.post(
  "/checkout",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  ordersController.checkout
);

router.get(
  "/my-orders",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  ordersController.getMyOrders
);

/**
 * Admin: List all orders
 */
router.get(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  ordersController.listAllOrders
);

/**
 * Instructor: Real earnings and transactions (404 if not authenticated as instructor)
 */
router.get(
  "/instructor/earnings",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  ordersController.getInstructorEarnings
);

/**
 * Instructor: Payout history and balance (404 if not authenticated as instructor)
 */
router.get(
  "/instructor/payouts",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  ordersController.getInstructorPayouts
);

/**
 * Instructor: Request new payout (404 if not authenticated as instructor)
 */
router.post(
  "/instructor/payouts",
  requireRoleOr404(USER_ROLES.INSTRUCTOR, USER_ROLES.ADMIN),
  ordersController.requestInstructorPayout
);

/**
 * Single Order Detail (Student owner or Admin)
 */
router.get(
  "/:orderId",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  ordersController.getOrderById
);

/**
 * Admin: Refund order
 */
router.post(
  "/:orderId/refund",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  ordersController.refundOrder
);

module.exports = router;

