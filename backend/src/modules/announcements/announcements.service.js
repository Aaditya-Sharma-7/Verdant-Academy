const mongoose = require("mongoose");
const Announcement = require("../../models/Announcement.model");
const ApiError = require("../../utils/apiError");
const { formatPaginationMeta } = require("../../utils/pagination");

function validateAnnouncementId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid announcement ID format: '${id}'`);
  }
}

/**
 * Public: Get published announcements
 */
async function getPublicAnnouncements({ targetRole = "all", page = 1, limit = 20 } = {}) {
  const query = { status: { $in: ["Published", "published"] } };

  if (targetRole && targetRole !== "all") {
    query.targetAudience = {
      $in: [
        "All Users",
        "all",
        targetRole === "student" ? "Students Only" : "Instructors Only",
      ],
    };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, announcements] = await Promise.all([
    Announcement.countDocuments(query),
    Announcement.find(query)
      .sort({ pinned: -1, publishDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    announcements,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Admin: List all announcements
 */
async function listAllAnnouncements({ status = "", search = "", page = 1, limit = 20 } = {}) {
  const query = {};

  if (status) {
    query.status = status;
  }

  if (search && search.trim()) {
    query.title = { $regex: search.trim(), $options: "i" };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, announcements] = await Promise.all([
    Announcement.countDocuments(query),
    Announcement.find(query)
      .populate("author", "name email")
      .sort({ publishDate: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    announcements,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Admin: Create announcement
 */
async function createAnnouncement(data, adminUser) {
  const announcement = new Announcement({
    ...data,
    author: adminUser?._id || null,
  });

  await announcement.save();
  return announcement;
}

/**
 * Admin: Update announcement
 */
async function updateAnnouncement(id, data) {
  validateAnnouncementId(id);

  const announcement = await Announcement.findById(id);
  if (!announcement) {
    throw ApiError.notFound("Announcement not found");
  }

  if (data.title !== undefined) announcement.title = data.title;
  if (data.description !== undefined) announcement.description = data.description;
  if (data.targetAudience !== undefined) announcement.targetAudience = data.targetAudience;
  if (data.status !== undefined) announcement.status = data.status;
  if (data.pinned !== undefined) announcement.pinned = data.pinned;

  await announcement.save();
  return announcement;
}

/**
 * Admin: Toggle status
 */
async function toggleAnnouncementStatus(id) {
  validateAnnouncementId(id);

  const announcement = await Announcement.findById(id);
  if (!announcement) {
    throw ApiError.notFound("Announcement not found");
  }

  const isPub = announcement.status === "Published" || announcement.status === "published";
  announcement.status = isPub ? "Draft" : "Published";
  await announcement.save();

  return announcement;
}

/**
 * Admin: Delete announcement
 */
async function deleteAnnouncement(id) {
  validateAnnouncementId(id);

  const announcement = await Announcement.findByIdAndDelete(id);
  if (!announcement) {
    throw ApiError.notFound("Announcement not found");
  }

  return { message: "Announcement deleted successfully" };
}

module.exports = {
  getPublicAnnouncements,
  listAllAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  toggleAnnouncementStatus,
  deleteAnnouncement,
};

