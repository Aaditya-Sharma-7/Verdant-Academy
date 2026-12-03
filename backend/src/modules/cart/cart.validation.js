const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateAddToCart(data) {
  const { courseId } = data;
  if (!courseId || typeof courseId !== "string" || courseId.trim().length === 0) {
    throw ApiError.badRequest("courseId is required");
  }
}

function validateApplyCoupon(data) {
  const { code } = data;
  if (!code || typeof code !== "string" || code.trim().length === 0) {
    throw ApiError.badRequest("Coupon code is required");
  }
}

module.exports = {
  validateAddToCart,
  validateApplyCoupon,
};

