const express = require("express");
const paymentsController = require("./payments.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Payment Provider Webhook (Requires HMAC signature verification, not user session)
 * POST /api/v1/payments/webhook
 */
router.post("/webhook", paymentsController.handleWebhook);

/**
 * Client Payment Verification (Student or Admin)
 * POST /api/v1/payments/verify
 */
router.post(
  "/verify",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  paymentsController.verifyPayment
);

/**
 * Admin: List all payments
 * GET /api/v1/payments
 */
router.get(
  "/",
  authenticate,
  authorize(USER_ROLES.ADMIN),
  paymentsController.listPayments
);

/**
 * Payment Detail (Admin or owning student)
 * GET /api/v1/payments/:id
 */
router.get(
  "/:id",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  paymentsController.getPaymentById
);

module.exports = router;

