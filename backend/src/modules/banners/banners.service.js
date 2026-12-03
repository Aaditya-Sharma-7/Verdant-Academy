const mongoose = require("mongoose");
const Banner = require("../../models/Banner.model");
const ApiError = require("../../utils/apiError");

function validateBannerId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid banner ID format: '${id}'`);
  }
}

/**
 * Public: Get active banners with reasonable query limit
 */
async function getActiveBanners({ limit = 10 } = {}) {
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const banners = await Banner.find({ status: { $in: ["Active", "active"] } })
    .sort({ priority: -1, createdAt: -1 })
    .limit(limitNum)
    .lean();

  return banners;
}

/**
 * Admin: List all banners with limit
 */
async function listAllBanners({ limit = 50 } = {}) {
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const banners = await Banner.find()
    .sort({ priority: -1, createdAt: -1 })
    .limit(limitNum)
    .lean();
  return banners;
}

/**
 * Admin: Create banner
 */
async function createBanner(data) {
  const banner = new Banner(data);
  await banner.save();
  return banner;
}

/**
 * Admin: Update banner
 */
async function updateBanner(id, data) {
  validateBannerId(id);

  const banner = await Banner.findById(id);
  if (!banner) {
    throw ApiError.notFound("Banner not found");
  }

  if (data.title !== undefined) banner.title = data.title;
  if (data.description !== undefined) banner.description = data.description;
  if (data.image !== undefined) banner.image = data.image;
  if (data.buttonText !== undefined) banner.buttonText = data.buttonText;
  if (data.buttonLink !== undefined) banner.buttonLink = data.buttonLink;
  if (data.status !== undefined) banner.status = data.status;
  if (data.priority !== undefined) banner.priority = data.priority;

  await banner.save();
  return banner;
}

/**
 * Admin: Toggle banner status
 */
async function toggleBannerStatus(id) {
  validateBannerId(id);

  const banner = await Banner.findById(id);
  if (!banner) {
    throw ApiError.notFound("Banner not found");
  }

  const isActive = banner.status === "Active" || banner.status === "active";
  banner.status = isActive ? "Inactive" : "Active";
  await banner.save();

  return banner;
}

/**
 * Admin: Delete banner
 */
async function deleteBanner(id) {
  validateBannerId(id);

  const banner = await Banner.findByIdAndDelete(id);
  if (!banner) {
    throw ApiError.notFound("Banner not found");
  }

  return { message: "Banner deleted successfully" };
}

module.exports = {
  getActiveBanners,
  listAllBanners,
  createBanner,
  updateBanner,
  toggleBannerStatus,
  deleteBanner,
};

