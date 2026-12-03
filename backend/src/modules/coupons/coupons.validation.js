const ApiError = require("../../utils/apiError");

/**
 * Validate coupon creation payload
 */
function validateCreateCoupon(data) {
  const errors = [];
  const {
    code,
    discountType,
    discountValue,
    minCartAmount,
    usageLimit,
    validFrom,
    validUntil,
    description,
    isActive,
  } = data;

  if (!code || typeof code !== "string" || code.trim().length < 2) {
    errors.push("Coupon code is required and must be at least 2 characters");
  } else if (code.trim().length > 30) {
    errors.push("Coupon code cannot exceed 30 characters");
  } else if (!/^[A-Za-z0-9_-]+$/.test(code.trim())) {
    errors.push("Coupon code can only contain letters, numbers, underscores, and hyphens");
  }

  if (discountType && !["percentage", "fixed"].includes(discountType)) {
    errors.push("discountType must be either 'percentage' or 'fixed'");
  }

  const effectiveType = discountType || "percentage";
  if (discountValue === undefined || discountValue === null || typeof discountValue !== "number") {
    errors.push("discountValue is required and must be a number");
  } else if (discountValue < 0) {
    errors.push("discountValue cannot be negative");
  } else if (effectiveType === "percentage" && discountValue > 100) {
    errors.push("Percentage discount cannot exceed 100%");
  }

  if (minCartAmount !== undefined && (typeof minCartAmount !== "number" || minCartAmount < 0)) {
    errors.push("minCartAmount must be a non-negative number");
  }

  if (usageLimit !== undefined && (typeof usageLimit !== "number" || usageLimit < 0)) {
    errors.push("usageLimit must be a non-negative number");
  }

  let fromDate = null;
  let untilDate = null;

  if (validFrom) {
    fromDate = new Date(validFrom);
    if (isNaN(fromDate.getTime())) {
      errors.push("validFrom must be a valid date");
    }
  }

  if (validUntil) {
    untilDate = new Date(validUntil);
    if (isNaN(untilDate.getTime())) {
      errors.push("validUntil must be a valid date");
    }
  }

  if (fromDate && untilDate && untilDate < fromDate) {
    errors.push("validUntil cannot be earlier than validFrom");
  }

  if (description && typeof description === "string" && description.length > 250) {
    errors.push("description cannot exceed 250 characters");
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    errors.push("isActive must be a boolean");
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Coupon validation failed", errors);
  }
}

/**
 * Validate coupon update payload
 */
function validateUpdateCoupon(data) {
  const errors = [];
  const {
    code,
    discountType,
    discountValue,
    minCartAmount,
    usageLimit,
    validFrom,
    validUntil,
    description,
    isActive,
  } = data;

  if (code !== undefined) {
    if (typeof code !== "string" || code.trim().length < 2) {
      errors.push("Coupon code must be at least 2 characters");
    } else if (code.trim().length > 30) {
      errors.push("Coupon code cannot exceed 30 characters");
    } else if (!/^[A-Za-z0-9_-]+$/.test(code.trim())) {
      errors.push("Coupon code can only contain letters, numbers, underscores, and hyphens");
    }
  }

  if (discountType !== undefined && !["percentage", "fixed"].includes(discountType)) {
    errors.push("discountType must be either 'percentage' or 'fixed'");
  }

  if (discountValue !== undefined) {
    if (typeof discountValue !== "number" || discountValue < 0) {
      errors.push("discountValue must be a non-negative number");
    } else if (discountType === "percentage" && discountValue > 100) {
      errors.push("Percentage discount cannot exceed 100%");
    }
  }

  if (minCartAmount !== undefined && (typeof minCartAmount !== "number" || minCartAmount < 0)) {
    errors.push("minCartAmount must be a non-negative number");
  }

  if (usageLimit !== undefined && (typeof usageLimit !== "number" || usageLimit < 0)) {
    errors.push("usageLimit must be a non-negative number");
  }

  let fromDate = null;
  let untilDate = null;

  if (validFrom !== undefined && validFrom !== null) {
    fromDate = new Date(validFrom);
    if (isNaN(fromDate.getTime())) {
      errors.push("validFrom must be a valid date");
    }
  }

  if (validUntil !== undefined && validUntil !== null) {
    untilDate = new Date(validUntil);
    if (isNaN(untilDate.getTime())) {
      errors.push("validUntil must be a valid date");
    }
  }

  if (fromDate && untilDate && untilDate < fromDate) {
    errors.push("validUntil cannot be earlier than validFrom");
  }

  if (description !== undefined && typeof description === "string" && description.length > 250) {
    errors.push("description cannot exceed 250 characters");
  }

  if (isActive !== undefined && typeof isActive !== "boolean") {
    errors.push("isActive must be a boolean");
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Coupon update validation failed", errors);
  }
}

module.exports = {
  validateCreateCoupon,
  validateUpdateCoupon,
};

