const crypto = require("crypto");
const { InstructorApplication, APPLICATION_STATUS } = require("../../models/InstructorApplication.model");
const User = require("../../models/User.model");
const Session = require("../../models/Session.model");
const ActivityLog = require("../../models/ActivityLog.model");
const Notification = require("../../models/Notification.model");
const notificationsService = require("../notifications/notifications.service");
const env = require("../../config/env.config");
const ApiError = require("../../utils/apiError");
const { USER_ROLES, ACCOUNT_STATUS } = require("../../config/constants.config");

/**
 * Submit an instructor application
 */
async function submitApplication({ user, body }) {
  const normalizedEmail = body.email.toLowerCase().trim();

  // 1. Check if an active instructor account already exists with this email
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser && existingUser.role === USER_ROLES.INSTRUCTOR) {
    throw ApiError.badRequest("An instructor account already exists for this email address.");
  }

  // 2. Check for duplicate pending application
  const existingPending = await InstructorApplication.findOne({
    $or: [
      { email: normalizedEmail },
      ...(user ? [{ user: user._id }] : []),
    ],
    status: APPLICATION_STATUS.PENDING,
  });

  if (existingPending) {
    throw ApiError.conflict("You already have an instructor application pending review.");
  }

  // 3. Normalize skills
  let skills = [];
  if (Array.isArray(body.skills)) {
    skills = body.skills.map((s) => String(s).trim()).filter(Boolean);
  } else if (typeof body.skills === "string") {
    skills = body.skills.split(",").map((s) => s.trim()).filter(Boolean);
  }

  // 4. Resolve applicant user ID if authenticated or existing in DB
  const applicantUserId = user ? user._id : (existingUser ? existingUser._id : null);

  // 5. Create application record
  const application = await InstructorApplication.create({
    user: applicantUserId,
    fullName: body.fullName.trim(),
    email: normalizedEmail,
    phone: body.phone.trim(),
    professionalTitle: body.professionalTitle.trim(),
    experience: body.experience.trim(),
    skills,
    shortBio: body.shortBio.trim(),
    whyTeach: body.whyTeach.trim(),
    profileImageName: body.profileImageName ? String(body.profileImageName).trim() : "",
    status: APPLICATION_STATUS.PENDING,
  });

  // 6. Create dual notification if user is registered
  if (applicantUserId) {
    const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
    await notificationsService.sendNotification({
      recipient: applicantUserId,
      recipientEmail: normalizedEmail,
      recipientName: body.fullName,
      title: "Instructor Application Received",
      message: "Your application to become an instructor has been submitted and is currently awaiting review by administrators.",
      type: "System",
      href: "/become-instructor",
      actionUrl: `${frontendUrl}/become-instructor`,
      actionText: "View Application Status",
    }).catch(() => {});
  }

  return application;
}

/**
 * List / search / filter instructor applications (Admin)
 */
async function listApplications({ status, search, page = 1, limit = 10 }) {
  const query = {};

  if (status && status !== "all") {
    query.status = status;
  }

  if (search && search.trim()) {
    const reg = new RegExp(search.trim(), "i");
    query.$or = [{ fullName: reg }, { email: reg }, { professionalTitle: reg }];
  }

  const numericPage = Math.max(1, parseInt(page, 10) || 1);
  const numericLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  const total = await InstructorApplication.countDocuments(query);
  const applications = await InstructorApplication.find(query)
    .populate("user", "name email role status avatar")
    .populate("reviewedBy", "name email")
    .sort({ createdAt: -1 })
    .skip((numericPage - 1) * numericLimit)
    .limit(numericLimit);

  return {
    applications,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.ceil(total / numericLimit) || 1,
    },
  };
}

/**
 * Get single application by ID (Admin)
 */
async function getApplicationById(id) {
  const application = await InstructorApplication.findById(id)
    .populate("user", "name email role status avatar")
    .populate("reviewedBy", "name email");

  if (!application) {
    throw ApiError.notFound("Instructor application not found.");
  }

  return application;
}

/**
 * Approve instructor application, set instructor password, and grant instructor role
 */
async function approveApplication({ id, adminUser, note = "", password = "" }) {
  const application = await InstructorApplication.findById(id);
  if (!application) {
    throw ApiError.notFound("Instructor application not found.");
  }

  if (application.status === APPLICATION_STATUS.APPROVED) {
    throw ApiError.badRequest("This application has already been approved.");
  }

  if (!password || typeof password !== "string" || password.length < 8) {
    throw ApiError.badRequest("Password is required and must be at least 8 characters long.");
  }

  if (password.length > 128) {
    throw ApiError.badRequest("Password cannot exceed 128 characters.");
  }

  const normalizedEmail = application.email.toLowerCase().trim();

  // Find or create user
  let user = application.user ? await User.findById(application.user) : null;
  if (!user) {
    user = await User.findOne({ email: normalizedEmail });
  }

  // Safety check: Cannot approve instructor role for an existing Admin account
  if (user && user.role === USER_ROLES.ADMIN) {
    throw ApiError.badRequest("Cannot approve instructor application for an Administrator account.");
  }

  // Verify that the application and account belong together
  if (application.user && user && application.user.toString() !== user._id.toString()) {
    throw ApiError.badRequest("Application account mismatch.");
  }

  let isNewUser = false;
  const previousUserRole = user ? user.role : null;
  const previousUserStatus = user ? user.status : null;

  try {
    if (user) {
      // Upgrade existing account to Instructor and update password securely
      user.role = USER_ROLES.INSTRUCTOR;
      user.status = ACCOUNT_STATUS.ACTIVE;
      user.mustChangePassword = false;
      user.isEmailVerified = true;
      user.emailVerifiedAt = user.emailVerifiedAt || new Date();
      user.password = password; // Pre-save hook in User.model.js hashes with bcrypt
      if (!user.headline && application.professionalTitle) {
        user.headline = application.professionalTitle;
      }
      if (!user.bio && application.shortBio) {
        user.bio = application.shortBio;
      }
      if (!user.phone && application.phone) {
        user.phone = application.phone;
      }
      await user.save();

      // Revoke any existing active sessions so previous logins cannot be reused
      await Session.updateMany(
        { userId: user._id, isValid: true },
        { isValid: false }
      ).catch(() => {});
    } else {
      // Provision brand new instructor account with Admin-defined password
      isNewUser = true;
      user = await User.create({
        name: application.fullName,
        email: normalizedEmail,
        password: password, // Pre-save hook in User.model.js hashes with bcrypt
        role: USER_ROLES.INSTRUCTOR,
        status: ACCOUNT_STATUS.ACTIVE,
        mustChangePassword: false,
        createdBy: adminUser._id,
        headline: application.professionalTitle,
        bio: application.shortBio,
        phone: application.phone,
      });
    }

    // Update application record
    application.user = user._id;
    application.status = APPLICATION_STATUS.APPROVED;
    application.reviewNote = note && note.trim() ? note.trim() : "Application approved by platform administrator.";
    application.reviewedBy = adminUser._id;
    application.reviewedAt = new Date();
    await application.save();
  } catch (err) {
    // Prevent partially approved state: rollback if application save fails
    if (isNewUser && user && user._id) {
      await User.deleteOne({ _id: user._id }).catch(() => {});
    } else if (user && previousUserRole) {
      await User.updateOne(
        { _id: user._id },
        { role: previousUserRole, status: previousUserStatus }
      ).catch(() => {});
    }
    throw err;
  }

  // Log admin activity (audit trail)
  await ActivityLog.create({
    actor: adminUser._id,
    action: "ADMIN_INSTRUCTOR_APPROVED",
    targetType: "InstructorApplication",
    targetId: application._id,
    details: {
      applicantEmail: normalizedEmail,
      applicantName: application.fullName,
      isNewUser,
      reviewNote: application.reviewNote,
      passwordConfiguredByAdmin: true,
    },
  }).catch(() => {});

  // Dual notification to approved user
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  await notificationsService.sendNotification({
    recipient: user._id,
    recipientEmail: user.email,
    recipientName: user.name,
    title: "Instructor Application Approved! 🎉",
    message: "Congratulations! Your instructor application has been approved. You now have full access to instructor features and course creation.",
    type: "System",
    href: "/instructor/dashboard",
    actionUrl: `${frontendUrl}/instructor/dashboard`,
    actionText: "Go to Instructor Dashboard",
  }).catch(() => {});

  return {
    application,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      isNewUser,
    },
  };
}

/**
 * Reject instructor application
 */
async function rejectApplication({ id, adminUser, note = "" }) {
  const application = await InstructorApplication.findById(id);
  if (!application) {
    throw ApiError.notFound("Instructor application not found.");
  }

  if (application.status === APPLICATION_STATUS.REJECTED) {
    throw ApiError.badRequest("This application has already been rejected.");
  }

  application.status = APPLICATION_STATUS.REJECTED;
  application.reviewNote = note.trim() || "Application does not meet current instructor requirements.";
  application.reviewedBy = adminUser._id;
  application.reviewedAt = new Date();
  await application.save();

  // Log admin activity
  await ActivityLog.create({
    actor: adminUser._id,
    action: "ADMIN_INSTRUCTOR_REJECTED",
    targetType: "InstructorApplication",
    targetId: application._id,
    details: {
      applicantEmail: application.email,
      applicantName: application.fullName,
      reviewNote: application.reviewNote,
    },
  }).catch(() => {});

  // Dual notification if user account exists
  if (application.user) {
    const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
    await notificationsService.sendNotification({
      recipient: application.user,
      recipientEmail: application.email,
      recipientName: application.fullName,
      title: "Instructor Application Update",
      message: `Your instructor application has been reviewed. Feedback: "${application.reviewNote}"`,
      type: "System",
      href: "/become-instructor",
      actionUrl: `${frontendUrl}/become-instructor`,
      actionText: "View Feedback",
    }).catch(() => {});
  }

  return application;
}

module.exports = {
  submitApplication,
  listApplications,
  getApplicationById,
  approveApplication,
  rejectApplication,
};

