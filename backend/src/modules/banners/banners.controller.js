const bannersService = require("./banners.service");
const bannersValidation = require("./banners.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Public: Get active banners
 * GET /api/v1/banners
 */
const getActiveBanners = asyncHandler(async (req, res) => {
  const banners = await bannersService.getActiveBanners({ limit: req.query.limit });
  return ApiResponse.success(res, 200, "Active banners retrieved successfully", banners);
});

/**
 * Admin: List all banners
 * GET /api/v1/banners/admin/all
 */
const listAllBanners = asyncHandler(async (req, res) => {
  const banners = await bannersService.listAllBanners({ limit: req.query.limit });
  return ApiResponse.success(res, 200, "All banners retrieved successfully", banners);
});

/**
 * Admin: Create banner
 * POST /api/v1/banners
 */
const createBanner = asyncHandler(async (req, res) => {
  bannersValidation.validateCreateBanner(req.body);
  const banner = await bannersService.createBanner(req.body);
  return ApiResponse.success(res, 201, "Banner created successfully", banner);
});

/**
 * Admin: Update banner
 * PUT /api/v1/banners/:id
 */
const updateBanner = asyncHandler(async (req, res) => {
  bannersValidation.validateBannerId(req.params.id);
  const banner = await bannersService.updateBanner(req.params.id, req.body);
  return ApiResponse.success(res, 200, "Banner updated successfully", banner);
});

/**
 * Admin: Toggle status
 * PATCH /api/v1/banners/:id/status
 */
const toggleStatus = asyncHandler(async (req, res) => {
  bannersValidation.validateBannerId(req.params.id);
  const banner = await bannersService.toggleBannerStatus(req.params.id);
  return ApiResponse.success(res, 200, "Banner status updated", banner);
});

/**
 * Admin: Delete banner
 * DELETE /api/v1/banners/:id
 */
const deleteBanner = asyncHandler(async (req, res) => {
  bannersValidation.validateBannerId(req.params.id);
  const result = await bannersService.deleteBanner(req.params.id);
  return ApiResponse.success(res, 200, result.message, null);
});

module.exports = {
  getActiveBanners,
  listAllBanners,
  createBanner,
  updateBanner,
  toggleStatus,
  deleteBanner,
};

