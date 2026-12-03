const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateAnnouncementId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid announcement ID format: '${id}'`);
  }
}

function validateCreateAnnouncement(data) {
  const errors = [];
  const { title, description } = data;

  if (!title || typeof title !== "string" || title.trim().length === 0) {
    errors.push("Announcement title is required");
  } else if (title.trim().length > 200) {
    errors.push("Title cannot exceed 200 characters");
  }

  if (!description || typeof description !== "string" || description.trim().length === 0) {
    errors.push("Announcement description is required");
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Announcement validation failed", errors);
  }
}

module.exports = {
  validateAnnouncementId,
  validateCreateAnnouncement,
};

