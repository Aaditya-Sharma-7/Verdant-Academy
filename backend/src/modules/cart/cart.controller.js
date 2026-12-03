const cartService = require("./cart.service");
const cartValidation = require("./cart.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Get current student's cart
 * GET /api/v1/cart
 */
const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  return ApiResponse.success(res, 200, "Cart retrieved successfully", cart);
});

/**
 * Add course to cart
 * POST /api/v1/cart/items
 */
const addItemToCart = asyncHandler(async (req, res) => {
  cartValidation.validateAddToCart(req.body);
  const cart = await cartService.addItemToCart(req.user._id, req.body.courseId);
  return ApiResponse.success(res, 200, "Item added to cart successfully", cart);
});

/**
 * Remove course from cart
 * DELETE /api/v1/cart/items/:courseId
 */
const removeItemFromCart = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItemFromCart(req.user._id, req.params.courseId);
  return ApiResponse.success(res, 200, "Item removed from cart successfully", cart);
});

/**
 * Apply coupon to cart
 * POST /api/v1/cart/coupon
 */
const applyCouponToCart = asyncHandler(async (req, res) => {
  cartValidation.validateApplyCoupon(req.body);
  const cart = await cartService.applyCouponToCart(req.user._id, req.body.code);
  return ApiResponse.success(res, 200, "Coupon applied successfully", cart);
});

/**
 * Remove coupon from cart
 * DELETE /api/v1/cart/coupon
 */
const removeCouponFromCart = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCouponFromCart(req.user._id);
  return ApiResponse.success(res, 200, "Coupon removed successfully", cart);
});

/**
 * Clear cart
 * DELETE /api/v1/cart
 */
const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user._id);
  return ApiResponse.success(res, 200, "Cart cleared successfully", cart);
});

module.exports = {
  getCart,
  addItemToCart,
  removeItemFromCart,
  applyCouponToCart,
  removeCouponFromCart,
  clearCart,
};

