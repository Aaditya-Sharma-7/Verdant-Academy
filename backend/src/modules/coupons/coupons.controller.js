const couponsService = require("./coupons.service");
const couponsValidation = require("./coupons.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Validate coupon code and calculate discount
 * GET /api/v1/coupons/validate?code=SAGE20&amount=1000
 */
const validateCoupon = asyncHandler(async (req, res) => {
  const { code, amount } = req.query;
  const result = await couponsService.validateCoupon(code, amount ? Number(amount) : 0);

  return ApiResponse.success(res, 200, "Coupon is valid", result);
});

/**
 * Admin: List coupons
 * GET /api/v1/coupons
 */
const listCoupons = asyncHandler(async (req, res) => {
  const result = await couponsService.listCoupons(req.query);
  return ApiResponse.success(res, 200, "Coupons retrieved successfully", result);
});

/**
 * Admin: Get single coupon
 * GET /api/v1/coupons/:id
 */
const getCouponById = asyncHandler(async (req, res) => {
  const coupon = await couponsService.getCouponById(req.params.id);
  return ApiResponse.success(res, 200, "Coupon retrieved successfully", coupon);
});

/**
 * Admin: Create coupon
 * POST /api/v1/coupons
 */
const createCoupon = asyncHandler(async (req, res) => {
  couponsValidation.validateCreateCoupon(req.body);
  const coupon = await couponsService.createCoupon(req.body, req.user);
  return ApiResponse.success(res, 201, "Coupon created successfully", coupon);
});

/**
 * Admin: Update coupon
 * PUT /api/v1/coupons/:id
 */
const updateCoupon = asyncHandler(async (req, res) => {
  couponsValidation.validateUpdateCoupon(req.body);
  const coupon = await couponsService.updateCoupon(req.params.id, req.body);
  return ApiResponse.success(res, 200, "Coupon updated successfully", coupon);
});

/**
 * Admin: Delete coupon
 * DELETE /api/v1/coupons/:id
 */
const deleteCoupon = asyncHandler(async (req, res) => {
  const result = await couponsService.deleteCoupon(req.params.id);
  return ApiResponse.success(res, 200, "Coupon deleted successfully", result);
});

module.exports = {
  validateCoupon,
  listCoupons,
  getCouponById,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};

