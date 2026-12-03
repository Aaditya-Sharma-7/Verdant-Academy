const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

/**
 * Validate checkout request
 */
function validateCheckout(data) {
  const errors = [];
  const { paymentMethod, couponCode, courseIds } = data;

  if (paymentMethod !== undefined) {
    if (typeof paymentMethod !== "string" || paymentMethod.trim().length === 0) {
      errors.push("paymentMethod must be a non-empty string");
    }
  }

  if (couponCode !== undefined && couponCode !== null) {
    if (typeof couponCode !== "string" || couponCode.trim().length === 0) {
      errors.push("couponCode must be a non-empty string");
    }
  }

  if (courseIds !== undefined) {
    if (!Array.isArray(courseIds) || courseIds.length === 0) {
      errors.push("courseIds must be a non-empty array of course IDs when provided");
    } else {
      for (const id of courseIds) {
        if (!id || typeof id !== "string" || id.trim().length === 0) {
          errors.push(`Invalid course ID format: '${id}'`);
          break;
        }
      }
    }
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Checkout validation failed", errors);
  }
}

/**
 * Validate refund request
 */
function validateRefund(data) {
  const { reason } = data;
  if (reason !== undefined && typeof reason !== "string") {
    throw ApiError.badRequest("Refund reason must be a string");
  }
}

module.exports = {
  validateCheckout,
  validateRefund,
};

