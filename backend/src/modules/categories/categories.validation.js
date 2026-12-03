const { CATEGORY_STATUS } = require("../../config/constants.config");

function validateCreateCategory(data = {}) {
  const errors = [];
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const slug = typeof data.slug === "string" ? data.slug.trim() : "";
  const status = typeof data.status === "string" ? data.status.trim() : "";

  if (!name || name.length < 2) {
    errors.push("Category name must be at least 2 characters.");
  }
  if (name.length > 100) {
    errors.push("Category name cannot exceed 100 characters.");
  }

  if (slug && slug.length > 120) {
    errors.push("Category slug cannot exceed 120 characters.");
  }

  if (
    status &&
    status !== CATEGORY_STATUS.ACTIVE &&
    status !== CATEGORY_STATUS.INACTIVE
  ) {
    errors.push(
      `Status must be either '${CATEGORY_STATUS.ACTIVE}' or '${CATEGORY_STATUS.INACTIVE}'.`
    );
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateUpdateCategory(data = {}) {
  const errors = [];
  const name = typeof data.name === "string" ? data.name.trim() : undefined;
  const slug = typeof data.slug === "string" ? data.slug.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim() : undefined;

  if (name !== undefined) {
    if (name.length < 2) {
      errors.push("Category name must be at least 2 characters.");
    }
    if (name.length > 100) {
      errors.push("Category name cannot exceed 100 characters.");
    }
  }

  if (slug !== undefined && slug.length > 120) {
    errors.push("Category slug cannot exceed 120 characters.");
  }

  if (
    status !== undefined &&
    status !== CATEGORY_STATUS.ACTIVE &&
    status !== CATEGORY_STATUS.INACTIVE
  ) {
    errors.push(
      `Status must be either '${CATEGORY_STATUS.ACTIVE}' or '${CATEGORY_STATUS.INACTIVE}'.`
    );
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

module.exports = {
  validateCreateCategory,
  validateUpdateCategory,
};

