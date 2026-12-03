const mongoose = require("mongoose");
const User = require("../../models/User.model");
const Session = require("../../models/Session.model");
const PasswordReset = require("../../models/PasswordReset.model");
const EmailVerification = require("../../models/EmailVerification.model");
const ActivityLog = require("../../models/ActivityLog.model");
const ApiError = require("../../utils/apiError");
const { generateOpaqueToken, hashToken } = require("../../utils/token");
const env = require("../../config/env.config");
const { USER_ROLES, ACCOUNT_STATUS } = require("../../config/constants.config");
const emailService = require("../../services/email.service");

/**
 * Creates a new active session and returns the raw opaque token
 */
async function createSession(userId, ipAddress = "", userAgent = "") {
  const rawSessionToken = generateOpaqueToken(32);
  const sessionTokenHash = hashToken(rawSessionToken);
  const expiresAt = new Date(
    Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  );

  await Session.create({
    userId,
    sessionTokenHash,
    ipAddress,
    userAgent,
    isValid: true,
    expiresAt,
  });

  return {
    rawSessionToken,
    expiresAt,
  };
}

/**
 * Issues a cryptographically secure email verification token and dispatches email via Resend
 */
async function issueEmailVerification(user) {
  // Invalidate any previous unused verification tokens for this user
  await EmailVerification.updateMany(
    { userId: user._id, isUsed: false },
    { isUsed: true }
  );

  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours TTL

  await EmailVerification.create({
    userId: user._id,
    tokenHash,
    expiresAt,
    isUsed: false,
  });

  const verificationUrl = `${env.FRONTEND_URL}/verify-email?token=${rawToken}`;

  // Dispatch email safely without crashing registration or resend caller
  try {
    await emailService.sendVerificationEmail({
      to: user.email,
      name: user.name,
      verificationUrl,
      expiresHours: 24,
    });
  } catch (err) {
    // Logged by emailService, safely handled
  }

  return { rawToken, expiresAt };
}

/**
 * Register a new Student account (Role is strictly forced to 'student')
 */
async function registerStudent({
  name,
  email,
  password,
  country = "",
  ipAddress = "",
  userAgent = "",
}) {
  const normalizedEmail = (email || "").toLowerCase().trim();
  const normalizedCountry =
    typeof country === "string" ? country.trim().toUpperCase() : "";

  // Check for existing account
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw ApiError.conflict("An account with this email already exists.");
  }

  // Create Student account (Starts as unverified: isEmailVerified: false)
  const newUser = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    country: normalizedCountry,
    role: USER_ROLES.STUDENT,
    status: ACCOUNT_STATUS.ACTIVE,
    isEmailVerified: false,
    emailVerifiedAt: null,
    mustChangePassword: false,
  });

  // Issue verification token and dispatch verification email
  await issueEmailVerification(newUser);

  const { rawSessionToken, expiresAt } = await createSession(
    newUser._id,
    ipAddress,
    userAgent
  );

  return {
    user: newUser,
    sessionToken: rawSessionToken,
    expiresAt,
    mustChangePassword: false,
    requiresEmailVerification: true,
  };
}

/**
 * Authenticate existing Admin, Instructor, or Student
 */
async function login({
  email,
  password,
  expectedRole = null,
  ipAddress = "",
  userAgent = "",
}) {
  const normalizedEmail = (email || "").toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user) {
    throw ApiError.unauthorized("Invalid email or password.");
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized("Invalid email or password.");
  }

  // Enforce account status
  if (user.status === ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.forbidden(
      "Your account has been suspended. Please contact support."
    );
  }

  if (user.status === ACCOUNT_STATUS.DEACTIVATED) {
    throw ApiError.forbidden(
      "Your account has been deactivated. Please contact support."
    );
  }

  if (user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.forbidden("Your account is not active.");
  }

  // Enforce role separation if expectedRole is requested
  if (expectedRole && user.role !== expectedRole) {
    if (expectedRole === USER_ROLES.ADMIN) {
      throw ApiError.forbidden(
        "Access denied. Only authorized administrators can access the admin portal."
      );
    }
    throw ApiError.forbidden(
      `This account is registered as a ${user.role}. Please select the ${user.role} sign-in tab.`
    );
  }

  const { rawSessionToken, expiresAt } = await createSession(
    user._id,
    ipAddress,
    userAgent
  );

  return {
    user,
    sessionToken: rawSessionToken,
    expiresAt,
    mustChangePassword: Boolean(user.mustChangePassword),
    requiresEmailVerification: user.role === USER_ROLES.STUDENT && user.isEmailVerified === false,
  };
}

/**
 * Invalidate session on server-side
 */
async function logout(sessionToken) {
  if (!sessionToken) return;
  const tokenHash = hashToken(sessionToken);
  await Session.updateOne({ sessionTokenHash: tokenHash }, { isValid: false });
}

/**
 * Retrieve current authenticated user profile
 */
async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.unauthorized("User account no longer exists.");
  }
  return user;
}

/**
 * Change authenticated user's password
 */
async function changePassword(user, currentPassword, newPassword, currentSessionId, context = {}) {
  const userWithPassword = await User.findById(user._id).select("+password");
  if (!userWithPassword) {
    throw ApiError.unauthorized("User account not found.");
  }

  const isCurrentValid = await userWithPassword.comparePassword(currentPassword);
  if (!isCurrentValid) {
    throw ApiError.badRequest("Current password is incorrect.");
  }

  userWithPassword.password = newPassword;
  userWithPassword.mustChangePassword = false;
  await userWithPassword.save();

  // Invalidate other active sessions for security
  if (currentSessionId) {
    await Session.updateMany(
      { userId: user._id, _id: { $ne: currentSessionId } },
      { isValid: false }
    );
  }

  // Safe audit log without sensitive credentials
  await ActivityLog.create({
    actor: user._id,
    action: "PASSWORD_CHANGED",
    target: user._id,
    targetModel: "User",
    ipAddress: context.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      otherSessionsRevoked: Boolean(currentSessionId),
    },
  });

  return userWithPassword;
}

/**
 * Initiate forgot-password workflow
 */
async function forgotPassword(email, ipAddress = "") {
  const normalizedEmail = (email || "").toLowerCase().trim();
  const user = await User.findOne({
    email: normalizedEmail,
    status: ACCOUNT_STATUS.ACTIVE,
  });

  if (user) {
    // Invalidate any previous unused reset tokens
    await PasswordReset.updateMany(
      { userId: user._id, isUsed: false },
      { isUsed: true }
    );

    const rawResetToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawResetToken);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes TTL

    await PasswordReset.create({
      userId: user._id,
      tokenHash,
      expiresAt,
      isUsed: false,
      ipAddress,
    });

    const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${rawResetToken}`;

    // Dispatch password reset email safely via Resend
    try {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
        expiresMinutes: 15,
      });
    } catch (err) {
      // Logged in emailService, safely handled
    }
  }

  // Always return a generic response to prevent email enumeration
  return {
    message:
      "If an account with that email exists, password reset instructions have been sent.",
  };
}

/**
 * Complete reset-password with single-use expiring token
 */
async function resetPassword(token, newPassword, context = {}) {
  const tokenHash = hashToken(token);

  const resetRecord = await PasswordReset.findOne({
    tokenHash,
    isUsed: false,
    expiresAt: { $gt: new Date() },
  });

  if (!resetRecord) {
    throw ApiError.badRequest("Invalid or expired password reset token.");
  }

  const user = await User.findById(resetRecord.userId);
  if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.badRequest("Account not found or inactive.");
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  await user.save();

  // Invalidate the reset token
  resetRecord.isUsed = true;
  await resetRecord.save();

  // Revoke all existing sessions so user logs in afresh
  await Session.updateMany({ userId: user._id }, { isValid: false });

  // Safe audit log without sensitive credentials
  await ActivityLog.create({
    actor: user._id,
    action: "PASSWORD_RESET",
    target: user._id,
    targetModel: "User",
    ipAddress: context.ipAddress || resetRecord.ipAddress || "",
    userAgent: context.userAgent || "",
    metadata: {
      allSessionsRevoked: true,
    },
  });

  return { message: "Password has been reset successfully. Please log in." };
}

/**
 * List active sessions for authenticated user
 */
async function getActiveSessions(userId, currentSessionId = null) {
  const sessions = await Session.find({
    userId,
    isValid: true,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .select("_id ipAddress userAgent createdAt expiresAt");

  return sessions.map((s) => ({
    id: s._id,
    ipAddress: s.ipAddress,
    userAgent: s.userAgent,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    isCurrent: currentSessionId ? s._id.toString() === currentSessionId.toString() : false,
  }));
}

/**
 * Revoke specific session belonging to authenticated user
 */
async function revokeSession(userId, sessionId) {
  if (!sessionId || !mongoose.Types.ObjectId.isValid(sessionId)) {
    throw ApiError.badRequest("Invalid session ID format.");
  }

  const session = await Session.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound("Session not found.");
  }

  session.isValid = false;
  await session.save();

  return { message: "Session revoked successfully." };
}

/**
 * Revoke all active sessions for authenticated user (logout all devices)
 */
async function logoutAllDevices(userId) {
  const result = await Session.updateMany(
    { userId, isValid: true },
    { isValid: false }
  );

  return {
    message: "All sessions have been revoked successfully.",
    revokedCount: result.modifiedCount,
  };
}

/**
 * Verify user email address using single-use 24-hour token
 */
async function verifyEmail(token) {
  if (!token || typeof token !== "string" || !token.trim()) {
    throw ApiError.badRequest("Verification token is required.");
  }

  const tokenHash = hashToken(token.trim());

  const verificationRecord = await EmailVerification.findOne({ tokenHash });
  if (!verificationRecord) {
    throw ApiError.badRequest("Invalid or expired email verification token.");
  }

  if (verificationRecord.isUsed) {
    throw ApiError.badRequest(
      "This verification link has already been used. Please log in or request a new verification link."
    );
  }

  if (verificationRecord.expiresAt <= new Date()) {
    throw ApiError.badRequest(
      "This verification link has expired. Please request a new verification link."
    );
  }

  const user = await User.findById(verificationRecord.userId);
  if (!user || user.status !== ACCOUNT_STATUS.ACTIVE) {
    throw ApiError.badRequest("Associated user account not found or is inactive.");
  }

  // Mark user as verified
  user.isEmailVerified = true;
  user.emailVerifiedAt = new Date();
  await user.save();

  // Invalidate verification token
  verificationRecord.isUsed = true;
  await verificationRecord.save();

  // Safe audit log
  await ActivityLog.create({
    actor: user._id,
    action: "EMAIL_VERIFIED",
    target: user._id,
    targetModel: "User",
    metadata: {
      email: user.email,
    },
  });

  return {
    message: "Email address verified successfully. You now have full access to your account.",
    user,
  };
}

/**
 * Resend email verification link for an unverified account
 */
async function resendVerificationEmail(email) {
  const normalizedEmail = (email || "").toLowerCase().trim();
  if (!normalizedEmail) {
    throw ApiError.badRequest("Email address is required.");
  }

  const user = await User.findOne({
    email: normalizedEmail,
    status: ACCOUNT_STATUS.ACTIVE,
  });

  // Only dispatch if user exists and is not already verified
  if (user && user.isEmailVerified !== true) {
    await issueEmailVerification(user);
  }

  // Generic response prevents email enumeration
  return {
    message:
      "If an unverified account with that email exists, a new verification link has been sent.",
  };
}

/**
 * Update authenticated user profile details
 */
async function updateProfile(userId, profileData = {}) {
  const allowedFields = [
    "name",
    "phone",
    "targetPreparation",
    "headline",
    "bio",
    "location",
    "website",
    "avatar",
    "socialLinks",
  ];

  const updatePayload = {};
  for (const field of allowedFields) {
    if (profileData[field] !== undefined) {
      updatePayload[field] = profileData[field];
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { $set: updatePayload },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw ApiError.notFound("User not found.");
  }

  return updatedUser;
}

module.exports = {
  registerStudent,
  login,
  logout,
  getCurrentUser,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  issueEmailVerification,
  createSession,
  getActiveSessions,
  revokeSession,
  logoutAllDevices,
};
