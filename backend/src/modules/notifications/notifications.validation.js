const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateNotificationId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid notification ID format: '${id}'`);
  }
}

module.exports = {
  validateNotificationId,
};

