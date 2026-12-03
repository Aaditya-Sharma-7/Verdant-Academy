const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateBannerId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid banner ID format: '${id}'`);
  }
}

function validateCreateBanner(data) {
  const { title } = data;
  if (!title || typeof title !== "string" || title.trim().length === 0) {
    throw ApiError.badRequest("Banner title is required");
  }
}

module.exports = {
  validateBannerId,
  validateCreateBanner,
};

