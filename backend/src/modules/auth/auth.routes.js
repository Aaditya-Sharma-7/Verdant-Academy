const express = require("express");
const authController = require("./auth.controller");
const {
  validateRegisterStudent,
  validateLogin,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
  validateVerifyEmail,
  validateResendVerification,
} = require("./auth.validation");
const validate = require("../../middleware/validate.middleware");
const authenticate = require("../../middleware/authenticate.middleware");
const { authRateLimiter } = require("../../middleware/rateLimiter.middleware");
const asyncHandler = require("../../utils/asyncHandler");

const router = express.Router();

/**
 * Public Routes
 */

// Student Registration (Role strictly forced to 'student')
router.post(
  "/register",
  authRateLimiter,
  validate(validateRegisterStudent),
  asyncHandler(authController.register)
);

// Account Login (Admin, Instructor, Student)
router.post(
  "/login",
  authRateLimiter,
  validate(validateLogin),
  asyncHandler(authController.login)
);

// Account Logout (Invalidates session token on server and clears cookie)
router.post("/logout", asyncHandler(authController.logout));

// Forgot Password (Sends expiring reset token instructions)
router.post(
  "/forgot-password",
  authRateLimiter,
  validate(validateForgotPassword),
  asyncHandler(authController.forgotPassword)
);

// Reset Password (Consumes single-use token and updates password)
router.post(
  "/reset-password",
  authRateLimiter,
  validate(validateResetPassword),
  asyncHandler(authController.resetPassword)
);

// Email Verification (Consumes single-use 24h token and marks user verified)
router.post(
  "/verify-email",
  authRateLimiter,
  validate(validateVerifyEmail),
  asyncHandler(authController.verifyEmail)
);

// Resend Email Verification (Generates and emails new verification link)
router.post(
  "/resend-verification",
  authRateLimiter,
  validate(validateResendVerification),
  asyncHandler(authController.resendVerification)
);

/**
 * Protected Routes (Requires valid session)
 */

// Current authenticated user profile
router.get("/me", authenticate, asyncHandler(authController.getMe));

// Update authenticated user profile
router.patch("/profile", authenticate, asyncHandler(authController.updateProfile));

// Change user password
router.post(
  "/change-password",
  authenticate,
  validate(validateChangePassword),
  asyncHandler(authController.changePassword)
);

// Active sessions list
router.get("/sessions", authenticate, asyncHandler(authController.getActiveSessions));

// Revoke single active session
router.delete(
  "/sessions/:id",
  authenticate,
  asyncHandler(authController.revokeSession)
);

// Logout all devices
router.post(
  "/logout-all",
  authenticate,
  asyncHandler(authController.logoutAllDevices)
);

module.exports = router;

