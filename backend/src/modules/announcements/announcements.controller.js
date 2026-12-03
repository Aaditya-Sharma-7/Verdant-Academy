const announcementsService = require("./announcements.service");
const announcementsValidation = require("./announcements.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Public: Get published announcements
 * GET /api/v1/announcements
 */
const getPublicAnnouncements = asyncHandler(async (req, res) => {
  const result = await announcementsService.getPublicAnnouncements(req.query);
  return ApiResponse.success(res, 200, "Announcements retrieved successfully", result);
});

/**
 * Admin: List all announcements
 * GET /api/v1/announcements/admin/all
 */
const listAllAnnouncements = asyncHandler(async (req, res) => {
  const result = await announcementsService.listAllAnnouncements(req.query);
  return ApiResponse.success(res, 200, "All announcements retrieved successfully", result);
});

/**
 * Admin: Create announcement
 * POST /api/v1/announcements
 */
const createAnnouncement = asyncHandler(async (req, res) => {
  announcementsValidation.validateCreateAnnouncement(req.body);
  const announcement = await announcementsService.createAnnouncement(req.body, req.user);
  return ApiResponse.success(res, 201, "Announcement created successfully", announcement);
});

/**
 * Admin: Update announcement
 * PUT /api/v1/announcements/:id
 */
const updateAnnouncement = asyncHandler(async (req, res) => {
  announcementsValidation.validateAnnouncementId(req.params.id);
  const announcement = await announcementsService.updateAnnouncement(req.params.id, req.body);
  return ApiResponse.success(res, 200, "Announcement updated successfully", announcement);
});

/**
 * Admin: Toggle status
 * PATCH /api/v1/announcements/:id/status
 */
const toggleStatus = asyncHandler(async (req, res) => {
  announcementsValidation.validateAnnouncementId(req.params.id);
  const announcement = await announcementsService.toggleAnnouncementStatus(req.params.id);
  return ApiResponse.success(res, 200, "Announcement status updated", announcement);
});

/**
 * Admin: Delete announcement
 * DELETE /api/v1/announcements/:id
 */
const deleteAnnouncement = asyncHandler(async (req, res) => {
  announcementsValidation.validateAnnouncementId(req.params.id);
  const result = await announcementsService.deleteAnnouncement(req.params.id);
  return ApiResponse.success(res, 200, result.message, null);
});

module.exports = {
  getPublicAnnouncements,
  listAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  toggleStatus,
  deleteAnnouncement,
};

