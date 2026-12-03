const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterStudent(data = {}) {
  const errors = [];
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const password = typeof data.password === "string" ? data.password : "";
  const confirmPassword =
    typeof data.confirmPassword === "string" ? data.confirmPassword : "";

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
    errors.push("Password must be at least 6 characters long.");
  }

  if (confirmPassword && confirmPassword !== password) {
    errors.push("Passwords do not match.");
  }

  if (data.country !== undefined && data.country !== null) {
    if (typeof data.country !== "string" || data.country.trim().length > 10) {
      errors.push("Invalid country code.");
    }
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateLogin(data = {}) {
  const errors = [];
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const password = typeof data.password === "string" ? data.password : "";

  if (!email || !emailRegex.test(email)) {
    errors.push("Please provide a valid email address.");
  }

  if (!password) {
    errors.push("Password is required.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateChangePassword(data = {}) {
  const errors = [];
  const currentPassword =
    typeof data.currentPassword === "string" ? data.currentPassword : "";
  const newPassword =
    typeof data.newPassword === "string" ? data.newPassword : "";
  const confirmPassword =
    typeof data.confirmPassword === "string" ? data.confirmPassword : "";

  if (!currentPassword) {
    errors.push("Current password is required.");
  }

  if (!newPassword || newPassword.length < 6) {
    errors.push("New password must be at least 6 characters long.");
  }

  if (confirmPassword && confirmPassword !== newPassword) {
    errors.push("Password confirmation does not match new password.");
  }

  if (currentPassword && newPassword && currentPassword === newPassword) {
    errors.push("New password must be different from current password.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateForgotPassword(data = {}) {
  const errors = [];
  const email = typeof data.email === "string" ? data.email.trim() : "";

  if (!email || !emailRegex.test(email)) {
    errors.push("Please provide a valid email address.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateResetPassword(data = {}) {
  const errors = [];
  const token = typeof data.token === "string" ? data.token.trim() : "";
  const newPassword =
    typeof data.newPassword === "string" ? data.newPassword : "";
  const confirmPassword =
    typeof data.confirmPassword === "string" ? data.confirmPassword : "";

  if (!token) {
    errors.push("Password reset token is required.");
  }

  if (!newPassword || newPassword.length < 6) {
    errors.push("New password must be at least 6 characters long.");
  }

  if (confirmPassword && confirmPassword !== newPassword) {
    errors.push("Password confirmation does not match new password.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateVerifyEmail(data = {}) {
  const errors = [];
  const token = typeof data.token === "string" ? data.token.trim() : "";

  if (!token) {
    errors.push("Verification token is required.");
  } else if (token.length < 8) {
    errors.push("Invalid verification token format.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateResendVerification(data = {}) {
  const errors = [];
  const email = typeof data.email === "string" ? data.email.trim() : "";

  if (!email || !emailRegex.test(email)) {
    errors.push("Please provide a valid email address.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

module.exports = {
  validateRegisterStudent,
  validateLogin,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
  validateVerifyEmail,
  validateResendVerification,
};

