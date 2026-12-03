const authService = require("./auth.service");
const ApiResponse = require("../../utils/apiResponse");
const env = require("../../config/env.config");

/**
 * Cookie options for secure session token delivery
 */
const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax",
  path: "/",
  maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
});

/**
 * Register a new Student account
 * POST /api/v1/auth/register
 */
async function register(req, res) {
  const { name, email, password, country } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress || "";
  const userAgent = req.headers["user-agent"] || "";

  const result = await authService.registerStudent({
    name,
    email,
    password,
    country,
    ipAddress,
    userAgent,
  });

  // Attach session token in HttpOnly cookie
  res.cookie(env.SESSION_COOKIE_NAME, result.sessionToken, getCookieOptions());

  return ApiResponse.success(
    res,
    201,
    "Student account registered successfully.",
    {
      user: result.user,
      mustChangePassword: false,
      requiresEmailVerification: Boolean(result.requiresEmailVerification),
    }
  );
}

/**
 * Log in Admin, Instructor, or Student
 * POST /api/v1/auth/login
 */
async function login(req, res) {
  const { email, password, expectedRole } = req.body;
  const ipAddress = req.ip || req.socket.remoteAddress || "";
  const userAgent = req.headers["user-agent"] || "";

  const result = await authService.login({
    email,
    password,
    expectedRole,
    ipAddress,
    userAgent,
  });

  // Attach session token in HttpOnly cookie
  res.cookie(env.SESSION_COOKIE_NAME, result.sessionToken, getCookieOptions());

  return ApiResponse.success(res, 200, "Signed in successfully.", {
    user: result.user,
    mustChangePassword: result.mustChangePassword,
    requiresEmailVerification: Boolean(result.requiresEmailVerification),
  });
}

/**
 * Log out and revoke session on server-side
 * POST /api/v1/auth/logout
 */
async function logout(req, res) {
  const token =
    (req.cookies && req.cookies[env.SESSION_COOKIE_NAME]) ||
    (req.signedCookies && req.signedCookies[env.SESSION_COOKIE_NAME]) ||
    (req.headers.authorization && req.headers.authorization.split(" ")[1]);

  await authService.logout(token);

  res.clearCookie(env.SESSION_COOKIE_NAME, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
  });

  return ApiResponse.success(res, 200, "Signed out successfully.");
}

/**
 * Retrieve current authenticated session and profile
 * GET /api/v1/auth/me
 */
async function getMe(req, res) {
  return ApiResponse.success(
    res,
    200,
    "Current user retrieved successfully.",
    {
      user: req.user,
      mustChangePassword: Boolean(req.user.mustChangePassword),
    }
  );
}

/**
 * Update authenticated user profile
 * PATCH /api/v1/auth/profile
 */
async function updateProfile(req, res) {
  const updatedUser = await authService.updateProfile(req.user._id, req.body);
  return ApiResponse.success(
    res,
    200,
    "Profile updated successfully.",
    { user: updatedUser }
  );
}

/**
 * Change authenticated user password
 * POST /api/v1/auth/change-password
 */
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const currentSessionId = req.session ? req.session._id : null;
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };

  await authService.changePassword(
    req.user,
    currentPassword,
    newPassword,
    currentSessionId,
    context
  );

  return ApiResponse.success(res, 200, "Password changed successfully.");
}

/**
 * Initiate forgot-password flow
 * POST /api/v1/auth/forgot-password
 */
async function forgotPassword(req, res) {
  const { email } = req.body;
  const ipAddress = req.ip || req.socket?.remoteAddress || "";

  const result = await authService.forgotPassword(email, ipAddress);

  return ApiResponse.success(res, 200, result.message, result);
}

/**
 * Reset password using single-use expiring token
 * POST /api/v1/auth/reset-password
 */
async function resetPassword(req, res) {
  const { token, newPassword } = req.body;
  const context = {
    ipAddress: req.ip || req.socket?.remoteAddress || "",
    userAgent: req.headers["user-agent"] || "",
  };

  const result = await authService.resetPassword(token, newPassword, context);

  res.clearCookie(env.SESSION_COOKIE_NAME, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
  });

  return ApiResponse.success(res, 200, result.message);
}

/**
 * Get active sessions for current authenticated user
 * GET /api/v1/auth/sessions
 */
async function getActiveSessions(req, res) {
  const currentSessionId = req.session ? req.session._id : null;
  const sessions = await authService.getActiveSessions(req.user._id, currentSessionId);
  return ApiResponse.success(res, 200, "Active sessions retrieved successfully.", sessions);
}

/**
 * Revoke a specific active session for current user
 * DELETE /api/v1/auth/sessions/:id
 */
async function revokeSession(req, res) {
  const { id } = req.params;
  const currentSessionId = req.session ? req.session._id.toString() : null;

  const result = await authService.revokeSession(req.user._id, id);

  // If the user revoked the current active session, clear the auth cookie
  if (currentSessionId && currentSessionId === id) {
    res.clearCookie(env.SESSION_COOKIE_NAME, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: env.isProduction,
    });
  }

  return ApiResponse.success(res, 200, result.message);
}

/**
 * Revoke all active sessions for current user (logout all devices)
 * POST /api/v1/auth/logout-all
 */
async function logoutAllDevices(req, res) {
  const result = await authService.logoutAllDevices(req.user._id);

  res.clearCookie(env.SESSION_COOKIE_NAME, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
  });

  return ApiResponse.success(res, 200, result.message, {
    revokedCount: result.revokedCount,
  });
}

/**
 * Verify user email address with token
 * POST /api/v1/auth/verify-email
 */
async function verifyEmail(req, res) {
  const { token } = req.body;
  const result = await authService.verifyEmail(token);
  return ApiResponse.success(res, 200, result.message, {
    user: result.user,
  });
}

/**
 * Resend email verification link
 * POST /api/v1/auth/resend-verification
 */
async function resendVerification(req, res) {
  const { email } = req.body;
  const result = await authService.resendVerificationEmail(email);
  return ApiResponse.success(res, 200, result.message);
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  getActiveSessions,
  revokeSession,
  logoutAllDevices,
};

