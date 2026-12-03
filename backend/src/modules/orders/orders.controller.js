const ordersService = require("./orders.service");
const ordersValidation = require("./orders.validation");
const paymentsService = require("../payments/payments.service");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Checkout active cart or specified courses
 * POST /api/v1/orders/checkout
 */
const checkout = asyncHandler(async (req, res) => {
  ordersValidation.validateCheckout(req.body);
  const result = await ordersService.checkout(req.user._id, req.body);
  return ApiResponse.success(res, 201, "Order initiated successfully", result);
});

/**
 * Get current student's orders
 * GET /api/v1/orders/my-orders
 */
const getMyOrders = asyncHandler(async (req, res) => {
  const result = await ordersService.getMyOrders(req.user._id, req.query);
  return ApiResponse.success(res, 200, "Orders retrieved successfully", result);
});

/**
 * Get order by ID (Student owner or Admin)
 * GET /api/v1/orders/:orderId
 */
const getOrderById = asyncHandler(async (req, res) => {
  const order = await ordersService.getOrderById(req.params.orderId, req.user);
  return ApiResponse.success(res, 200, "Order details retrieved successfully", order);
});

/**
 * Admin: List all orders
 * GET /api/v1/orders
 */
const listAllOrders = asyncHandler(async (req, res) => {
  const result = await ordersService.listAllOrders(req.query);
  return ApiResponse.success(res, 200, "All orders retrieved successfully", result);
});

/**
 * Admin: Refund order
 * POST /api/v1/orders/:orderId/refund
 */
const refundOrder = asyncHandler(async (req, res) => {
  ordersValidation.validateRefund(req.body);
  const result = await paymentsService.refundOrder(
    req.params.orderId,
    req.user,
    req.body.reason
  );
  return ApiResponse.success(res, 200, "Order refunded successfully", result);
});

/**
 * Instructor: Get real earnings and transactions
 * GET /api/v1/orders/instructor/earnings
 */
const getInstructorEarnings = asyncHandler(async (req, res) => {
  const result = await ordersService.getInstructorEarnings(req.user._id, req.query);
  return ApiResponse.success(res, 200, "Instructor earnings retrieved successfully", result);
});

/**
 * Instructor: Get payouts history and balance
 * GET /api/v1/orders/instructor/payouts
 */
const getInstructorPayouts = asyncHandler(async (req, res) => {
  const result = await ordersService.getInstructorPayouts(req.user._id, req.query);
  return ApiResponse.success(res, 200, "Instructor payouts retrieved successfully", result);
});

/**
 * Instructor: Request new payout
 * POST /api/v1/orders/instructor/payouts
 */
const requestInstructorPayout = asyncHandler(async (req, res) => {
  const result = await ordersService.requestInstructorPayout(req.user._id, req.body);
  return ApiResponse.success(res, 201, "Payout requested successfully", result);
});

module.exports = {
  checkout,
  getMyOrders,
  getOrderById,
  listAllOrders,
  refundOrder,
  getInstructorEarnings,
  getInstructorPayouts,
  requestInstructorPayout,
};

