const User = require("../../models/User.model");
const Session = require("../../models/Session.model");
const ActivityLog = require("../../models/ActivityLog.model");
const Enrollment = require("../../models/Enrollment.model");
const Order = require("../../models/Order.model");
const Course = require("../../models/Course.model");
const notificationsService = require("../notifications/notifications.service");
const env = require("../../config/env.config");
const logger = require("../../utils/logger");
const ApiError = require("../../utils/apiError");
const { USER_ROLES, ACCOUNT_STATUS } = require("../../config/constants.config");
const { formatPaginationMeta } = require("../../utils/pagination");

/**
 * Shared helper to enrich a user document with student enrollments/spending
 * or instructor courses/earnings/students metrics.
 */
async function enrichUserRecord(u, { includeOrders = false } = {}) {
  const uObj = u.toObject ? u.toObject() : { ...u };
  uObj.phone = u.phone || "";
  uObj.location = u.location || "";
  uObj.targetPreparation = u.targetPreparation || "";

  if (u.role === "student") {
    const studentIds = [u._id];
    if (u.email) {
      const matchingUsers = await User.find({
        email: u.email.toLowerCase(),
      }).select("_id");
      matchingUsers.forEach((mu) => {
        if (!studentIds.some((id) => id.toString() === mu._id.toString())) {
          studentIds.push(mu._id);
        }
      });
    }

    const [enrollments, paidOrders] = await Promise.all([
      Enrollment.find({
        student: { $in: studentIds },
        status: { $in: ["active", "completed"] },
      })
        .populate("course", "title slug thumbnail price category level startDate expiresAt status")
        .sort({ enrolledAt: -1 }),
      Order.find({
        student: { $in: studentIds },
      }).sort({ createdAt: -1 }),
    ]);

    const enrolledCourseMap = new Map();
    for (const e of enrollments) {
      if (e.course) {
        const cId = e.course._id ? e.course._id.toString() : e.course.toString();
        const fallbackExpiry = e.enrolledAt
          ? new Date(new Date(e.enrolledAt).setFullYear(new Date(e.enrolledAt).getFullYear() + 1))
          : null;
        enrolledCourseMap.set(cId, {
          id: cId,
          title: e.course.title,
          slug: e.course.slug,
          thumbnail: e.course.thumbnail,
          enrolledAt: e.enrolledAt || e.createdAt || null,
          startDate: e.course.startDate || null,
          expiresAt: e.expiresAt || e.course.expiresAt || fallbackExpiry,
          status: e.status || "active",
          progressPercent: e.progressPercent || 0,
        });
      }
    }

    let totalCalculatedSpent = 0;
    for (const po of paidOrders) {
      const isPaid = ["paid", "completed"].includes(String(po.paymentStatus || "").toLowerCase());
      if (isPaid) {
        totalCalculatedSpent += Number(po.totalAmount) || 0;
        for (const item of po.items || []) {
          const cId = item.course ? item.course.toString() : "";
          if (cId && !enrolledCourseMap.has(cId)) {
            const fallbackExpiry = po.createdAt
              ? new Date(new Date(po.createdAt).setFullYear(new Date(po.createdAt).getFullYear() + 1))
              : null;
            enrolledCourseMap.set(cId, {
              id: cId,
              title: item.courseTitle || item.title || "Course",
              slug: item.courseSlug || "",
              thumbnail:
                item.thumbnail ||
                "/courses/modern-nextjs-fullstack-architecture.svg",
              enrolledAt: po.paidAt || po.createdAt || null,
              expiresAt: fallbackExpiry,
              status: "active",
              progressPercent: 0,
            });
          }
        }
      }
    }

    const finalEnrolledCourses = Array.from(enrolledCourseMap.values());
    uObj.enrolledCourses = finalEnrolledCourses;
    uObj.enrolledCoursesCount = finalEnrolledCourses.length;
    uObj.totalSpent = totalCalculatedSpent;
    if (includeOrders) {
      uObj.orders = paidOrders.map((po) => ({
        id: po._id.toString(),
        orderNumber: po.orderNumber,
        totalAmount: po.totalAmount,
        paymentStatus: po.paymentStatus,
        orderStatus: po.orderStatus,
        createdAt: po.createdAt,
        items: (po.items || []).map((it) => ({
          courseId: it.course ? it.course.toString() : "",
          courseTitle: it.courseTitle || "Course",
          price: it.price || 0,
        })),
      }));
    }
  } else if (u.role === "instructor") {
    const [courses, earningsAgg] = await Promise.all([
      Course.find({ instructor: u._id }).select(
        "title slug thumbnail price category level status studentsCount startDate expiresAt createdAt"
      ),
      Order.aggregate([
        { $match: { paymentStatus: { $in: ["paid", "completed"] } } },
        { $unwind: "$items" },
        { $match: { "items.instructor": u._id } },
        { $group: { _id: null, total: { $sum: "$items.price" } } },
      ]),
    ]);
    uObj.courses = courses.map((c) => ({
      id: c._id.toString(),
      title: c.title,
      slug: c.slug,
      thumbnail: c.thumbnail,
      status: c.status,
      startDate: c.startDate || c.createdAt || null,
      expiresAt: c.expiresAt || null,
    }));
    uObj.totalCourses = courses.length;
    const courseIds = courses.map((c) => c._id);
    const totalStudents =
      courseIds.length > 0
        ? (
            await Enrollment.distinct("student", {
              course: { $in: courseIds },
              status: { $in: ["active", "completed"] },
            })
          ).length
        : 0;
    uObj.totalStudents = totalStudents;
    uObj.totalEarnings = earningsAgg[0]?.total || 0;
  }
  return uObj;
}

/**
 * List, search, filter, and paginate users
 */
async function listUsers({
  page = 1,
  limit = 10,
  skip = 0,
  search = "",
  role = "",
  status = "",
  sortBy = "createdAt",
  sortOrder = "desc",
}) {
  const filter = {};

  if (role) {
    filter.role = role.toLowerCase().trim();
  }

  if (status) {
    filter.status = status.toLowerCase().trim();
  }

  if (search) {
    const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapedSearch, "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const allowedSortFields = ["createdAt", "name", "email", "role", "status"];
  const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
  const sortDirection = sortOrder.toLowerCase() === "asc" ? 1 : -1;
  const sort = { [sortField]: sortDirection };

  const [totalItems, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("createdBy", "name email role"),
  ]);

  const meta = formatPaginationMeta(totalItems, page, limit);

  const enrichedUsers = await Promise.all(
    users.map((u) => enrichUserRecord(u))
  );

  return { users: enrichedUsers, meta };
}

/**
 * View single user profile with session statistics and full enrollment/order history
 */
async function getUserById(userId) {
  const user = await User.findById(userId).populate(
    "createdBy",
    "name email role"
  );

  if (!user) {
    throw ApiError.notFound("User account not found.");
  }

  const [activeSessionsCount, uObj] = await Promise.all([
    Session.countDocuments({
      userId,
      isValid: true,
      expiresAt: { $gt: new Date() },
    }),
    enrichUserRecord(user, { includeOrders: true }),
  ]);

  uObj.activeSessionsCount = activeSessionsCount;

  return {
    user: uObj,
    activeSessionsCount,
  };
}

/**
 * Admin updates user/student details directly
 */
async function updateUserByAdmin({
  targetUserId,
  updates = {},
  actorId,
  ipAddress = "",
  userAgent = "",
}) {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw ApiError.notFound("User account not found.");
  }

  if (updates.email !== undefined) {
    const normalizedEmail = String(updates.email).toLowerCase().trim();
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: targetUserId },
      });
      if (existing) {
        throw ApiError.conflict(`An account with email "${normalizedEmail}" already exists.`);
      }
      user.email = normalizedEmail;
    }
  }

  const editableFields = [
    "name",
    "phone",
    "targetPreparation",
    "location",
    "bio",
    "headline",
    "website",
  ];
  for (const field of editableFields) {
    if (updates[field] !== undefined) {
      user[field] = String(updates[field]).trim();
    }
  }

  if (updates.isEmailVerified !== undefined) {
    user.isEmailVerified = Boolean(updates.isEmailVerified);
    user.emailVerifiedAt = user.isEmailVerified ? (user.emailVerifiedAt || new Date()) : null;
  }

  if (updates.status !== undefined) {
    const targetStatus = String(updates.status).toLowerCase().trim();
    if ([ACCOUNT_STATUS.ACTIVE, ACCOUNT_STATUS.SUSPENDED, ACCOUNT_STATUS.DEACTIVATED].includes(targetStatus)) {
      if (actorId && actorId.toString() === targetUserId.toString() && targetStatus !== ACCOUNT_STATUS.ACTIVE) {
        throw ApiError.badRequest("Administrators cannot suspend or deactivate their own active account.");
      }
      user.status = targetStatus;
      if (targetStatus !== ACCOUNT_STATUS.ACTIVE) {
        await Session.updateMany({ userId: targetUserId, isValid: true }, { isValid: false });
      }
    }
  }

  await user.save();

  await ActivityLog.create({
    actor: actorId,
    action: "USER_UPDATED_BY_ADMIN",
    target: targetUserId,
    targetModel: "User",
    ipAddress,
    userAgent,
    metadata: {
      userEmail: user.email,
      updatedFields: Object.keys(updates),
    },
  });

  const enriched = await enrichUserRecord(user, { includeOrders: true });
  return { user: enriched };
}

/**
 * Admin provisions an Instructor account with temporary credentials
 * Forces `mustChangePassword: true`
 */
async function provisionInstructor({
  name,
  email,
  password,
  headline = "",
  bio = "",
  actorId,
  ipAddress = "",
  userAgent = "",
}) {
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw ApiError.conflict(
      `An account with email "${normalizedEmail}" already exists.`
    );
  }

  const newInstructor = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password, // Automatically hashed by User pre-save hook
    role: USER_ROLES.INSTRUCTOR,
    status: ACCOUNT_STATUS.ACTIVE,
    mustChangePassword: true, // Required password change on first login
    isEmailVerified: true,
    emailVerifiedAt: new Date(),
    createdBy: actorId,
    headline: headline.trim(),
    bio: bio.trim(),
  });

  // Record safe audit log (never includes credentials)
  await ActivityLog.create({
    actor: actorId,
    action: "INSTRUCTOR_PROVISIONED",
    target: newInstructor._id,
    targetModel: "User",
    ipAddress,
    userAgent,
    metadata: {
      name: newInstructor.name,
      email: newInstructor.email,
      role: newInstructor.role,
      mustChangePassword: true,
    },
  });

  return newInstructor;
}

/**
 * Update user account status (active, suspended, deactivated)
 * Safely prevents self-lockout or removing the last active Admin.
 * Automatically revokes all active sessions when status is suspended or deactivated.
 */
async function updateUserStatus({
  targetUserId,
  status,
  reason = "",
  actorId,
  ipAddress = "",
  userAgent = "",
}) {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw ApiError.notFound("User account not found.");
  }

  const targetStatus = status.toLowerCase().trim();

  // Safety Rule 1: Admin cannot suspend/deactivate their own account
  if (actorId && actorId.toString() === targetUserId.toString()) {
    if (targetStatus !== ACCOUNT_STATUS.ACTIVE) {
      throw ApiError.badRequest(
        "Administrators cannot suspend or deactivate their own active account."
      );
    }
  }

  // Safety Rule 2: Cannot deactivate or suspend the last active Admin
  if (user.role === USER_ROLES.ADMIN && targetStatus !== ACCOUNT_STATUS.ACTIVE) {
    const activeAdminCount = await User.countDocuments({
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });

    if (activeAdminCount <= 1) {
      throw ApiError.badRequest(
        "Action prevented: Cannot suspend or deactivate the last remaining active administrator."
      );
    }
  }

  const oldStatus = user.status;
  user.status = targetStatus;
  await user.save();

  // If suspended or deactivated, revoke all active sessions immediately
  let sessionsRevoked = 0;
  if (targetStatus !== ACCOUNT_STATUS.ACTIVE) {
    const revokeResult = await Session.updateMany(
      { userId: targetUserId, isValid: true },
      { isValid: false }
    );
    sessionsRevoked = revokeResult.modifiedCount;
  }

  // Record audit log
  await ActivityLog.create({
    actor: actorId,
    action: "USER_STATUS_UPDATED",
    target: targetUserId,
    targetModel: "User",
    ipAddress,
    userAgent,
    metadata: {
      userEmail: user.email,
      oldStatus,
      newStatus: targetStatus,
      reason: reason ? reason.trim() : "Administrative update",
      sessionsRevoked,
    },
  });

  // Dual notification (In-App + Email) for account status update
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  const reasonText = reason ? reason.trim() : "";
  notificationsService.sendNotification({
    recipient: targetUserId,
    recipientEmail: user.email,
    recipientName: user.name,
    title: "Account Status Update",
    message: `Your account status has been updated to ${targetStatus}.${reasonText ? ` Reason: "${reasonText}"` : ""}`,
    type: targetStatus === ACCOUNT_STATUS.ACTIVE ? "info" : "warning",
    href: "/profile",
    actionUrl: `${frontendUrl}/profile`,
    actionText: "View Account Status",
  }).catch((err) => {
    logger.warn(`Failed to dispatch user status notification: ${err.message}`);
  });

  return {
    user,
    sessionsRevoked,
  };
}

/**
 * Manually revoke all active sessions for a target user
 */
async function revokeUserSessions({
  targetUserId,
  actorId,
  ipAddress = "",
  userAgent = "",
}) {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw ApiError.notFound("User account not found.");
  }

  const result = await Session.updateMany(
    { userId: targetUserId, isValid: true },
    { isValid: false }
  );

  // Record audit log
  await ActivityLog.create({
    actor: actorId,
    action: "SESSIONS_REVOKED",
    target: targetUserId,
    targetModel: "User",
    ipAddress,
    userAgent,
    metadata: {
      userEmail: user.email,
      revokedCount: result.modifiedCount,
    },
  });

  return {
    revokedCount: result.modifiedCount,
  };
}

/**
 * Retrieve paginated activity logs for administrative auditing
 */
async function getActivityLogs({
  page = 1,
  limit = 20,
  skip = 0,
  action = "",
  actorId = "",
  targetId = "",
}) {
  const filter = {};

  if (action) {
    filter.action = action.trim();
  }

  if (actorId) {
    filter.actor = actorId;
  }

  if (targetId) {
    filter.target = targetId;
  }

  const [totalItems, logs] = await Promise.all([
    ActivityLog.countDocuments(filter),
    ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("actor", "name email role")
      .populate("target", "name email role"),
  ]);

  const meta = formatPaginationMeta(totalItems, page, limit);

  return { logs, meta };
}

module.exports = {
  listUsers,
  getUserById,
  updateUserByAdmin,
  provisionInstructor,
  updateUserStatus,
  revokeUserSessions,
  getActivityLogs,
};

