const notificationsService = require("./notifications.service");
const notificationsValidation = require("./notifications.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Get current user notifications
 * GET /api/v1/notifications
 */
const getMyNotifications = asyncHandler(async (req, res) => {
  const result = await notificationsService.getUserNotifications(req.user._id, req.query);
  return ApiResponse.success(res, 200, "Notifications retrieved successfully", result);
});

/**
 * Mark notification as read
 * PATCH /api/v1/notifications/:id/read
 */
const markRead = asyncHandler(async (req, res) => {
  notificationsValidation.validateNotificationId(req.params.id);
  const notif = await notificationsService.markNotificationRead(req.params.id, req.user._id);
  return ApiResponse.success(res, 200, "Notification marked as read", notif);
});

/**
 * Mark all notifications as read
 * PATCH /api/v1/notifications/read-all
 */
const markAllRead = asyncHandler(async (req, res) => {
  const result = await notificationsService.markAllNotificationsRead(req.user._id);
  return ApiResponse.success(res, 200, result.message, null);
});

/**
 * Delete a notification
 * DELETE /api/v1/notifications/:id
 */
const deleteNotification = asyncHandler(async (req, res) => {
  notificationsValidation.validateNotificationId(req.params.id);
  const result = await notificationsService.deleteNotification(req.params.id, req.user._id);
  return ApiResponse.success(res, 200, result.message, null);
});

module.exports = {
  getMyNotifications,
  markRead,
  markAllRead,
  deleteNotification,
};

