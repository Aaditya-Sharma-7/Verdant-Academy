const mongoose = require("mongoose");
const Notification = require("../../models/Notification.model");
const User = require("../../models/User.model");
const emailService = require("../../services/email.service");
const env = require("../../config/env.config");
const logger = require("../../utils/logger");
const ApiError = require("../../utils/apiError");
const { formatPaginationMeta } = require("../../utils/pagination");

// Canonical valid Notification enum types supported by Notification.model
const VALID_NOTIFICATION_TYPES = [
  "Course Update",
  "Reminder",
  "Announcement",
  "Purchase",
  "System",
  "Feedback",
  "info",
  "success",
  "warning",
  "error",
];

/**
 * Normalizes notification type strings to match schema enum values
 * @param {string} type
 * @returns {string}
 */
function normalizeNotificationType(type) {
  if (!type || typeof type !== "string") return "info";
  const trimmed = type.trim();
  const match = VALID_NOTIFICATION_TYPES.find(
    (t) => t.toLowerCase() === trimmed.toLowerCase()
  );
  return match || "info";
}

function validateNotificationId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid notification ID format: '${id}'`);
  }
}

/**
 * Get current user notifications with unread count and pagination
 */
async function getUserNotifications(userId, { isRead = "", page = 1, limit = 20 } = {}) {
  const query = { recipient: userId };
  if (isRead === "true" || isRead === true) query.isRead = true;
  else if (isRead === "false" || isRead === false) query.isRead = false;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, unreadCount, notifications] = await Promise.all([
    Notification.countDocuments(query),
    Notification.countDocuments({ recipient: userId, isRead: false }),
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Mark notification as read
 */
async function markNotificationRead(notificationId, userId) {
  validateNotificationId(notificationId);

  const notif = await Notification.findById(notificationId);
  if (!notif) {
    throw ApiError.notFound("Notification not found");
  }

  // Ownership check
  if (notif.recipient.toString() !== userId.toString()) {
    throw ApiError.forbidden("You do not have permission to access this notification");
  }

  notif.isRead = true;
  notif.readAt = new Date();
  await notif.save();

  return notif;
}

/**
 * Mark all notifications as read for user
 */
async function markAllNotificationsRead(userId) {
  await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return { message: "All notifications marked as read" };
}

/**
 * Delete a notification
 */
async function deleteNotification(notificationId, userId) {
  validateNotificationId(notificationId);

  const notif = await Notification.findById(notificationId);
  if (!notif) {
    throw ApiError.notFound("Notification not found");
  }

  // Ownership check
  if (notif.recipient.toString() !== userId.toString()) {
    throw ApiError.forbidden("You do not have permission to delete this notification");
  }

  await Notification.findByIdAndDelete(notificationId);
  return { message: "Notification deleted successfully" };
}

/**
 * System / internal helper: Dual Notification Dispatcher (In-App + Email)
 *
 * Requirements:
 * 1. Creates and persists an in-app Notification document.
 * 2. Checks for short-window duplication (15s) to avoid spamming the user.
 * 3. Resolves user details (name, email) from User model if not explicitly provided.
 * 4. Respects EMAIL_NOTIFICATION_ENABLED and sendEmail flag.
 * 5. Respects recipient's notificationPreferences.email if defined.
 * 6. Email delivery failures NEVER prevent in-app notification creation or throw to callers.
 *
 * @param {Object} options
 * @param {string|mongoose.Types.ObjectId|Object} options.recipient User ID or user object
 * @param {string} options.title Notification title
 * @param {string} options.message Notification body text
 * @param {string} [options.type="info"] Category (Course Update, Purchase, System, etc.)
 * @param {string} [options.href=""] Internal web navigation route
 * @param {boolean} [options.sendEmail=true] Whether to dispatch transactional email
 * @param {string} [options.actionUrl=""] Optional action CTA URL for the email
 * @param {string} [options.actionText=""] Optional CTA button label
 * @param {string} [options.recipientName=""] Optional recipient name override
 * @param {string} [options.recipientEmail=""] Optional recipient email override
 * @returns {Promise<Object>} The created or deduplicated Notification document
 */
async function sendNotification({
  recipient,
  title,
  message,
  type = "info",
  href = "",
  sendEmail = true,
  actionUrl = "",
  actionText = "",
  recipientName = "",
  recipientEmail = "",
}) {
  if (!recipient) {
    throw ApiError.badRequest("Recipient is required to send notification");
  }

  const recipientId = recipient && recipient._id ? recipient._id : recipient;
  if (!mongoose.Types.ObjectId.isValid(recipientId)) {
    throw ApiError.badRequest(`Invalid recipient ID format: '${recipientId}'`);
  }

  const cleanTitle = (title || "").trim();
  const cleanMessage = (message || "").trim();
  const normalizedType = normalizeNotificationType(type);

  // 1. Deduplication Check (15-second window for exact same recipient + title + message)
  const DEDUPLICATION_WINDOW_MS = 15 * 1000;
  const deduplicationCutoff = new Date(Date.now() - DEDUPLICATION_WINDOW_MS);

  const duplicate = await Notification.findOne({
    recipient: recipientId,
    title: cleanTitle,
    message: cleanMessage,
    createdAt: { $gte: deduplicationCutoff },
  });

  if (duplicate) {
    logger.info(`[NOTIFICATION] Deduplicated identical notification for recipient ${recipientId}: "${cleanTitle}"`);
    return duplicate;
  }

  // 2. Persist In-App Notification
  const notif = new Notification({
    recipient: recipientId,
    title: cleanTitle,
    message: cleanMessage,
    type: normalizedType,
    href: href || "",
  });

  await notif.save();

  // 3. Dispatch Email Channel (if enabled)
  const isEmailActive = env.EMAIL_NOTIFICATION_ENABLED !== false && sendEmail !== false;

  if (isEmailActive) {
    try {
      let targetEmail = recipientEmail;
      let targetName = recipientName;
      let userPrefersEmail = true;

      if (!targetEmail) {
        if (typeof recipient === "object" && recipient !== null && recipient.email) {
          targetEmail = recipient.email;
          targetName = recipient.name || targetName;
          if (recipient.notificationPreferences && recipient.notificationPreferences.email === false) {
            userPrefersEmail = false;
          }
        } else {
          const user = await User.findById(recipientId)
            .select("name email notificationPreferences")
            .lean();

          if (user) {
            targetEmail = user.email;
            targetName = user.name || targetName;
            if (user.notificationPreferences && user.notificationPreferences.email === false) {
              userPrefersEmail = false;
            }
          }
        }
      }

      if (userPrefersEmail && targetEmail) {
        const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
        let resolvedActionUrl = actionUrl;
        if (!resolvedActionUrl && href) {
          resolvedActionUrl = href.startsWith("http")
            ? href
            : `${frontendUrl}${href.startsWith("/") ? href : `/${href}`}`;
        }

        await emailService.sendAccountNotificationEmail({
          to: targetEmail,
          name: targetName || "Learner",
          title: cleanTitle,
          message: cleanMessage,
          actionUrl: resolvedActionUrl,
          actionText: actionText || "View in Verdant Academy",
        });
      } else if (!targetEmail) {
        logger.info(`[NOTIFICATION] Recipient ${recipientId} has no resolved email address; email skipped.`);
      }
    } catch (emailErr) {
      // Email failure must NEVER prevent in-app notification creation or throw to callers
      logger.warn(`[NOTIFICATION] Failed to send email notification to user ${recipientId}: ${emailErr.message}`);
    }
  }

  return notif;
}

module.exports = {
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  sendNotification,
  normalizeNotificationType,
};
