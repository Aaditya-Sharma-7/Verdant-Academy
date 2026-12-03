const { USER_ROLES, ACCOUNT_STATUS } = require("../../config/constants.config");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateProvisionInstructor(data = {}) {
  const errors = [];
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const headline = typeof data.headline === "string" ? data.headline.trim() : "";
  const bio = typeof data.bio === "string" ? data.bio.trim() : "";

  if (!name || name.length < 2) {
    errors.push("Full name must be at least 2 characters.");
  }
  if (name.length > 100) {
    errors.push("Full name cannot exceed 100 characters.");
  }

  if (!email || !emailRegex.test(email)) {
    errors.push("Please provide a valid email address.");
  }

  if (!password || password.length < 6) {
    errors.push("Temporary password must be at least 6 characters long.");
  }

  if (headline.length > 120) {
    errors.push("Headline cannot exceed 120 characters.");
  }

  if (bio.length > 1000) {
    errors.push("Bio cannot exceed 1000 characters.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateUpdateUserStatus(data = {}) {
  const errors = [];
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : "";
  const allowedStatuses = Object.values(ACCOUNT_STATUS);

  if (!status) {
    errors.push("Status is required.");
  } else if (!allowedStatuses.includes(status)) {
    errors.push(
      `Invalid status. Allowed values: ${allowedStatuses.join(", ")}.`
    );
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateListUsers(query = {}) {
  const errors = [];
  const allowedRoles = Object.values(USER_ROLES);
  const allowedStatuses = Object.values(ACCOUNT_STATUS);

  if (query.role && !allowedRoles.includes(query.role.toLowerCase())) {
    errors.push(`Invalid role filter. Allowed values: ${allowedRoles.join(", ")}.`);
  }

  if (query.status && !allowedStatuses.includes(query.status.toLowerCase())) {
    errors.push(
      `Invalid status filter. Allowed values: ${allowedStatuses.join(", ")}.`
    );
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateUpdateUserByAdmin(data = {}) {
  const errors = [];
  if (data.name !== undefined) {
    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (name.length < 2 || name.length > 100) {
      errors.push("Full name must be between 2 and 100 characters.");
    }
  }
  if (data.email !== undefined) {
    const email = typeof data.email === "string" ? data.email.trim() : "";
    if (!emailRegex.test(email)) {
      errors.push("Please provide a valid email address.");
    }
  }
  if (data.status !== undefined) {
    const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : "";
    const allowedStatuses = Object.values(ACCOUNT_STATUS);
    if (!allowedStatuses.includes(status)) {
      errors.push(`Invalid status. Allowed values: ${allowedStatuses.join(", ")}.`);
    }
  }
  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

module.exports = {
  validateProvisionInstructor,
  validateUpdateUserStatus,
  validateUpdateUserByAdmin,
  validateListUsers,
};

