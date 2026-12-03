const paymentsService = require("./payments.service");
const paymentsValidation = require("./payments.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Client verification callback
 * POST /api/v1/payments/verify
 */
const verifyPayment = asyncHandler(async (req, res) => {
  paymentsValidation.validateVerifyPayment(req.body);
  const result = await paymentsService.verifyClientPayment(req.body, req.user);
  return ApiResponse.success(res, 200, result.message, result);
});

/**
 * Payment provider webhook
 * POST /api/v1/payments/webhook
 */
const handleWebhook = asyncHandler(async (req, res) => {
  paymentsValidation.validateWebhookPayload(req.body);

  const signature =
    req.headers["x-payment-signature"] ||
    req.headers["x-signature"] ||
    req.headers["x-razorpay-signature"] ||
    req.headers["stripe-signature"];

  const idempotencyHeader = req.headers["x-idempotency-key"] || null;

  const result = await paymentsService.handleWebhook(
    req.body,
    signature,
    idempotencyHeader
  );

  return ApiResponse.success(res, 200, result.message, result);
});

/**
 * Admin: List all payments
 * GET /api/v1/payments
 */
const listPayments = asyncHandler(async (req, res) => {
  const result = await paymentsService.listPayments(req.query);
  return ApiResponse.success(res, 200, "Payments retrieved successfully", result);
});

/**
 * Get payment by ID (Admin or owning student)
 * GET /api/v1/payments/:id
 */
const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await paymentsService.getPaymentById(req.params.id, req.user);
  return ApiResponse.success(res, 200, "Payment details retrieved successfully", payment);
});

module.exports = {
  verifyPayment,
  handleWebhook,
  listPayments,
  getPaymentById,
};

